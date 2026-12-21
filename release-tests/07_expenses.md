# 07. Expenses: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Expenses**. Use the real labels below. Report what you actually see, never what you expect.

**FIRST LINE OF YOUR REPORT (mandatory):** `TEST app (localhost:5176, Supabase jkjyjterbjvmpbrxdryl)`. Check it before anything else: the page address must be `localhost:5176`, and every network request to Supabase must go to `jkjyjterbjvmpbrxdryl.supabase.co`. **If any other Supabase host appears, STOP at once, do nothing else, and report only that.**

## Safety rules (obey all of them)
1. Never type a password, never click "Sign out". If the app shows the Login screen, stop and tell the user to sign in by hand.
2. Never click **Print**, **WhatsApp**, **Email** or **Print / Save as PDF** (the print dialog cannot be driven). Opening the invoice with **View invoice** and closing it with **x** is allowed.
3. Create records only with names that start with **"TEST Btn"** (customers, suppliers, products, loans, tabs). For records that have no name field (sales, payments, expenses, returns, quotations), put "TEST Btn" in the salesman, note, description or reason field.
4. Never edit, remove, void or delete a seed record (every seed name starts with "TEST", plus the two products named exactly "Brake pads"). Only records YOU created with "TEST Btn" may be changed, removed or voided.
5. Do not clear browser data, do not change the Appearance setting unless a step says so, and do not touch other sites or tabs.
6. Native browser pop-ups (window.confirm / alert, for example when removing a product or a loan) block the page and cannot be driven safely: do NOT trigger them. Mark any step that opens one as **BY HAND** and skip it.
7. If something breaks (blank screen, error banner), take note of the exact text, then continue with the next step.
8. Finish with a **short list of every record you created** (type, name or description, amount).

## Starting state
Seed data, freshly reset. Today is between 16 and 31 December 2026. Seed: 6 products, 2 customers (TEST Customer One, TEST Customer Two), 0 suppliers, 14 sales (25 Nov to 16 Dec), 8 expenses, 0 loans, 0 fixed expenses. Baseline P&L (Reports > P & L): This Month Revenue 383,000, Cost of Goods Sold 255,500, Gross Profit 127,500, Operating Expenses 768,500, Net Profit -641,000.
**Step 0:** open Reports > P & L > This Month and confirm Net Profit is -641,000. If it is not, STOP and write "START STATE NOT CLEAN"; the user must run RESET_TEST_DB.sql first.

## Amounts
Money is shown as whole francs with thousands commas (for example 383,000). Invoices keep cents when a value has cents.

## Tables below
Each row is one thing to do. "Expected" is what the app should do. Mark each row **PASS**, **FAIL** (write what you saw), **BY HAND** (Chrome cannot do it: real clipboard paste, print dialog, file chooser, download check, phone-only feature), or **BLOCKED** (could not reach it; say why). Do not skip a row.

This file CREATES 3 one-off expenses with "TEST Btn" in the description. There is no edit and no delete for an expense in the app (this is by design in this release); the reset script removes them later.

## A. Add Expense (title "Add Expense": More > Add Expense, or Home > Quick Actions > Add Expense)
| # | Control / step | Expected result |
|---|---|---|
| X1 | The form | Fields **Date** (defaults to today), **Category** (a list starting with "— Select —"), **Amount**, **Description** (placeholder "Optional notes about this expense…"), button **Save Expense**. |
| X2 | Category list contents | Rent, Salaries, Electricity, Water, Fuel, Bank Loan, Transport, Maintenance, Advertising, Supplies, Other (11 choices, no free text). |
| X3 | Click **Save Expense** with nothing chosen | Error "Select a category." |
| X4 | Choose Category **Fuel**, leave the amount empty, click **Save Expense** | Error "Enter a valid amount." |
| X5 | Type Amount `0`, click **Save Expense**. Then clear the box and try to type `-5` | `0` gives the error "Enter a valid amount." (never saved). The money box accepts digits only: a minus sign cannot be typed, so typing `-5` shows **5**. Rule for the whole sheet: no stray record without "TEST Btn" text may be saved; if a record without that text appears in the Expenses list, report it as a bug. |
| X6 | Type Amount key by key as `1500.5` | The box shows **1,500** (the typed dot and the digit after it are dropped; it must never become 15,005). Letters typed in the box are ignored. |
| X7 | **SAVE EXPENSE 1:** Date today, Category **Fuel**, Amount `3000`, Description `TEST Btn fuel`. Click **Save Expense** | Saved; goes to More. |
| X8 | **SAVE EXPENSE 2:** Date `2026-12-12`, Category **Transport**, Amount `2500`, Description `TEST Btn transport` | Saved; accepts a past date. |
| X9 | **SAVE EXPENSE 3:** Date `2026-11-27`, Category **Other**, Amount `1000`, Description `TEST Btn old` | Saved; a November date is accepted (it counts as Last Month in reports). |

## B. Expense History (title "Expenses", More > Expense History)
The counts below assume today is 16 to 26 December 2026 (the "last 30 days" must still reach 27 Nov).

Seed expenses: 8 rows, 796,500 in total. With your 3 new ones: 11 rows, total **803,000** (796,500 + 3,000 + 2,500 + 1,000).

| # | Control / step | Expected result |
|---|---|---|
| X10 | Open the list | Opens with the last 30 days; a red summary shows the number of expenses and the total: **11** and **803,000**. Newest first. |
| X11 | Row content | Each row: description (or category), date, category, amount. Example: "TEST Btn fuel", today, Fuel, 3,000. The seed row "TEST DATA - one-off bank loan instalment" shows Bank Loan, 2026-12-03, **700,000**. |
| X12 | Date presets (same pills as Sales: Today, This week, This month, Last 30d) | **Today**: only the Fuel expense (3,000). **This month**: Dec expenses = 768,500 + 3,000 + 2,500 = **774,000** (7 rows). **Last 30d**: all 11 rows (803,000). |
| X13 | Category pills (All plus the categories that exist) | Click **Fuel**: one row, 3,000. **Bank Loan**: one row, 700,000. **All** shows everything again. |
| X14 | Search box "Search description, category, date, amount…" | `loan` finds the Bank Loan expense; `700000` and `700,000` both find it; `TEST Btn` finds your 3; `2026-12-03` finds the Bank Loan one; the clear (x) button empties the box. |
| X15 | Button **+ Add Expense** at the bottom | Opens Add Expense. Go back. |
| X16 | Click a row | Nothing opens: there is no edit and no delete for an expense (note only). |

## C. Effect on reports (read-only checks)
| # | Control / step | Expected result |
|---|---|---|
| X17 | Reports > P & L > This Month | Operating Expenses **774,000** (was 768,500); Net Profit **-646,500**. Expenses by Category now includes **Fuel 3,000** and Transport **22,500**. |
| X18 | Reports > P & L > Last Month | Operating Expenses **29,000** (was 28,000; your 27 Nov "Other" 1,000 is in November); Net Profit **50,500**. |
| X19 | Reports > Cash Flow > This Month | Cash Out **774,000**. |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
