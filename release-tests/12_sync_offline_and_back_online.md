# 12. Sync, offline and back online: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Sync, offline and back online**. Use the real labels below. Report what you actually see, never what you expect.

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

This file creates a few small "TEST Btn" records and checks that they reach the TEST Supabase project. The app syncs only when it opens (page load), when the connection comes back, and every 5 minutes; saving a record does NOT sync it at once. So after each save you reload the page to trigger a sync. If you can read network requests, use them; if not, mark the "network" parts BY HAND.

Known and harmless: every sync re-sends ALL sale items, purchase items, quotation items and return items again (they have no "synced" flag). Do not report that as a bug.

## A. First download (after a reset)
| # | Control / step | Expected result |
|---|---|---|
| Y0 | The user has run RESET_TEST_DB.sql and cleared the site data of localhost:5176, then signed in. Wait 20 seconds on Home | Counters **Products 6, Customers 2, Sales 14** (all seed data was downloaded). Reports > P & L > This Month shows Net Profit -641,000. No yellow "not yet synced" banner. |

## B. Local save, then upload
| # | Control / step | Expected result |
|---|---|---|
| Y1 | Add Expense: Category **Other**, Amount `100`, Description `TEST Btn sync 1`, Save. Open Home | A yellow banner reads "1 change not yet synced — will upload when online." The app uploads within a few seconds of a save, so the banner may already be gone (also PASS; say so), and a network request recorder may miss the request. The proof of the upload is the sync cursor or the data on the server, not the banner or the recorder. |
| Y2 | Reload the page (F5), wait 10 seconds, open Home | The banner is gone. Network (if readable): a request to `jkjyjterbjvmpbrxdryl.supabase.co/rest/v1/expenses` (POST with `on_conflict=id`) went out, and its status is 200 or 201. No red "Sync error" text anywhere. |
| Y3 | More > Loans: add a loan Name `TEST Btn Loan Sync`, Amount `1000`, Start month `2026-12`, no end month. Open Home | Banner "1 change not yet synced" (loans are counted). |
| Y4 | Reload, wait 10 seconds, open Home | Banner gone; Network: a request to `/rest/v1/loans`. |
| Y5 | More > Fixed Monthly Expenses: set **Other (Fixed)** to `1`, Save Configuration. Open Home | Banner "1 change not yet synced" (fixed expenses are counted too). |
| Y6 | Reload, wait 10 seconds | Banner gone; Network: a request to `/rest/v1/fixed_expense_config`. Then set Other (Fixed) back to `0`, Save, reload once more. |
| Y7 | Inventory > + Add: name `TEST Btn Sync Part`, Part number `TEST-BTN-7`, Retail `1000`, Store Qty `2`. Reload; wait 10 s | Network: `/rest/v1/products` upsert, status 200/201. |
| Y8 | Open `TEST Btn Sync Part`, switch **Active** OFF, **Save Changes**. Reload, wait 10 s | Network: a `/rest/v1/products` request again (the removal is uploaded). |
| Y9 | Reload twice more and wait 10 seconds each time | The product stays **inactive** (open it: the Active switch is OFF; it is hidden from the product list unless **Show inactive** is on; it is not offered in New Sale). It must NEVER come back as active by itself. |
| Y10 | Reload after saving anything | The saved records are still there (the data is kept in this browser). |

## C. Tests BY HAND (need a second device, a second browser profile, or the DevTools network switch)
Use a second browser profile (its own local database) signed in to the SAME TEST account on `localhost:5176` as "device B"; this browser is "device A".

| # | Step | Expected result |
|---|---|---|
| Z1 | BY HAND. On A add a loan `TEST Btn Loan Z`, reload A; reload B (wait 10 s) | B shows the loan in Loans and the same Reports numbers as A. |
| Z2 | BY HAND. On A remove that loan (Remove pop-up), reload A, then reload B | B drops the loan; B's Reports numbers return to the previous values. |
| Z3 | BY HAND. On A save fixed expenses, reload A, reload B | B's Fixed Monthly Expenses page shows the same amounts. Reports agree on both. |
| Z4 | BY HAND. On A deactivate `TEST Btn Sync Part` (Active OFF), reload A, reload B | B hides it from New Sale; B's Show inactive lists it as Inactive. Re-activate on A: B offers it again. |
| Z5 | BY HAND. On B make a sale of a TEST Btn product, reload B, reload A | A's stock and Today's Sales show the sale. |
| Z6 | BY HAND. DevTools > Network > **Offline** on A. Reload (the app must still open), make an expense `TEST Btn offline` | The expense saves; Home shows "1 change not yet synced". |
| Z7 | BY HAND. Switch Network back to **No throttling** (online) | Within a few seconds the banner disappears and the expense reaches B after B reloads. |
| Z8 | BY HAND. A brand-new empty browser profile signs in and opens Reports first | Shows "Downloading your data… reports appear when the first sync finishes." and then the correct numbers (never zeros that stay). |
| Z9 | BY HAND. Deploy test: the user starts a second app version; an open tab reloads itself within about 30 seconds | A half-typed sale in an open tab is lost on that reload (known); saved data is not. |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
