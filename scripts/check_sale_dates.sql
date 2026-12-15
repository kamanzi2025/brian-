-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — sales that got the PREVIOUS day's date.
-- READ-ONLY. Run in the Supabase SQL Editor. Nothing here changes data.
--
-- Until the Kigali date fix, `today()` used UTC, so a sale made between
-- 00:00 and 02:00 Kigali time (22:00–24:00 UTC) was dated one day early.
--
-- `sales` has no created_at column, and its updated_at changes on every edit
-- or void. The time a sale was made is taken from the stock movement written
-- with it (stock_movements.created_at, reference_type = 'sale'), which is set
-- once at the moment of sale. Sales without a stock movement can't be checked.
-- ─────────────────────────────────────────────────────────────────────────────

WITH sale_time AS (
  SELECT reference_id AS sale_id, MIN(created_at) AS made_at
  FROM stock_movements
  WHERE reference_type = 'sale' AND reference_id IS NOT NULL
  GROUP BY reference_id
)
SELECT
  s.id,
  s.date                                              AS stored_date,
  (t.made_at AT TIME ZONE 'Africa/Kigali')            AS made_at_kigali,
  (t.made_at AT TIME ZONE 'Africa/Kigali')::date      AS correct_date,
  s.total,
  s.voided
FROM sales s
JOIN sale_time t ON t.sale_id = s.id
WHERE (t.made_at AT TIME ZONE 'Africa/Kigali')::time < TIME '02:00'
  AND s.date = (t.made_at AT TIME ZONE 'Africa/Kigali')::date - 1
ORDER BY t.made_at;

-- To see how many sales could not be checked (no stock movement):
-- SELECT COUNT(*) FROM sales s
-- WHERE NOT EXISTS (SELECT 1 FROM stock_movements m
--                   WHERE m.reference_type = 'sale' AND m.reference_id = s.id);
