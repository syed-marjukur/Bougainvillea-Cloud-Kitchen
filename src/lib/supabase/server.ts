import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import { cookies } from 'next/headers';
import { CACHE_TAGS, DEFAULT_DELIVERY_POLICY_NOTE } from '@/lib/constants';
import {
  DEFAULT_DISH_IMAGES,
  SEED_CATEGORIES,
  SEED_MENU_ITEMS,
  SEED_STORE_SETTINGS,
  getSeedStorefrontData,
} from '@/lib/seed-data';
import {
  getAdminAllowlistIds,
  getSupabasePublicKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from '@/lib/supabase/config';
import type {
  Category,
  MenuItem,
  StoreSettings,
  StorefrontData,
  VariantOption,
} from '@/types/database';

export interface AdminAuthCheck {
  ok: boolean;
  userId: string | null;
  email: string | null;
  reason?: 'unconfigured' | 'unauthenticated' | 'forbidden';
}

export interface AdminDashboardData {
  categories: Category[];
  items: MenuItem[];
  settings: StoreSettings;
  isMockMode: boolean;
  adminEmail: string | null;
}

export function createAnonSupabaseClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const key = getSupabasePublicKey();

  if (!url || !key) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).'
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  const url = getSupabaseUrl();
  const key = getSupabasePublicKey();

  if (!url || !key) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).'
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Safe to ignore when called from a Server Component.
          // Session refresh is handled in src/proxy.ts.
        }
      },
    },
  });
}

export async function verifyAdminUser(): Promise<AdminAuthCheck> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      userId: null,
      email: null,
      reason: 'unconfigured',
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        ok: false,
        userId: null,
        email: null,
        reason: 'unauthenticated',
      };
    }

    const allowlist = getAdminAllowlistIds();
    const isAllowlisted = allowlist.includes(user.id);

    let isRpcAdmin = false;
    try {
      const { data, error } = await supabase.rpc('is_admin');
      if (!error && data === true) {
        isRpcAdmin = true;
      }
    } catch {
      isRpcAdmin = false;
    }

    if (!isRpcAdmin && !isAllowlisted) {
      return {
        ok: false,
        userId: user.id,
        email: user.email ?? null,
        reason: 'forbidden',
      };
    }

    return {
      ok: true,
      userId: user.id,
      email: user.email ?? null,
    };
  } catch {
    return {
      ok: false,
      userId: null,
      email: null,
      reason: 'unauthenticated',
    };
  }
}

function normalizeMenuItem(raw: Record<string, unknown>): MenuItem {
  const variants = Array.isArray(raw.variants)
    ? (raw.variants as VariantOption[])
    : [];

  const slug = String(raw.slug);
  const rawImageUrl =
    typeof raw.image_url === 'string' && raw.image_url.trim().length > 0
      ? raw.image_url.trim()
      : null;

  return {
    id: String(raw.id),
    category_id: String(raw.category_id),
    slug,
    name: String(raw.name),
    description: typeof raw.description === 'string' ? raw.description : null,
    dietary_type: raw.dietary_type as MenuItem['dietary_type'],
    variants,
    image_url: rawImageUrl ?? DEFAULT_DISH_IMAGES[slug] ?? null,
    is_available: Boolean(raw.is_available),
    is_featured: Boolean(raw.is_featured),
    sort_order: typeof raw.sort_order === 'number' ? raw.sort_order : 0,
    created_at: String(raw.created_at ?? ''),
    updated_at: String(raw.updated_at ?? ''),
  };
}

function normalizeSettings(raw: Record<string, unknown> | null): StoreSettings {
  if (!raw) {
    return SEED_STORE_SETTINGS;
  }

  const zones = Array.isArray(raw.delivery_zones)
    ? raw.delivery_zones.filter((z): z is string => typeof z === 'string')
    : SEED_STORE_SETTINGS.delivery_zones;

  return {
    id: 1,
    brand_name:
      typeof raw.brand_name === 'string'
        ? raw.brand_name
        : SEED_STORE_SETTINGS.brand_name,
    whatsapp_number:
      typeof raw.whatsapp_number === 'string'
        ? raw.whatsapp_number
        : SEED_STORE_SETTINGS.whatsapp_number,
    open_hour_ist:
      typeof raw.open_hour_ist === 'number'
        ? raw.open_hour_ist
        : SEED_STORE_SETTINGS.open_hour_ist,
    close_hour_ist:
      typeof raw.close_hour_ist === 'number'
        ? raw.close_hour_ist
        : SEED_STORE_SETTINGS.close_hour_ist,
    free_delivery_threshold:
      typeof raw.free_delivery_threshold === 'number'
        ? raw.free_delivery_threshold
        : SEED_STORE_SETTINGS.free_delivery_threshold,
    delivery_fee_below_threshold:
      typeof raw.delivery_fee_below_threshold === 'number'
        ? raw.delivery_fee_below_threshold
        : SEED_STORE_SETTINGS.delivery_fee_below_threshold,
    delivery_policy_note:
      typeof raw.delivery_policy_note === 'string' &&
      raw.delivery_policy_note.trim().length > 0
        ? raw.delivery_policy_note.trim()
        : DEFAULT_DELIVERY_POLICY_NOTE,
    delivery_area_label:
      typeof raw.delivery_area_label === 'string'
        ? raw.delivery_area_label
        : SEED_STORE_SETTINGS.delivery_area_label,
    delivery_zones: zones.length > 0 ? zones : SEED_STORE_SETTINGS.delivery_zones,
    force_closed: Boolean(raw.force_closed),
    closed_notice:
      typeof raw.closed_notice === 'string' ? raw.closed_notice : null,
    force_show_sunday_special: Boolean(raw.force_show_sunday_special),
    allow_after_hours_preorder:
      typeof raw.allow_after_hours_preorder === 'boolean'
        ? raw.allow_after_hours_preorder
        : SEED_STORE_SETTINGS.allow_after_hours_preorder,
    updated_at: String(raw.updated_at ?? SEED_STORE_SETTINGS.updated_at),
  };
}

const fetchCachedStorefrontData = unstable_cache(
  async (): Promise<StorefrontData> => {
    try {
      const supabase = createAnonSupabaseClient();

      const [categoriesRes, itemsRes, settingsRes] = await Promise.all([
        supabase
          .from('categories')
          .select(
            'id, slug, name, description, accent_theme, sort_order, is_sunday_only, is_active, created_at, updated_at'
          )
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('menu_items')
          .select(
            'id, category_id, slug, name, description, dietary_type, variants, image_url, is_available, is_featured, sort_order, created_at, updated_at'
          )
          .order('sort_order', { ascending: true }),
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (
        categoriesRes.error ||
        itemsRes.error ||
        settingsRes.error ||
        !categoriesRes.data ||
        categoriesRes.data.length === 0
      ) {
        return getSeedStorefrontData();
      }

      const categories = categoriesRes.data as Category[];
      const activeCategoryIds = new Set(categories.map((c) => c.id));
      const items = (itemsRes.data ?? [])
        .map((row) => normalizeMenuItem(row as Record<string, unknown>))
        .filter((item) => activeCategoryIds.has(item.category_id));
      const settings = normalizeSettings(
        (settingsRes.data as Record<string, unknown> | null) ?? null
      );

      return {
        categories,
        items,
        settings,
        isMockMode: false,
      };
    } catch {
      return getSeedStorefrontData();
    }
  },
  ['storefront-data-v1'],
  {
    revalidate: 300,
    tags: [
      CACHE_TAGS.MENU,
      CACHE_TAGS.MENU_ITEMS,
      CACHE_TAGS.CATEGORIES,
      CACHE_TAGS.STORE_SETTINGS,
    ],
  }
);

export async function getStorefrontData(): Promise<StorefrontData> {
  if (!isSupabaseConfigured()) {
    return getSeedStorefrontData();
  }

  return fetchCachedStorefrontData();
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  if (!isSupabaseConfigured()) {
    return {
      categories: SEED_CATEGORIES,
      items: SEED_MENU_ITEMS,
      settings: SEED_STORE_SETTINGS,
      isMockMode: true,
      adminEmail: null,
    };
  }

  const auth = await verifyAdminUser();
  if (!auth.ok) {
    return {
      categories: [],
      items: [],
      settings: SEED_STORE_SETTINGS,
      isMockMode: false,
      adminEmail: null,
    };
  }

  const supabase = await createServerSupabaseClient();
  const [categoriesRes, itemsRes, settingsRes] = await Promise.all([
    supabase
      .from('categories')
      .select(
        'id, slug, name, description, accent_theme, sort_order, is_sunday_only, is_active, created_at, updated_at'
      )
      .order('sort_order', { ascending: true }),
    supabase
      .from('menu_items')
      .select(
        'id, category_id, slug, name, description, dietary_type, variants, image_url, is_available, is_featured, sort_order, created_at, updated_at'
      )
      .order('sort_order', { ascending: true }),
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
  ]);

  if (categoriesRes.error) {
    throw new Error(`Failed to load categories: ${categoriesRes.error.message}`);
  }
  if (itemsRes.error) {
    throw new Error(`Failed to load menu items: ${itemsRes.error.message}`);
  }
  if (settingsRes.error) {
    throw new Error(`Failed to load store settings: ${settingsRes.error.message}`);
  }

  return {
    categories: (categoriesRes.data ?? []) as Category[],
    items: (itemsRes.data ?? []).map((row) =>
      normalizeMenuItem(row as Record<string, unknown>)
    ),
    settings: normalizeSettings(
      (settingsRes.data as Record<string, unknown> | null) ?? null
    ),
    isMockMode: false,
    adminEmail: auth.email,
  };
}
