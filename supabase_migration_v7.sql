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
