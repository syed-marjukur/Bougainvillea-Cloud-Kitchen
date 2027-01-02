-- ============================================================================
-- Bougainvillea Cloud Kitchen — Initial PostgreSQL Schema, RLS & Storage
-- File: supabase/schema.sql
-- Combines: 0001_initial_schema.sql + 0002_rls_and_storage.sql
-- Idempotent: Safe to re-run
-- ============================================================================

-- Ensure pgcrypto is available for gen_random_uuid() (enabled by default on Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper Trigger Function: Auto-update updated_at timestamp
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Immutable Validator: JSONB variants array shape & uniqueness
--    Canonical element shape:
--    { label: string, portion_note?: string, price: number (>0), is_default?: boolean }
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_valid_variants(v jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  el jsonb;
  seen_labels text[] := ARRAY[]::text[];
  lbl text;
  default_count int := 0;
BEGIN
  IF v IS NULL OR jsonb_typeof(v) <> 'array' THEN
    RETURN false;
  END IF;

  IF jsonb_array_length(v) < 1 OR jsonb_array_length(v) > 6 THEN
    RETURN false;
  END IF;

  FOR el IN SELECT value FROM jsonb_array_elements(v) LOOP
    IF jsonb_typeof(el) <> 'object' THEN
      RETURN false;
    END IF;

    -- Required: label (non-empty string)
    IF jsonb_typeof(el -> 'label') <> 'string'
       OR length(btrim(el ->> 'label')) = 0
       OR length(btrim(el ->> 'label')) > 40 THEN
      RETURN false;
    END IF;

    -- Disallow '::' in label because Zustand cart key uses `${itemId}::${variantLabel}`
    IF (el ->> 'label') LIKE '%::%' THEN
      RETURN false;
    END IF;

    lbl := lower(btrim(el ->> 'label'));
    IF lbl = ANY(seen_labels) THEN
      RETURN false;
    END IF;
    seen_labels := array_append(seen_labels, lbl);

    -- Required: price (positive finite number, <= 50000 INR sanity bound)
    IF jsonb_typeof(el -> 'price') <> 'number'
       OR (el ->> 'price')::numeric <= 0
       OR (el ->> 'price')::numeric > 50000 THEN
      RETURN false;
    END IF;

    -- Optional: portion_note (null or string <= 80 chars)
    IF (el ? 'portion_note')
       AND jsonb_typeof(el -> 'portion_note') NOT IN ('null', 'string') THEN
      RETURN false;
    END IF;
    IF jsonb_typeof(el -> 'portion_note') = 'string'
       AND length(el ->> 'portion_note') > 80 THEN
      RETURN false;
    END IF;

    -- Optional: is_default (boolean; at most one default allowed)
    IF (el ? 'is_default') THEN
      IF jsonb_typeof(el -> 'is_default') <> 'boolean' THEN
        RETURN false;
      END IF;
      IF (el ->> 'is_default')::boolean = true THEN
        default_count := default_count + 1;
      END IF;
    END IF;
  END LOOP;

  IF default_count > 1 THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Immutable Validator: delivery_zones JSONB string array
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_valid_string_array(v jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  el jsonb;
BEGIN
  IF v IS NULL OR jsonb_typeof(v) <> 'array' THEN
    RETURN false;
  END IF;

  IF jsonb_array_length(v) < 1 OR jsonb_array_length(v) > 40 THEN
    RETURN false;
  END IF;

  FOR el IN SELECT value FROM jsonb_array_elements(v) LOOP
    IF jsonb_typeof(el) <> 'string' OR length(btrim(el #>> '{}')) = 0 THEN
      RETURN false;
    END IF;
  END LOOP;

  RETURN true;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Table: categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text NOT NULL UNIQUE,
  name           text NOT NULL,
  description    text,
  accent_theme   text NOT NULL DEFAULT 'saffron',
  sort_order     integer NOT NULL DEFAULT 0,
  is_sunday_only boolean NOT NULL DEFAULT false,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at     timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT categories_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT categories_name_nonempty CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  CONSTRAINT categories_accent_theme_chk CHECK (accent_theme IN ('saffron', 'magenta', 'forest', 'purple')),
  CONSTRAINT categories_sort_order_chk CHECK (sort_order >= 0)
);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON public.categories (is_active, sort_order);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Table: menu_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id  uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  description  text,
  dietary_type text NOT NULL,
  variants     jsonb NOT NULL,
  image_url    text,
  is_available boolean NOT NULL DEFAULT true,
  is_featured  boolean NOT NULL DEFAULT false,
  sort_order   integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at   timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT menu_items_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT menu_items_name_nonempty CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  CONSTRAINT menu_items_dietary_type_chk CHECK (dietary_type IN ('veg', 'egg', 'non_veg')),
  CONSTRAINT menu_items_variants_chk CHECK (public.is_valid_variants(variants)),
  CONSTRAINT menu_items_image_url_chk CHECK (
    image_url IS NULL OR image_url ~ '^(https://|/images/)'
  ),
  CONSTRAINT menu_items_sort_order_chk CHECK (sort_order >= 0)
);

CREATE INDEX IF NOT EXISTS idx_menu_items_category_sort
  ON public.menu_items (category_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_menu_items_available_dietary
  ON public.menu_items (is_available, dietary_type);

CREATE INDEX IF NOT EXISTS idx_menu_items_featured
  ON public.menu_items (is_featured)
  WHERE is_featured = true;

DROP TRIGGER IF EXISTS trg_menu_items_updated_at ON public.menu_items;
CREATE TRIGGER trg_menu_items_updated_at
  BEFORE UPDATE ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Table: store_settings (singleton row, id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id                           integer PRIMARY KEY DEFAULT 1,
  brand_name                   text NOT NULL DEFAULT 'Bougainvillea Cloud Kitchen',
  whatsapp_number              text NOT NULL DEFAULT '916000828789',
  open_hour_ist                integer NOT NULL DEFAULT 9,
  close_hour_ist               integer NOT NULL DEFAULT 21,
  free_delivery_threshold      integer NOT NULL DEFAULT 350,
  delivery_fee_below_threshold integer NOT NULL DEFAULT 0,
  delivery_policy_note         text DEFAULT 'Delivery charge (if any) confirmed by kitchen on WhatsApp',
  delivery_area_label          text NOT NULL DEFAULT 'Jorhat Bypass to Dergaon',
  delivery_zones               jsonb NOT NULL DEFAULT '["Jorhat Bypass"]'::jsonb,
  force_closed                 boolean NOT NULL DEFAULT false,
  closed_notice                text,
  force_show_sunday_special    boolean NOT NULL DEFAULT false,
  allow_after_hours_preorder   boolean NOT NULL DEFAULT true,
  updated_at                   timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT store_settings_singleton CHECK (id = 1),
  CONSTRAINT store_settings_whatsapp_chk CHECK (whatsapp_number ~ '^[1-9][0-9]{9,14}$'),
  CONSTRAINT store_settings_hours_chk CHECK (
    open_hour_ist BETWEEN 0 AND 23
    AND close_hour_ist BETWEEN 1 AND 24
    AND open_hour_ist < close_hour_ist
  ),
  CONSTRAINT store_settings_threshold_chk CHECK (free_delivery_threshold >= 0),
  CONSTRAINT store_settings_fee_chk CHECK (delivery_fee_below_threshold >= 0),
  CONSTRAINT store_settings_delivery_note_len CHECK (
    delivery_policy_note IS NULL OR length(delivery_policy_note) <= 160
  ),
  CONSTRAINT store_settings_zones_chk CHECK (public.is_valid_string_array(delivery_zones)),
  CONSTRAINT store_settings_closed_notice_len CHECK (
    closed_notice IS NULL OR length(closed_notice) <= 240
  )
);

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Table: admin_users (allowlist paired with Supabase Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT admin_users_email_chk CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

-- ----------------------------------------------------------------------------
-- 8. Security Definer Helper: public.is_admin()
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS au
    WHERE au.user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- ============================================================================
-- 9. Row Level Security (RLS) Policies & Storage Bucket
-- ============================================================================

ALTER TABLE public.categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users    ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- categories policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS categories_public_read  ON public.categories;
DROP POLICY IF EXISTS categories_admin_read   ON public.categories;
DROP POLICY IF EXISTS categories_admin_insert ON public.categories;
DROP POLICY IF EXISTS categories_admin_update ON public.categories;
DROP POLICY IF EXISTS categories_admin_delete ON public.categories;

CREATE POLICY categories_public_read
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY categories_admin_read
  ON public.categories FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY categories_admin_insert
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY categories_admin_update
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY categories_admin_delete
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- menu_items policies
-- Note: Items marked is_available = false remain readable so the storefront
-- can show a "Sold Out" badge and reconcile stale carts cleanly. Only items
-- inside an inactive category are hidden from anon.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS menu_items_public_read  ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_read   ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_insert ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_update ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_delete ON public.menu_items;

CREATE POLICY menu_items_public_read
  ON public.menu_items FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.categories AS c
      WHERE c.id = menu_items.category_id
        AND c.is_active = true
    )
  );

CREATE POLICY menu_items_admin_read
  ON public.menu_items FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY menu_items_admin_insert
  ON public.menu_items FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY menu_items_admin_update
  ON public.menu_items FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY menu_items_admin_delete
  ON public.menu_items FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- store_settings policies (singleton row id = 1; no client INSERT/DELETE)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS store_settings_public_read  ON public.store_settings;
DROP POLICY IF EXISTS store_settings_admin_update ON public.store_settings;

CREATE POLICY store_settings_public_read
  ON public.store_settings FOR SELECT
  TO anon, authenticated
  USING (id = 1);

CREATE POLICY store_settings_admin_update
  ON public.store_settings FOR UPDATE
  TO authenticated
  USING (id = 1 AND public.is_admin())
  WITH CHECK (id = 1 AND public.is_admin());

-- ----------------------------------------------------------------------------
-- admin_users policies (read own membership; mutations via SQL Editor / service_role only)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS admin_users_self_read ON public.admin_users;

CREATE POLICY admin_users_self_read
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- Supabase Storage bucket: menu-images
-- Public read for zero-auth CDN image delivery; admin-only write/replace/delete.
-- Bucket hard size limit = 512 KB (client compresses to <= 80 KB WebP).
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-images',
  'menu-images',
  true,
  524288,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS menu_images_public_read  ON storage.objects;
DROP POLICY IF EXISTS menu_images_admin_insert ON storage.objects;
DROP POLICY IF EXISTS menu_images_admin_update ON storage.objects;
DROP POLICY IF EXISTS menu_images_admin_delete ON storage.objects;

CREATE POLICY menu_images_public_read
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'menu-images');

CREATE POLICY menu_images_admin_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'menu-images' AND public.is_admin());

CREATE POLICY menu_images_admin_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'menu-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'menu-images' AND public.is_admin());

CREATE POLICY menu_images_admin_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'menu-images' AND public.is_admin());

-- ----------------------------------------------------------------------------
-- Explicit Table Grants (required on newer hardened Supabase projects)
-- Row Level Security policies above still enforce row-level & admin checks.
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.categories, public.menu_items, public.store_settings
  TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.categories, public.menu_items
  TO authenticated;

GRANT UPDATE ON public.store_settings
  TO authenticated;

GRANT SELECT ON public.admin_users
  TO authenticated;
