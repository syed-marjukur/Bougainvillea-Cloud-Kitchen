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
import type { DietaryType, MenuItem, VariantOption } from '@/types/database';

const MENU_IMAGES_BUCKET = 'menu-images';
const MAX_UPLOAD_BYTES = 512 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Map<string, string>([
  ['image/webp', 'webp'],
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
]);

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const variantSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Variant label is required.')
    .max(40, 'Variant label must be 40 characters or fewer.')
    .refine(
      (val) => !val.includes('::'),
      'Variant label cannot contain "::".'
    ),
  portion_note: z
    .string()
    .trim()
    .max(80, 'Portion note must be 80 characters or fewer.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  price: z
    .number()
    .finite('Price must be a valid number.')
    .int('Price must be a whole number in INR.')
    .min(1, 'Price must be at least ₹1.')
    .max(50000, 'Price cannot exceed ₹50,000.'),
  is_default: z.boolean().optional(),
});

const variantsArraySchema = z
  .array(variantSchema)
  .min(1, 'At least one variant is required.')
  .max(6, 'A maximum of 6 variants is allowed.')
  .superRefine((variants, ctx) => {
    const seen = new Set<string>();
    let defaultCount = 0;

    for (let i = 0; i < variants.length; i += 1) {
      const normalized = variants[i].label.trim().toLowerCase();
      if (seen.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate variant label "${variants[i].label}".`,
          path: [i, 'label'],
        });
      }
      seen.add(normalized);

      if (variants[i].is_default) {
        defaultCount += 1;
      }
    }

    if (defaultCount > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only one variant can be marked as default.',
      });
    }
  });

const upsertMenuItemSchema = z.object({
  id: z.string().uuid('Invalid menu item ID.').optional(),
  category_id: z.string().uuid('Select a valid category.'),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required.')
    .max(100, 'Slug is too long.')
    .regex(slugRegex, 'Slug must be lowercase letters, numbers, and hyphens.'),
  name: z
    .string()
    .trim()
    .min(1, 'Dish name is required.')
    .max(120, 'Dish name must be 120 characters or fewer.'),
  description: z
    .string()
    .trim()
    .max(400, 'Description must be 400 characters or fewer.')
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  dietary_type: z.enum(['veg', 'egg', 'non_veg']),
  variants: variantsArraySchema,
  image_url: z
    .string()
    .trim()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine(
      (val) => val === null || /^(https:\/\/|\/images\/)\S+$/i.test(val),
      'Image URL must start with https:// or /images/.'
    ),
  is_available: z.boolean(),
  is_featured: z.boolean(),
  sort_order: z.number().int().min(0, 'Sort order cannot be negative.'),
});

const uuidSchema = z.string().uuid('Invalid menu item ID.');

function revalidateMenuCaches() {
  revalidateTag(CACHE_TAGS.MENU, 'max');
  revalidateTag(CACHE_TAGS.MENU_ITEMS, 'max');
  revalidatePath('/');
  revalidatePath('/admin');
}

function cleanVariants(variants: z.infer<typeof variantsArraySchema>): VariantOption[] {
  return variants.map((v) => {
    const cleaned: VariantOption = {
      label: v.label,
      price: v.price,
    };
    if (v.portion_note) {
      cleaned.portion_note = v.portion_note;
    }
    if (v.is_default !== undefined) {
      cleaned.is_default = v.is_default;
    }
    return cleaned;
  });
}

async function ensureAdminAction(): Promise<ActionResult | null> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        'Supabase is not configured. Connect your database to save changes.',
    };
  }

  const auth = await verifyAdminUser();
  if (!auth.ok) {
    return {
      ok: false,
      error:
        auth.reason === 'forbidden'
          ? 'You do not have permission to modify the menu.'
          : 'Please sign in as an admin to continue.',
    };
  }

  return null;
}

function extractStoragePath(publicUrlOrPath: string): string | null {
  const trimmed = publicUrlOrPath.trim();
  if (!trimmed) return null;

  let extracted = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    const marker = `/storage/v1/object/public/${MENU_IMAGES_BUCKET}/`;
    const idx = trimmed.indexOf(marker);
    if (idx === -1) return null;
    extracted = decodeURIComponent(
      trimmed.slice(idx + marker.length).split('?')[0] ?? ''
    );
  }

  extracted = extracted.replace(/^\/+/, '');
  if (!extracted || extracted.includes('..')) {
    return null;
  }

  return extracted;
}

export async function upsertMenuItemAction(input: {
  id?: string;
  category_id: string;
  slug: string;
  name: string;
  description: string | null;
  dietary_type: DietaryType;
  variants: VariantOption[];
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
}): Promise<ActionResult<MenuItem>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsed = upsertMenuItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid menu item payload.',
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { id, variants, ...rest } = parsed.data;
    const payload = {
      ...rest,
      variants: cleanVariants(variants),
    };

    const query = id
      ? supabase
          .from('menu_items')
          .update(payload)
          .eq('id', id)
          .select('*')
          .single()
      : supabase.from('menu_items').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to save menu item.',
      };
    }

    revalidateMenuCaches();
    return { ok: true, data: data as MenuItem };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save menu item.',
    };
  }
}

export async function deleteMenuItemAction(id: string): Promise<ActionResult> {
  const authError = await ensureAdminAction();
  if (authError) return authError;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: 'Invalid menu item ID.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from('menu_items')
      .delete()
      .eq('id', parsedId.data);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateMenuCaches();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete menu item.',
    };
  }
}

export async function toggleItemAvailabilityAction(
  id: string,
  isAvailable: boolean
): Promise<ActionResult<MenuItem>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: 'Invalid menu item ID.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('menu_items')
      .update({ is_available: Boolean(isAvailable) })
      .eq('id', parsedId.data)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to update availability.',
      };
    }

    revalidateMenuCaches();
    return { ok: true, data: data as MenuItem };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to update availability.',
    };
  }
}

export async function updateItemVariantsAction(
  id: string,
  variants: VariantOption[]
): Promise<ActionResult<MenuItem>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: 'Invalid menu item ID.' };
  }

  const parsedVariants = variantsArraySchema.safeParse(variants);
  if (!parsedVariants.success) {
    return {
      ok: false,
      error: parsedVariants.error.issues[0]?.message ?? 'Invalid variants.',
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('menu_items')
      .update({ variants: cleanVariants(parsedVariants.data) })
      .eq('id', parsedId.data)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Failed to update item variants.',
      };
    }

    revalidateMenuCaches();
    return { ok: true, data: data as MenuItem };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Failed to update item variants.',
    };
  }
}

export async function uploadDishImageAction(
  formData: FormData
): Promise<ActionResult<{ publicUrl: string; path: string }>> {
  const authError = await ensureAdminAction();
  if (authError) return { ok: false, error: authError.error };

  const file = formData.get('file');
  const rawSlug = formData.get('slug');

  if (!(file instanceof File)) {
    return { ok: false, error: 'No image file provided.' };
  }

  const ext = ALLOWED_IMAGE_MIME_TYPES.get(file.type);
  if (!ext) {
    return {
      ok: false,
      error: 'Only WebP, JPEG, and PNG images are allowed.',
    };
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Image must be smaller than 512 KB.',
    };
  }

  const safeSlug = (typeof rawSlug === 'string' ? rawSlug : 'dish')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const slugSegment = safeSlug || 'dish';
  const shortId = Math.random().toString(36).slice(2, 8);
  const objectPath = `dishes/${slugSegment}/${Date.now()}-${shortId}.${ext}`;

  try {
    const supabase = await createServerSupabaseClient();
    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .upload(objectPath, arrayBuffer, {
        contentType: file.type,
        cacheControl: '31536000',
        upsert: false,
      });

    if (uploadError) {
      return { ok: false, error: uploadError.message };
    }

    const { data: publicUrlData } = supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .getPublicUrl(objectPath);

    revalidateMenuCaches();
    return {
      ok: true,
      data: {
        publicUrl: publicUrlData.publicUrl,
        path: objectPath,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to upload image.',
    };
  }
}

export async function deleteStorageImageAction(
  publicUrlOrPath: string
): Promise<ActionResult> {
  const authError = await ensureAdminAction();
  if (authError) return authError;

  const objectPath = extractStoragePath(publicUrlOrPath);
  if (!objectPath) {
    return { ok: false, error: 'Invalid storage image path or URL.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .remove([objectPath]);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateMenuCaches();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete image.',
    };
  }
}
