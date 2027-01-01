-- ============================================================================
-- Bougainvillea Cloud Kitchen — Complete Idempotent Seed Blueprint
-- File: supabase/seed.sql
-- Contents: store_settings (1 row) + categories (5 rows) + menu_items (22 rows)
-- ============================================================================

-- 1. Default singleton store_settings
INSERT INTO public.store_settings (
  id,
  brand_name,
  whatsapp_number,
  open_hour_ist,
  close_hour_ist,
  free_delivery_threshold,
  delivery_fee_below_threshold,
  delivery_area_label,
  delivery_zones,
  force_closed,
  closed_notice,
  force_show_sunday_special,
  allow_after_hours_preorder
) VALUES (
  1,
  'Bougainvillea Cloud Kitchen',
  '916000828789',
  9,
  21,
  350,
  30,
  'Jorhat Bypass to Dergaon',
  '[
    "Jorhat Bypass",
    "Choladhara / Tarajan Edge",
    "Pulibor",
    "Kenduguri",
    "Kokilamukh Rd Jn",
    "Dhekorgorah",
    "Kakodonga",
    "Dergaon Chariali",
    "Dergaon Town / PTC",
    "Other (within Jorhat Bypass - Dergaon)"
  ]'::jsonb,
  false,
  NULL,
  false,
  true
)
ON CONFLICT (id) DO NOTHING;

-- NOTE: store_settings uses DO NOTHING so re-running seed never overwrites
-- live owner overrides (hours, fees, force_closed, custom zones).

-- 2. All 5 Canonical Categories
INSERT INTO public.categories (slug, name, description, accent_theme, sort_order, is_sunday_only, is_active)
VALUES
  ('snacks',           'Snacks',             'Hot rolls, homestyle parathas & hearty bites cooked fresh to order.',        'saffron', 1, false, true),
  ('thali',            'Thali',              'Wholesome homemade meal plates with rice, dal, sabji & comforting sides.', 'magenta', 2, false, true),
  ('pulao-fried-rice', 'Pulao & Fried Rice', 'Aromatic signature pulaos & wok-tossed fried rice in Half or Full plates.','forest',  3, false, true),
  ('curry',            'Curry',              'Slow-cooked rich gravies crafted with real spices & generous pieces.',     'saffron', 4, false, true),
  ('sunday-special',   'Sunday Special',     'Weekend feast biryanis — slow-dum cooked exclusively every Sunday.',       'purple',  5, true,  true)
ON CONFLICT (slug) DO UPDATE SET
  name           = EXCLUDED.name,
  description    = EXCLUDED.description,
  accent_theme   = EXCLUDED.accent_theme,
  sort_order     = EXCLUDED.sort_order,
  is_sunday_only = EXCLUDED.is_sunday_only,
  is_active      = EXCLUDED.is_active;

-- 3. All 22 Canonical Menu Items (lookup category_id dynamically by slug)
WITH cat AS (
  SELECT id, slug FROM public.categories
),
seed_items (
  category_slug, slug, name, description, dietary_type, variants, is_featured, sort_order
) AS (
  VALUES
  -- ── Snacks (6 items, Single Price, saffron) ───────────────────────────────
  ('snacks', 'egg-roll', 'Egg roll',
    NULL, 'egg',
    '[{"label":"Regular","price":60,"is_default":true}]'::jsonb,
    false, 1),
  ('snacks', 'veg-roll', 'Veg roll',
    NULL, 'veg',
    '[{"label":"Regular","price":50,"is_default":true}]'::jsonb,
    false, 2),
  ('snacks', 'chicken-roll', 'Chicken roll',
    NULL, 'non_veg',
    '[{"label":"Regular","price":80,"is_default":true}]'::jsonb,
    true,  3),
  ('snacks', 'egg-bhurji-2-paratha', 'Egg bhurji + 2 paratha',
    NULL, 'egg',
    '[{"label":"Regular","price":80,"is_default":true}]'::jsonb,
    false, 4),
  ('snacks', 'aloo-paratha-pickle', 'Aloo paratha + pickle (1 piece)',
    NULL, 'veg',
    '[{"label":"Regular","portion_note":"1 piece","price":50,"is_default":true}]'::jsonb,
    false, 5),
  ('snacks', 'chole-bhatura', 'Chole bhatura (2 big bhatura)',
    NULL, 'veg',
    '[{"label":"Regular","portion_note":"2 big bhatura","price":130,"is_default":true}]'::jsonb,
    true,  6),

  -- ── Thali (4 items, Single Price, magenta) ────────────────────────────────
  ('thali', 'veg-thali', 'Veg thali',
    'rice + dal + sabji + papad + pickle + salad', 'veg',
    '[{"label":"Regular","price":100,"is_default":true}]'::jsonb,
    false, 1),
  ('thali', 'egg-thali', 'Egg thali',
    'Egg curry (2 eggs) + rice + dal + sabji + papad + pickle', 'egg',
    '[{"label":"Regular","price":130,"is_default":true}]'::jsonb,
    false, 2),
  ('thali', 'chicken-thali', 'Chicken thali',
    'Chicken curry (2 pieces) + rice + sabji + dal, salad, pickle', 'non_veg',
    '[{"label":"Regular","price":160,"is_default":true}]'::jsonb,
    true,  3),
  ('thali', 'fish-thali', 'Fish thali',
    'fish curry (2 pieces) + rice + dal + sabji + papad + salad', 'non_veg',
    '[{"label":"Regular","price":160,"is_default":true}]'::jsonb,
    false, 4),

  -- ── Pulao & Fried Rice (6 items, Half / Full Variants, forest) ────────────
  ('pulao-fried-rice', 'kabsa-pulao-chicken', 'Kabsa Pulao (Chicken)',
    'Fragrant spiced rice topped with tender chicken, infused with traditional Arabian herbs and aromatic spices.', 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":220}]'::jsonb,
    true,  1),
  ('pulao-fried-rice', 'kabuli-pulao-chicken', 'Kabuli Pulao (Chicken)',
    'Fragrant Afghan-style rice with tender chicken, sweet raisins and aromatic spices.', 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":220}]'::jsonb,
    true,  2),
  ('pulao-fried-rice', 'chicken-fried-rice', 'Chicken fried rice',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"Half plate","price":100,"is_default":true},{"label":"Full","portion_note":"Full plate","price":160}]'::jsonb,
    false, 3),
  ('pulao-fried-rice', 'egg-fried-rice', 'Egg fried rice',
    NULL, 'egg',
    '[{"label":"Half","portion_note":"Half plate","price":80,"is_default":true},{"label":"Full","portion_note":"Full plate","price":140}]'::jsonb,
    false, 4),
  ('pulao-fried-rice', 'veg-fried-rice', 'Veg fried rice',
    NULL, 'veg',
    '[{"label":"Half","portion_note":"Half plate","price":60,"is_default":true},{"label":"Full","portion_note":"Full plate","price":100}]'::jsonb,
    false, 5),
  ('pulao-fried-rice', 'chilli-garlic-chicken-fried-rice', 'Chilli garlic chicken fried rice',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"Half plate","price":120,"is_default":true},{"label":"Full","portion_note":"Full plate","price":200}]'::jsonb,
    false, 6),

  -- ── Curry (4 items, Half / Full Variants, saffron) ────────────────────────
  ('curry', 'chicken-curry', 'Chicken curry',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":200}]'::jsonb,
    false, 1),
  ('curry', 'chicken-bhuna', 'Chicken bhuna',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":200}]'::jsonb,
    false, 2),
  ('curry', 'chicken-korma', 'Chicken korma',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":150,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":220}]'::jsonb,
    true,  3),
  ('curry', 'fish-curry', 'Fish curry',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"1 big piece","price":120,"is_default":true},{"label":"Full","portion_note":"2 big pieces","price":180}]'::jsonb,
    false, 4),

  -- ── Sunday Special (2 items, Half / Full Variants, purple, sunday-only) ───
  ('sunday-special', 'hyderabadi-chicken-biryani', 'Hyderabadi chicken biryani',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":150,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":280}]'::jsonb,
    true,  1),
  ('sunday-special', 'muradabadi-chicken-biryani', 'Muradabadi chicken biryani',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":150,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":280}]'::jsonb,
    true,  2)
)
INSERT INTO public.menu_items (
  category_id, slug, name, description, dietary_type, variants, image_url, is_available, is_featured, sort_order
)
SELECT
  cat.id,
  s.slug,
  s.name,
  s.description,
  s.dietary_type,
  s.variants,
  CASE
    WHEN s.slug IN ('egg-bhurji-2-paratha', 'aloo-paratha-pickle', 'egg-thali', 'fish-thali') THEN NULL
    ELSE '/images/menu/' || s.slug || '.webp'
  END,
  true,
  s.is_featured,
  s.sort_order
FROM seed_items AS s
JOIN cat ON cat.slug = s.category_slug
ON CONFLICT (slug) DO UPDATE SET
  category_id  = EXCLUDED.category_id,
  name         = EXCLUDED.name,
  description  = EXCLUDED.description,
  dietary_type = EXCLUDED.dietary_type,
  variants     = EXCLUDED.variants,
  image_url    = COALESCE(public.menu_items.image_url, EXCLUDED.image_url),
  is_featured  = EXCLUDED.is_featured,
  sort_order   = EXCLUDED.sort_order;
-- Uses COALESCE on image_url and omits is_available from DO UPDATE so re-running
-- seed preserves live uploaded photos and current Sold Out states.
