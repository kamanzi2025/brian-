-- ═════════════════════════════════════════════════════════════════════════════
-- MARK_TEST_PROJECT.sql — run ONCE, ONLY on the TEST Supabase project.
--
-- Creates a tiny table `test_project_marker` holding one row, 'TEST PROJECT ONLY'.
-- RESET_TEST_DB.sql refuses to run unless this row exists, so pasting the reset
-- script into the REAL project can never delete anything there.
--
-- The table is locked: row-level security is on with NO policies, and every
-- privilege is revoked from everyone (the app, anonymous visitors, logged-in
-- users). Only the project owner in the SQL Editor can read it.
--
-- Safety: it stops if the project already contains products that do not look
-- like test data (a real shop's products), and it never touches any app table.
-- Safe to run twice.
-- ═════════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  -- If the app's products table exists, every product must look like seed/test data.
  IF to_regclass('public.products') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.products
      WHERE COALESCE(name, '')        NOT ILIKE '%TEST%'
        AND COALESCE(sku, '')         NOT ILIKE '%TEST%'
        AND COALESCE(description, '') NOT ILIKE '%TEST%'
        AND COALESCE(category, '')    NOT ILIKE '%TEST%'
    ) THEN
      RAISE EXCEPTION 'STOP: this project has products that do not look like test data. This looks like the REAL project. Nothing was created.';
    END IF;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.test_project_marker (
  marker TEXT PRIMARY KEY
);

INSERT INTO public.test_project_marker (marker)
VALUES ('TEST PROJECT ONLY')
ON CONFLICT (marker) DO NOTHING;

-- Grants nothing to anyone.
ALTER TABLE public.test_project_marker ENABLE ROW LEVEL SECURITY;   -- and no policies are created
REVOKE ALL ON public.test_project_marker FROM PUBLIC, anon, authenticated;

-- Check (read-only): must return exactly one row saying TEST PROJECT ONLY.
SELECT marker FROM public.test_project_marker;
