-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — find expenses that may double-count fixed monthly costs.
-- READ-ONLY. Run in the Supabase SQL Editor. Nothing here changes data.
--
-- BACK UP FIRST before deleting anything (More → Export backup in the app,
-- and/or Supabase → Database → Backups).
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Exact duplicates: same date, category, amount and description.
--    (The 2026-10-01 data restore is a likely source.)
SELECT date, category, amount, description, COUNT(*) AS copies,
       array_agg(id ORDER BY updated_at) AS ids
FROM expenses
GROUP BY date, category, amount, description
HAVING COUNT(*) > 1
ORDER BY date;

-- 2. One-off expenses logged in a category that is also a fixed monthly cost.
--    Since this fix the report uses the logged amount for that month instead
--    of the fixed one, so these are no longer double-counted — listed for review.
SELECT to_char(date, 'YYYY-MM') AS month, category, COUNT(*) AS entries, SUM(amount) AS total
FROM expenses
WHERE category IN ('Rent', 'Salaries', 'Electricity', 'Water', 'Fuel', 'Bank Loan')
GROUP BY 1, 2
ORDER BY 1, 2;

-- 3. (Only after reviewing query 1 and backing up.) Deletes all but the oldest
--    copy of each exact duplicate. NOTE: sync cannot propagate deletes, so each
--    device keeps its local copy; clear site data / re-install the app on each
--    device afterwards so it re-downloads from Supabase.
--
-- DELETE FROM expenses e
-- USING (
--   SELECT id, ROW_NUMBER() OVER (
--     PARTITION BY date, category, amount, description ORDER BY updated_at, id
--   ) AS rn
--   FROM expenses
-- ) d
-- WHERE e.id = d.id AND d.rn > 1;
