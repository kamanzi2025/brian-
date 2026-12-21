# 10. More incl. Appearance, import data and export: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **More incl. Appearance, import data and export**. Use the real labels below. Report what you actually see, never what you expect.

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

This file creates nothing except one downloaded backup file. It temporarily changes the Appearance setting (saved only in this browser) and you must put it back to **Glass** at the end (step M8).

## A. The More page (title "More", bottom tab "More" or sidebar "More")
| # | Control / step | Expected result |
|---|---|---|
| M1 | Section headings in order | **Appearance, Quick Actions, Transactions, Reports, Data, Settings, Backup & Restore**. |
| M2 | **Appearance**: two buttons **Classic** and **Glass**, text "Applies at once. Saved on this device only." | **Glass** is selected (highlighted) by default. |
| M3 | Click **Classic** | The look changes at once (plain classic style, solid blue header and white cards); Classic is now the highlighted button. Open Home and Inventory: they use the classic look too. |
| M4 | Reload the page (F5) | Still Classic (it is remembered in this browser). |
| M5 | Click **Glass** | The glass look returns at once and stays after a reload. |
| M6 | **Quick Actions**: **Add Expense** ("Record rent, salaries, utilities, etc.") and **Record Payment** ("Log a payment from a customer or to a supplier") | Add Expense opens "Add Expense"; Record Payment opens "Record Payment". Go back after each. |
| M7 | **Transactions**: **Sales History**, **Purchase History**, **Expense History**, **Payment History**, **Quotations**, **Returns** | They open: Sales, Purchases, Expenses, Payments, Quotations, Returns. Each page opens scrolled to the top. |
| M8 | Set Appearance back to **Glass** (end of the file, if you changed it) | Glass selected. |

## B. Reports, Data and Settings
| # | Control / step | Expected result |
|---|---|---|
| M9 | **Financial Reports** | Opens Reports at the top of the page. NOTE the description text under it still says "P&L, Balance Sheet, Cash Flow, Inventory, AR/AP Aging, By Part, By Category"; AR/AP Aging, By Part and By Category do not exist in Reports. Report this as a **wording problem**, not a bug in Reports. |
| M10 | **Customers (2)** ("Add or manage customer accounts and credit") | The count in the label is **2**; opens Customers. |
| M11 | **Suppliers (0)** ("Add or manage suppliers and balances") | The count is **0** on the seed (it matches the real number); opens Suppliers. |
| M12 | **Fixed Monthly Expenses** ("Configure recurring costs: rent, salaries, utilities") | Opens the fixed expenses page at the top. |
| M13 | **Loans** ("Track each loan: monthly amount, start and end month") | Opens Loans at the top. |
| M14 | Things that are NOT on More | No **Stock Transfer** entry (it is reached from Inventory > Transfer; the New Sale screen's red notice says "More → Stock Transfer", which does not exist: report as a wording problem), no Sign out, no Sync button. |

## C. Backup & Restore
| # | Control / step | Expected result |
|---|---|---|
| M15 | **Export Data** ("Download all your data as a JSON backup file") | Click it once: a download of `autoparts-backup-YYYY-MM-DD.json` starts (the date is today's Kigali date). Chrome may only show a download bubble. The FILE CONTENT (all tables present, including `fixed_expense_config` and `loans`) is **BY HAND**. |
| M16 | **Import Data** ("Restore data from a backup file…") | Opens a file chooser: **BY HAND**. Hand test for the user: import the file from M15 and expect "Imported N records successfully."; import a file that is not JSON and expect "Import failed: …" and nothing broken. WARNING for the user: an import overwrites rows that have the same id, without asking. |
| M17 | Text while importing | "Importing…" shows while a file is processed (BY HAND with M16). |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
