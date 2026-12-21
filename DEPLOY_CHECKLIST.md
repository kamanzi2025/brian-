# Deploy checklist — release-sync-loans

Live now: `origin/render-migration` at commit `07951f7` (Render auto-deploys it).
Ready to ship: local branch `release-sync-loans` (9 commits ahead of live, no glass design).
Supabase project ref: `lanjpqjbhsnmgdpltylw` (Free plan). v4, v5, v6 already applied.

Nothing below has been done yet. Do the steps in order and stop if any check fails.

## 0. What the release contains
| Commit | What | Needs SQL |
|---|---|---|
| a424b78 | Part number + description on sales, CSV import | v7 |
| 1d836bc | Fixed expenses counted once per month | – |
| 0736a72 | Kigali dates, loading state instead of zeros | – |
| 7fde222 | Invoice print fix | – |
| 180c80b | Fixed expenses + loans sync, Loans page | v8 |
| cff8ea1, 3af984b, f8c0e42, 0875d7e | .gitignore, search by description, tests, Loans styling | – |

Report numbers WILL change for Bryan (months counted once, Kigali dates). Tell him before he sees them.

## 1. Back up first (Free plan has no automatic backups)
1. On EVERY device that has been used: More → Export Data. Keep the files. This is the only copy of anything not yet synced.
2. Supabase → Table Editor → each of products, customers, suppliers, sales, sale_items, purchases, purchase_items, expenses, payments, quotations, returns, stock_movements, supplier_tabs, fixed_expense_config → Export to CSV.
3. Optional full dump (use the connection string from Supabase → Project Settings → Database; never paste it into chat or commit it):
   `pg_dump "$SUPABASE_DB_URL" --no-owner -Fc -f autoparts-backup.dump`
4. Open the app on each device, wait until sync finishes (no error banner on Home) BEFORE going further, so nothing is stuck unsynced.

## 2. Run the SQL (before any push)
Supabase → SQL Editor → paste all of `MIGRATIONS_TO_RUN.sql` (v7 then v8) → Run. Safe to run twice. The only DROP is `DROP TRIGGER IF EXISTS` on two triggers that are recreated immediately; no data is touched.

Check v7:
```sql
SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='products' AND column_name='description';   -- 1 row
SELECT indexname FROM pg_indexes WHERE tablename='products' AND indexname='idx_products_sku'; -- 1 row
```
Check v8:
```sql
SELECT table_name, column_name FROM information_schema.columns
WHERE table_schema='public' AND
  ((table_name='fixed_expense_config' AND column_name IN ('start_date','end_date')) OR table_name='loans')
ORDER BY 1,2;                      -- start_date, end_date on fixed_expense_config; 10 columns on loans

SELECT event_object_table, trigger_name, string_agg(event_manipulation, ',' ORDER BY event_manipulation) AS fires_on
FROM information_schema.triggers
WHERE event_object_table IN ('fixed_expense_config','loans') GROUP BY 1,2;   -- INSERT,UPDATE for both

SELECT tablename, policyname FROM pg_policies
WHERE tablename IN ('fixed_expense_config','loans');                          -- "owner full access" on both
```
Sanity check that earlier migrations are there:
```sql
SELECT column_name, table_name FROM information_schema.columns
WHERE table_schema='public' AND
  ((table_name='sales' AND column_name='vat_included') OR
   (table_name='payments' AND column_name IN ('customer_id','deleted')));       -- 3 rows
```

## 3. Push order
Render deploys only `render-migration` of `origin` (kamanzi2025/brian-). Do not push to `newrepo`.
1. `git push origin release-sync-loans` — safe, does NOT deploy; it is the off-laptop copy.
2. Confirm step 2 checks passed.
3. `git switch render-migration && git merge --ff-only release-sync-loans` (must be a fast-forward; if not, stop).
4. `git push origin render-migration` — THIS DEPLOYS (auto-deploy on). Watch the deploy in Render until "Live".
5. Later, not part of this deploy: merge `release-sync-loans` into `glass-design` (expect conflicts in Loans.jsx / FixedExpenses.jsx / More.jsx / package.json; keep the glass classes) and push `glass-design` as a branch. The unfinished login work is in `git stash` ("WIP login/password-reset") — not in this release.
6. Do not push `main` (it is 11+ commits behind and is not deployed).

## 4. Test on two devices after the deploy
Device A = the device where Bryan originally typed the fixed expenses. Device B = any other (e.g. the browser that shows them blank).
1. A first. Open the app online (it reloads itself once on the new version). Wait for sync to finish with no error banner. Do not press Save in Fixed Expenses.
2. A: More → Fixed Monthly Expenses shows Bryan's amounts; More → Loans opens. Note This Month and Last Month report totals.
3. Supabase check:
   ```sql
   SELECT id, rent, salaries, electricity, water, fuel, bank_loan, other_fixed, start_date, end_date
   FROM fixed_expense_config;   -- exactly 1 row, id 00000000-0000-4000-8000-000000000001
   ```
4. B: open, wait for the sync to finish. Fixed Monthly Expenses now shows the same amounts; This Month / Last Month / All Time match A.
5. Add a test loan on A (small amount), sync, check it appears on B, remove it on A, sync, check it disappears on B and the report drops it. Use a clearly named test loan.
6. Sales, VAT, stock and revenue totals must be unchanged versus the notes taken in step 2.
7. Print one invoice; check search by part number and description in New Sale and New Purchase.
8. If Bryan has a real loan: add it in Loans, then set Fixed Bank Loan to 0. Run `scripts/find_loan_like_expenses.sql` to see what is left.

## 5. Roll back
- App: Render dashboard → the service → Deploys → pick the deploy of `07951f7` → Rollback. Then turn auto-deploy off until fixed. Do not force-push.
- Database: v7 and v8 only add columns/tables, so the old app keeps working with them. Do not drop anything.
- A device already on the new version still opens with the old app (tested in a simulated browser DB: old code opens the upgraded local database and reads it). Loans/config simply stop syncing until the new version returns. Test on one device before relying on this.
- Data: restore from the step 1 exports if a table is damaged.

## 6. What could lose data or break login for everyone
- Pushing `render-migration` before the SQL: products (v7) and fixed expenses/loans (v8) fail to sync with an error banner; local data is kept and uploads once the SQL is run. No loss, but a bad first impression.
- Wrong first device: if a device with an OLD different fixed-expense setup syncs before device A, the last device to upload becomes the shared setting. Always sync A first and check step 4.3.
- Saving Fixed Expenses on a device that has not finished its first sync overwrites the shared record for everyone. A blank form is refused, a filled one is not.
- Render environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` must still be set; they are baked into the build. If missing, everyone is logged out/local-only.
- Free-plan Supabase pauses after inactivity; a paused project breaks login and sync for everyone. The "Keep Supabase Alive" workflow was failing — fix its repo secrets and confirm it runs from the repo's default branch before relying on it.
- The service worker force-reloads every open tab on update: a bad build reaches all devices at once.
- Unsynced local data is lost if a browser's site data is cleared; export first (step 1.1).
- Reports change: fixed costs counted once per month, Kigali dates, loans charged per month; in loan months the fixed Bank Loan and one-off "Bank Loan" expenses are not added on top.
- Login code is untouched by this release (login work is stashed), so login should behave as it does today.
