-- ═════ 1 of 2: supabase_migration_v7.sql — adds products.description + index on products.sku ═════
-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — Migration v7: products.description
-- Run this in Supabase SQL Editor BEFORE deploying the app version that uses it.
-- Safe to run multiple times.
--
-- The app now writes `description` on every product save. Without this column
-- every product push fails, so products stop syncing between devices.
-- Nullable on purpose: existing products keep working with it empty.
-- (The part number already lives in the existing `sku` column.)
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT;

CREATE INDEX IF NOT EXISTS idx_products_sku ON products (sku);

-- ═════ 2 of 2: supabase_migration_v8.sql — syncs fixed expenses; adds loans table ═════
-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — Migration v8: sync fixed expenses + new loans table
-- Run this in the Supabase SQL Editor BEFORE deploying the app version that
-- syncs them. Safe to run multiple times. It only ADDS columns, tables,
-- triggers and policies — it never deletes or rewrites existing rows.
--
-- Tables touched:
--   fixed_expense_config  (already exists from v2; gets start/end dates)
--   loans                 (new)
--
-- Why: fixed monthly expenses lived only in each browser (IndexedDB), so a
-- second device showed none and its reports differed. Both tables now sync
-- like sales and expenses: pushed from devices, pulled by server `updated_at`.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. fixed_expense_config ──────────────────────────────────────────────────
-- Created by v2 in most projects; CREATE ... IF NOT EXISTS keeps this safe
-- if it was never run. (Never drops or recreates an existing table.)
CREATE TABLE IF NOT EXISTS fixed_expense_config (
  id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  rent         NUMERIC(12,2) NOT NULL DEFAULT 0,
  salaries     NUMERIC(12,2) NOT NULL DEFAULT 0,
  electricity  NUMERIC(12,2) NOT NULL DEFAULT 0,
  water        NUMERIC(12,2) NOT NULL DEFAULT 0,
  fuel         NUMERIC(12,2) NOT NULL DEFAULT 0,
  bank_loan    NUMERIC(12,2) NOT NULL DEFAULT 0,
  other_fixed  NUMERIC(12,2) NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
  synced       BOOLEAN       NOT NULL DEFAULT TRUE
);

-- The app writes the period these amounts apply to; no earlier migration
-- added these columns, so every push of the config would have been rejected.
ALTER TABLE fixed_expense_config ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE fixed_expense_config ADD COLUMN IF NOT EXISTS end_date   DATE;

-- ── 2. loans ─────────────────────────────────────────────────────────────────
-- One row per loan. The amount is charged once for every calendar month from
-- start_date's month to end_date's month (or today's month if end_date is
-- NULL), never in future months. `deleted` is a soft delete so that removing
-- a loan on one device reaches every device.
CREATE TABLE IF NOT EXISTS loans (
  id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT          NOT NULL,
  lender         TEXT,
  monthly_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (monthly_amount >= 0),
  start_date     DATE          NOT NULL,
  end_date       DATE,
  note           TEXT,
  deleted        BOOLEAN       NOT NULL DEFAULT FALSE,
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
  synced         BOOLEAN       NOT NULL DEFAULT TRUE
);

-- ── 3. Server-side updated_at on INSERT and UPDATE (the sync cursor) ─────────
-- Same as v3. v3 did not cover fixed_expense_config, whose v2 trigger fires
-- on UPDATE only. Without this, a device with a wrong clock could insert a row
-- other devices never pull.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['fixed_expense_config', 'loans']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', t || '_updated_at', t);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t || '_updated_at', t
    );
  END LOOP;
END $$;

-- ── 4. Pull indexes ──────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_fixed_expense_config_updated ON fixed_expense_config (updated_at);
CREATE INDEX IF NOT EXISTS idx_loans_updated                ON loans (updated_at);

-- ── 5. Row-level security (same rule as every other table) ───────────────────
ALTER TABLE fixed_expense_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans                ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'fixed_expense_config'
      AND policyname = 'owner full access'
  ) THEN
    CREATE POLICY "owner full access" ON fixed_expense_config
      FOR ALL USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'loans'
      AND policyname = 'owner full access'
  ) THEN
    CREATE POLICY "owner full access" ON loans
      FOR ALL USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ── 6. Table privileges for logged-in users ──────────────────────────────────
-- Row-level security decides WHICH rows; these grants let the "authenticated"
-- role touch the tables at all. GRANT is idempotent (safe to run again).
GRANT SELECT, INSERT, UPDATE, DELETE ON loans                TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON fixed_expense_config TO authenticated;
