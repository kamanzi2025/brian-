-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — Migration v5: payments.customer_id
-- Run this in Supabase SQL Editor BEFORE deploying the app version that writes
-- it, or payment uploads will be rejected. Safe to run multiple times.
--
-- Customer payments now record which customer paid, so every payment can be
-- traced and matched against that customer's balance.
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments (customer_id);
