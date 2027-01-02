-- ============================================================================
-- Bougainvillea Cloud Kitchen — Remove hardcoded Rs 30 fee & add policy note
-- File: supabase/migrations/0004_delivery_policy_note.sql
-- Non-destructive & idempotent: safe to run on live production database
-- ============================================================================

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS delivery_policy_note text
  DEFAULT 'Delivery charge (if any) confirmed by kitchen on WhatsApp';

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS store_settings_delivery_note_len;

ALTER TABLE public.store_settings
  ADD CONSTRAINT store_settings_delivery_note_len
  CHECK (delivery_policy_note IS NULL OR length(delivery_policy_note) <= 160);

ALTER TABLE public.store_settings
  ALTER COLUMN delivery_fee_below_threshold SET DEFAULT 0;

UPDATE public.store_settings
SET
  delivery_fee_below_threshold = 0,
  delivery_policy_note = COALESCE(
    delivery_policy_note,
    'Delivery charge (if any) confirmed by kitchen on WhatsApp'
  )
WHERE id = 1;
