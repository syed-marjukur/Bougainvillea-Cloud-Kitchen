'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import type { ActionResult } from '@/lib/actions/types';
import { CACHE_TAGS } from '@/lib/constants';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  createServerSupabaseClient,
  verifyAdminUser,
} from '@/lib/supabase/server';
import type { StoreSettings } from '@/types/database';

const storeSettingsPatchSchema = z
  .object({
    brand_name: z
      .string()
      .trim()
      .min(1, 'Brand name is required.')
      .max(120, 'Brand name is too long.')
      .optional(),
    whatsapp_number: z
      .string()
      .trim()
      .regex(
        /^[1-9][0-9]{9,14}$/,
        'WhatsApp number must contain 10–15 digits including country code (no + or spaces).'
      )
      .optional(),
    open_hour_ist: z.number().int().min(0).max(23).optional(),
    close_hour_ist: z.number().int().min(1).max(24).optional(),
    free_delivery_threshold: z
      .number()
      .int()
      .min(0, 'Threshold cannot be negative.')
      .max(100000)
      .optional(),
    delivery_fee_below_threshold: z
      .number()
      .int()
      .min(0, 'Delivery fee cannot be negative.')
      .max(10000)
      .optional(),
    delivery_policy_note: z
      .string()
      .trim()
      .max(160, 'Delivery policy note must be 160 characters or fewer.')
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null))
      .optional(),
    delivery_area_label: z
      .string()
      .trim()
      .min(1, 'Delivery area label is required.')
      .max(120)
      .optional(),
    delivery_zones: z
      .array(z.string().trim().min(1, 'Zone name cannot be empty.').max(80))
      .min(1, 'Add at least one delivery zone.')
      .max(40, 'A maximum of 40 delivery zones is allowed.')
      .optional(),
    force_closed: z.boolean().optional(),
    closed_notice: z
      .string()
      .trim()
      .max(240, 'Closed notice must be 240 characters or fewer.')
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null))
      .optional(),
    force_show_sunday_special: z.boolean().optional(),
    allow_after_hours_preorder: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.open_hour_ist === undefined ||
      data.close_hour_ist === undefined ||
      data.open_hour_ist < data.close_hour_ist,
    {
      message: 'Opening hour must be earlier than closing hour.',
      path: ['close_hour_ist'],
    }
  );

function revalidateSettingsCaches() {
  revalidateTag(CACHE_TAGS.STORE_SETTINGS, 'max');
  revalidateTag(CACHE_TAGS.MENU, 'max');
  revalidatePath('/');
  revalidatePath('/admin');
}

async function ensureAdminAction(): Promise<ActionResult | null> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Connect your database to save settings.',
    };
  }

  const auth = await verifyAdminUser();
  if (!auth.ok) {
    return {
      ok: false,
      error:
        auth.reason === 'forbidden'
          ? 'You do not have permission to update store settings.'
          : 'Please sign in as an admin to continue.',
    };
  }

  return null;
}

export async function updateStoreSettingsAction(
  input: Partial<Omit<StoreSettings, 'id' | 'updated_at'>>
): Promise<ActionResult<StoreSettings>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsed = storeSettingsPatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid store settings.',
    };
  }

  const patch = Object.fromEntries(
    Object.entries(parsed.data).filter(([, value]) => value !== undefined)
  );

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No settings changes provided.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('store_settings')
      .update(patch)
      .eq('id', 1)
      .select('*')
      .single();

    if (error || !data) {
      const msg = error?.message ?? 'Failed to update store settings.';
      if (msg.includes('delivery_policy_note')) {
        return {
          ok: false,
          error:
            'Run supabase/migrations/0004_delivery_policy_note.sql in Supabase SQL Editor first, then save again.',
        };
      }
      return {
        ok: false,
        error: msg,
      };
    }

    revalidateSettingsCaches();
    return { ok: true, data: data as StoreSettings };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to update store settings.',
    };
  }
}

export async function toggleForceClosedAction(
  forceClosed: boolean,
  closedNotice?: string | null
): Promise<ActionResult<StoreSettings>> {
  const patch: Partial<Omit<StoreSettings, 'id' | 'updated_at'>> = {
    force_closed: Boolean(forceClosed),
  };

  if (closedNotice !== undefined) {
    patch.closed_notice = closedNotice;
  }

  return updateStoreSettingsAction(patch);
}

export async function toggleSundayOverrideAction(
  forceShow: boolean
): Promise<ActionResult<StoreSettings>> {
  return updateStoreSettingsAction({
    force_show_sunday_special: Boolean(forceShow),
  });
}
