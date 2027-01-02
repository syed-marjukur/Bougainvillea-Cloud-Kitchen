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
import type { Category } from '@/types/database';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const uuidSchema = z.string().uuid('Invalid category ID.');

const upsertCategorySchema = z.object({
  id: z.string().uuid('Invalid category ID.').optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required.')
    .max(80, 'Category name must be 80 characters or fewer.'),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required.')
    .max(80, 'Slug must be 80 characters or fewer.')
    .regex(slugRegex, 'Slug must use lowercase letters, numbers, and hyphens.'),
  description: z
    .string()
    .trim()
    .max(200, 'Description must be 200 characters or fewer.')
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  accent_theme: z.enum(['saffron', 'magenta', 'forest', 'purple']),
  sort_order: z.number().int().min(0, 'Sort order cannot be negative.'),
  is_sunday_only: z.boolean(),
  is_active: z.boolean(),
});

const reorderSchema = z
  .array(uuidSchema)
  .min(1, 'At least one category ID is required.');

function revalidateCategoryCaches() {
  revalidateTag(CACHE_TAGS.CATEGORIES, 'max');
  revalidateTag(CACHE_TAGS.MENU, 'max');
  revalidateTag(CACHE_TAGS.MENU_ITEMS, 'max');
  revalidatePath('/');
  revalidatePath('/admin');
}

async function ensureAdminAction(): Promise<ActionResult | null> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Connect your database to save category changes.',
    };
  }

  const auth = await verifyAdminUser();
  if (!auth.ok) {
    return {
      ok: false,
      error:
        auth.reason === 'forbidden'
          ? 'You do not have permission to manage categories.'
          : 'Please sign in as an admin to continue.',
    };
  }

  return null;
}

export async function upsertCategoryAction(input: {
  id?: string;
  name: string;
  slug: string;
  description: string | null;
  accent_theme: Category['accent_theme'];
  sort_order: number;
  is_sunday_only: boolean;
  is_active: boolean;
}): Promise<ActionResult<Category>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsed = upsertCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid category data.',
    };
  }

  const { id, ...payload } = parsed.data;

  try {
    const supabase = await createServerSupabaseClient();
    const query = id
      ? supabase
          .from('categories')
          .update(payload)
          .eq('id', id)
          .select('*')
          .single()
      : supabase.from('categories').insert(payload).select('*').single();

    const { data, error } = await query;

    if (error || !data) {
      if (error?.code === '23505') {
        return {
          ok: false,
          error: 'A category with that URL slug already exists.',
        };
      }
      return {
        ok: false,
        error: error?.message ?? 'Failed to save category.',
      };
    }

    revalidateCategoryCaches();
    return { ok: true, data: data as Category };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save category.',
    };
  }
}

export async function toggleCategoryActiveAction(
  id: string,
  isActive: boolean
): Promise<ActionResult<Category>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: 'Invalid category ID.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('categories')
      .update({ is_active: Boolean(isActive) })
      .eq('id', parsedId.data)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to update category visibility.',
      };
    }

    revalidateCategoryCaches();
    return { ok: true, data: data as Category };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to update category visibility.',
    };
  }
}

export async function reorderCategoriesAction(
  orderedIds: string[]
): Promise<ActionResult> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsed = reorderSchema.safeParse(orderedIds);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid category order.',
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const updates = parsed.data.map((catId, index) =>
      supabase
        .from('categories')
        .update({ sort_order: index + 1 })
        .eq('id', catId)
    );

    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      return {
        ok: false,
        error: failed.error.message || 'Failed to reorder categories.',
      };
    }

    revalidateCategoryCaches();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to reorder categories.',
    };
  }
}

export async function deleteCategoryAction(
  id: string,
  moveItemsToCategoryId?: string
): Promise<ActionResult<{ movedCount: number }>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: 'Invalid category ID.' };
  }

  let targetCategoryId: string | null = null;
  if (moveItemsToCategoryId) {
    const parsedTarget = uuidSchema.safeParse(moveItemsToCategoryId);
    if (!parsedTarget.success) {
      return { ok: false, error: 'Invalid destination category.' };
    }
    if (parsedTarget.data === parsedId.data) {
      return {
        ok: false,
        error: 'Destination category must be different from the deleted one.',
      };
    }
    targetCategoryId = parsedTarget.data;
  }

  try {
    const supabase = await createServerSupabaseClient();

    const { count, error: countError } = await supabase
      .from('menu_items')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', parsedId.data);

    if (countError) {
      return { ok: false, error: countError.message };
    }

    const dishCount = count ?? 0;

    if (dishCount > 0) {
      if (!targetCategoryId) {
        return {
          ok: false,
          error: 'Move existing dishes to another category before deleting.',
        };
      }

      const { data: destRow, error: destError } = await supabase
        .from('categories')
        .select('id')
        .eq('id', targetCategoryId)
        .maybeSingle();

      if (destError || !destRow) {
        return {
          ok: false,
          error: 'Selected destination category does not exist.',
        };
      }

      const { error: moveError } = await supabase
        .from('menu_items')
        .update({ category_id: targetCategoryId })
        .eq('category_id', parsedId.data);

      if (moveError) {
        return { ok: false, error: moveError.message };
      }
    }

    const { error: deleteError } = await supabase
      .from('categories')
      .delete()
      .eq('id', parsedId.data);

    if (deleteError) {
      return { ok: false, error: deleteError.message };
    }

    revalidateCategoryCaches();
    return { ok: true, data: { movedCount: dishCount } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete category.',
    };
  }
}
