# 11. Search, global and in-list: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Search, global and in-list**. Use the real labels below. Report what you actually see, never what you expect.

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

This file creates nothing. It tests the global Search page and the search box on every list page, on the clean seed.

## A. Global Search page (title "Search")
Open it by clicking the search bar on Home ("Search invoices, parts, customers…"), or the header search icon (label "Search") on any page, or `#/search`. The box (placeholder "Invoice no., part number, customer, amount…") is focused when the page opens.

| # | Type | Expected result |
|---|---|---|
| G1 | (nothing) | "Type at least 2 characters to search invoices, products, customers, suppliers, expenses and pages." |
| G2 | `b` (1 character) | The same message (no results yet). |
| G3 | `zzzzzz` | "No results for “zzzzzz”." |
| G4 | `brake` | Group **Products (2)**: two "Brake pads" with part numbers TEST-BP-1001 (15,000) and TEST-BP-2002 (14,000). Group **Invoices / Sales (8)** (the 8 sales that contain a brake pad): the first 5 are shown and a link **Show all 8**; click it and all 8 appear. |
| G5 | `TEST-BP-2002` | **Products (1)**; **Invoices / Sales (5)** (sales that contain that part). |
| G6 | `bp-1001` (lower case, part of the part number) | Finds the first Brake pads (Products 1). |
| G7 | `semi-metallic` (a word in a description) | Finds the second Brake pads. |
| G8 | `wiper` | Finds "TEST Wiper blades" (a product without a part number). |
| G9 | `D1000000` | **Invoices / Sales (14)** (all seed sales share this invoice number; show 5 and **Show all 14**). Note it only. |
| G10 | `29000` and then `29,000` | Both find the same single sale (the 16 Dec sale, total 29,000). |
| G11 | `700000` | **Expenses (1)**: the one-off Bank Loan expense (right side 700,000). |
| G12 | `customer one` | **Customers (1)**: TEST Customer One; **Invoices / Sales (4)** for that customer. |
| G13 | `+250 700 000 002` | **Customers (1)** TEST Customer Two. |
| G14 | `2026-12-16` | Finds the 16 Dec sale. |
| G15 | `loan` | Group **Pages** lists **Loans** (first) and the group **Expenses (1)** lists the Bank Loan expense. |
| G16 | `import` | **Pages** lists **Stock / Products** (product import is a pop-up on the Inventory page, the **Import** button) and **More** (the "Import Data" backup restore). There is no separate import page. |
| G17 | `csv` and `upload` | **Stock / Products** is listed under Pages (for `upload` also More). |
| G18 | `report` and `profit` | Pages: **Financial Reports**. |
| G19 | `stock` | Pages: **Stock / Products** and **Stock Transfer**. |
| G20 | Click each kind of result once (Pages, a Product, a Sale, a Customer, an Expense) | Page: that page opens. Product: its **Edit Product** page. Sale: **Sale Detail**. Customer: the Customers list. Expense: the Expenses list. Go back after each. |
| G21 | The clear button or deleting the text | Back to the "Type at least 2 characters…" message. |
| G22 | Header search icon on the Search page itself | Not shown there (you are already on it). |

## B. Search box on each list (clean seed)
Each list page has its own box with a clear (x) button that appears when you type and empties the box when clicked.

| # | Page and placeholder | Type | Expected result |
|---|---|---|---|
| L1 | Inventory: "Search name, SKU, part number, category…" | `brake` | 2 products. `ceramic` finds 1; `TEST-BP-2002` finds 1; `zzzz`: "No products match your search." |
| L2 | Sales: "Search invoice no., customer, date, amount, item…" | `customer one`; `29000`; `TEST-BAT-60`; `battery` | 4 sales; 1 sale; 3 sales; 3 sales (default last 30 days). |
| L3 | Customers: "Search name, phone, amount…" | `two`; `zzzz` | 1; "No customers match your search." |
| L4 | Expenses: "Search description, category, date, amount…" | `loan`; `700,000`; `2026-12-03` | 1 each (the Bank Loan expense). |
| L5 | Purchases: "Search supplier, date, amount…" | (the list is empty on the seed) | The box is present and does not crash when you type. |
| L6 | Quotations: "Search customer, date, amount…" | same | Present, no crash. |
| L7 | Returns: "Search reason, sale no., date, amount…" | same | Present, no crash. |
| L8 | Payments: "Search note, method, date, amount…" | same | Present, no crash. |
| L9 | Suppliers: "Search name, phone, amount…" | same | Present, no crash (no suppliers in the seed). |
| L10 | Loans: "Search name, lender, amount…" | `zzz` | The box is ALWAYS shown, even with no loans; the list says "No loans match your search." with no crash. |
| L11 | Product pickers (New Sale / New Purchase / New Quotation / Stock Transfer / New Return) | `bp-1001`, `ceramic`, `TEST-BP-2002` | Each finds the matching product (name, part number, description are searched). Close the picker without choosing. |
| L12 | Pickers for customers and suppliers | a name or a phone number | Finds by both. |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
