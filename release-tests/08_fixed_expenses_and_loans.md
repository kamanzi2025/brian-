# 08. Fixed Expenses and Loans: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Fixed Expenses and Loans**. Use the real labels below. Report what you actually see, never what you expect.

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

This file changes the SHARED fixed-expense settings (there is one record for the whole shop; the seed has none) and creates loans named "TEST Btn Loan ...". At the end you must put the fixed amounts back to 0 (step Z1). Removing a loan opens a browser pop-up, so loans are changed with **Edit** and the user removes them by hand (or RESET_TEST_DB.sql deletes them).

The numbers come from the seed. "OpEx" = Operating Expenses, "NP" = Net Profit. Revenue, Cost of Goods and Gross Profit never change in this file (This Month 383,000 / 255,500 / 127,500, Last Month 224,000 / 144,500 / 79,500, All Time 607,000 / 400,000 / 207,000). Read the numbers on **Reports > P & L** with the pills **This Month**, **Last Month** and **All Time**. After every save wait about 5 seconds; reload the Reports page if a number looks stale.

## A. The Fixed Monthly Expenses page (title "Fixed Monthly Expenses", More > Fixed Monthly Expenses)
| # | Control / step | Expected result |
|---|---|---|
| F1 | The page | A blue explanation text; seven rows with money boxes: **Rent, Salaries, Electricity, Water, Fuel, Bank Loan, Other (Fixed)** (the label "Other (Fixed)" is not cut off); **Start month** and **End month** boxes; **Total per month**; button **Save Configuration**. All amounts are empty/0 at the start. |
| F2 | Type in Rent `100000.9` key by key | The box shows **100,000** (never 1,000,009). The **Total per month** updates while typing. |
| F3 | Click **Save Configuration** with everything empty on a fresh device | Nothing is saved (a blank form never creates a record). |
| F4 | **End month** earlier than **Start month** | The month boxes do not allow it (the end box cannot be before the start box). |
| F5 | Type a Bank Loan amount (any number above 0) | A blue box **"Loans belong in Loans"** appears with a link **Loans page**. Clear the Bank Loan again to remove it. |

## B. Fixed Rent only (scenario d)
Set **Rent = 100000**, leave Start month and End month empty, click **Save Configuration**. A green text "Saved! Reports now use these amounts." appears. Reload the page: the value is still 100,000 and the page shows **Total per month 100,000**.

| # | Control / step | Expected result |
|---|---|---|
| D1 | P & L This Month | OpEx **868,500**, NP **-741,000** (rent charged for December; there is no one-off Rent expense in the seed). |
| D2 | P & L Last Month | OpEx **128,000**, NP **-48,500** (November counts because the first sale is on 25 Nov). |
| D3 | P & L All Time | OpEx **996,500**, NP **-789,500** (November + December = 200,000). Never October, never January. |
| D4 | Now set **Start month = 2026-12** and **Save Configuration** | This Month OpEx 868,500 / NP -741,000; Last Month OpEx **28,000** / NP **51,500**; All Time OpEx **896,500** / NP **-689,500**. |
| D5 | Set **End month = 2026-11**, **Start month = 2026-11**, Save | This Month OpEx **768,500** (no rent in December); Last Month OpEx 128,000; All Time 896,500. |
| D6 | Clear Start and End month, set Rent back to `0`, Save | Reports are back to the baseline: This Month 768,500 / -641,000; Last Month 28,000 / 51,500; All Time 796,500 / -589,500. |

## C. Scenario (a): fixed Bank Loan 756,000, no loan on the Loans page
Set **Bank Loan = 756000**, Save Configuration.

| # | Control / step | Expected result |
|---|---|---|
| A1 | P & L This Month | OpEx **768,500**, NP **-641,000** (the one-off 700,000 Bank Loan of 3 Dec REPLACES the fixed amount for December). |
| A2 | P & L Last Month | OpEx **784,000**, NP **-704,500**. Expenses by Category shows **Bank Loan 756,000** (never 1,512,000). |
| A3 | P & L All Time | OpEx **1,552,500**, NP **-1,345,500**; Bank Loan total 1,456,000. |
| A4 | Open **More > Loans** | The blue box "Loan amounts found outside Loans" lists the fixed Bank Loan 756,000 and the one-off 3 Dec Bank Loan 700,000. |

## D. The Loans page (title "Loans", More > Loans)
| # | Control / step | Expected result |
|---|---|---|
| L1 | Search box "Search name, lender, amount…" | Visible even though there are no loans yet. |
| L2 | Empty list text | "No loans yet. Add one below." Type `zzz` in the search: "No loans match your search." (no crash). Clear it with the (x) button. |
| L3 | Form "Add a loan": fields Name (placeholder "Name (e.g. Equity Bank loan)"), Lender (optional), Amount per month, **Start month**, **End month**, Note (optional); button **Add loan** | All present. |
| L4 | Click **Add loan** with the name empty | Error "Give the loan a name." |
| L5 | Name `TEST Btn Loan 756k`, amount empty, click **Add loan** | Error "Enter the amount paid each month." |
| L6 | Amount `756000`, no start month, click **Add loan** | Error "Choose the month the loan starts." |
| L7 | Start `2026-10`, End `2026-09` | The boxes do not allow it, or the error "The end month is before the start month." appears. |
| L8 | Type the amount key by key as `756000.5` | Shows 756,000. |

## E. Scenario (b): one loan, fixed Bank Loan off
First set **Fixed Monthly Expenses > Bank Loan = 0** and Save. Then in Loans: Name `TEST Btn Loan 756k`, Lender `TEST Btn Bank`, Amount `756000`, Start `2026-10`, End `2027-03`, click **Add loan**.

| # | Control / step | Expected result |
|---|---|---|
| B1 | The loan row | "TEST Btn Loan 756k · TEST Btn Bank" and "756,000 / month · Oct 2026 → Mar 2027". Buttons **Edit** and **Remove** (do not click Remove). |
| B2 | P & L This Month | OpEx **824,500**, NP **-697,000** (the 700,000 Bank Loan one-off is NOT added on top: 68,500 + 756,000). Category line "Loan: TEST Btn Loan 756k" 756,000; no separate Bank Loan line. |
| B3 | P & L Last Month | OpEx **784,000**, NP **-704,500**. |
| B4 | P & L All Time | OpEx **2,364,500**, NP **-2,157,500** (loan charged for Oct, Nov, Dec = 2,268,000; Jan to Mar 2027 are future, not charged). |
| B5 | Use the search box: `TEST Btn` | The loan stays listed; `zzz`: "No loans match your search."; clear it. |

## F. Scenario (b2): the same loan AND the fixed Bank Loan on (double-count test)
Set **Fixed Bank Loan = 756000** again, Save Configuration.

| # | Control / step | Expected result |
|---|---|---|
| G1 | P & L This Month / Last Month / All Time | **Identical to scenario (b)**: OpEx 824,500 / 784,000 / 2,364,500 and NP -697,000 / -704,500 / -2,157,500. Any higher number means the loan is counted twice: FAIL. |
| G2 | Fixed Monthly Expenses page | The blue "Loans belong in Loans" box is shown. |

## G. Scenario (c): two loans (use Edit, not Remove)
Set Fixed **Bank Loan = 0**, Save. In Loans click **Edit** on the existing loan, change Name to `TEST Btn Loan A`, Amount `100000`, Start `2026-10`, End `2026-11`, click **Save changes**. Then add a second loan: `TEST Btn Loan B`, Amount `250000`, Start `2026-11`, End `2027-02`, **Add loan**.

| # | Control / step | Expected result |
|---|---|---|
| E1 | The loan list | Two rows: "100,000 / month · Oct 2026 → Nov 2026 (finished)" and "250,000 / month · Nov 2026 → Feb 2027". |
| E2 | P & L This Month | OpEx **318,500**, NP **-191,000** (68,500 + Loan B 250,000). |
| E3 | P & L Last Month | OpEx **378,000**, NP **-298,500** (28,000 + 100,000 + 250,000). Category lines "Loan: TEST Btn Loan A" 100,000 and "Loan: TEST Btn Loan B" 250,000. |
| E4 | P & L All Time | OpEx **796,500**, NP **-589,500** (Loan A 200,000 + Loan B 500,000 + 96,500). |

## H. Clean up
| # | Control / step | Expected result |
|---|---|---|
| Z1 | Fixed Monthly Expenses: every amount `0`, Start and End month empty, Save Configuration | Saved. |
| Z2 | The two loans stay in the list | The user removes them BY HAND (pop-up) or runs RESET_TEST_DB.sql. Mark Z2 BY HAND. |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
