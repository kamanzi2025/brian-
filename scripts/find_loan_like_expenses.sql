-- ─────────────────────────────────────────────────────────────────────────────
-- AutoParts Manager — find loans recorded OUTSIDE the Loans page.
-- READ-ONLY. Run in the Supabase SQL Editor. Nothing here changes data.
--
-- Loans should be tracked only on the Loans page. Anything listed below looks
-- like a loan but lives in Fixed Expenses or in one-off expenses. Add each one
-- to Loans by hand (name, monthly amount, start and end month), then set the
-- fixed Bank Loan amount to 0.
--
-- Until you do, reports already avoid double counting: in any month where a
-- loan from the Loans page applies, the fixed Bank Loan amount and one-off
-- "Bank Loan" expenses for that month are left out. In months with no loan on
-- the Loans page they still count as before.
--
-- Needs supabase_migration_v8.sql (start_date / end_date columns) applied first;
-- if it is not applied yet, remove those two columns from query 1.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Fixed Expenses: a monthly "Bank Loan" amount.
SELECT 'fixed expense' AS source,
       'Bank Loan'     AS name,
       bank_loan       AS monthly_amount,
       start_date,
       end_date,
       updated_at
FROM fixed_expense_config
WHERE bank_loan > 0;

-- 2. One-off expenses that look like loan payments (category or description
--    mentions "loan"). Review the dates and amounts to work out each loan's
--    monthly amount and period.
SELECT 'expense'                    AS source,
       date,
       category,
       amount,
       description,
       to_char(date, 'YYYY-MM')     AS month,
       id
FROM expenses
WHERE category = 'Bank Loan'
   OR category ILIKE '%loan%'
   OR description ILIKE '%loan%'
ORDER BY date;

-- 3. Same, grouped by month — a quick view of what each month was charged.
SELECT to_char(date, 'YYYY-MM') AS month,
       COUNT(*)                 AS entries,
       SUM(amount)              AS total
FROM expenses
WHERE category = 'Bank Loan'
   OR category ILIKE '%loan%'
   OR description ILIKE '%loan%'
GROUP BY 1
ORDER BY 1;

-- 4. Loans already on the Loans page (after migration v8), for comparison.
SELECT name, lender, monthly_amount, start_date, end_date, deleted
FROM loans
ORDER BY start_date;
