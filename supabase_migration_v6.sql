-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — Migration v6: payments.deleted (soft delete)
-- Run this in Supabase SQL Editor. Safe to run multiple times.
--
-- Sync only copies rows; it cannot propagate a hard DELETE, so a payment
-- removed in Supabase would live on in every device's local copy. Marking it
-- deleted instead syncs like any other edit, and the app ignores such rows.
-- Nullable on purpose: rows pushed by older app versions omit the field.
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE payments ADD COLUMN IF NOT EXISTS deleted BOOLEAN DEFAULT FALSE;
