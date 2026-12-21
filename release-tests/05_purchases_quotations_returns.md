# 05. Purchases, quotations and returns: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Purchases, quotations and returns**. Use the real labels below. Report what you actually see, never what you expect.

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

This file CREATES a supplier, a product, 2 purchases, 2 quotations (1 converted to a sale) and 1 return. Everything bought, sold or returned is YOUR product "TEST Btn Part", so no seed product changes.

## Preparation
1. **Suppliers > + Add**: Supplier name `TEST Btn Supplier`, Payment terms `Net 30`, **Save**. (The seed has no supplier.)
2. **Inventory > + Add**: name `TEST Btn Part`, Part number `TEST-BTN-5`, Cost Price `1000`, Retail Price `2500`, Wholesale `2000`, Warehouse Qty `0`, Store Qty `5`, Reorder Level `1`. **Add Product**.

## A. New Purchase (title "New Purchase", also the bottom "Purchase" tab)
| # | Control / step | Expected result |
|---|---|---|
| U1 | Click **Save Purchase** with nothing chosen | Error "Select a supplier." |
| U2 | **+ Select Supplier**, picker "Select Supplier" (search box "Search supplier name…") | Lists TEST Btn Supplier. Pick it: its name shows with a **Change** link. |
| U3 | Click **Save Purchase** with no items | Error "Add at least one item." |
| U4 | **+ Add Item**: picker "Select Product", search box "Search name or SKU…". Search `TEST-BTN-5` | Finds TEST Btn Part. Pick it; section "Items Received" shows the line. |
| U5 | Line fields: **Unit cost** (placeholder), **Freight / item**, **Tax / item**, quantity | Set quantity 10, Unit cost `2000`, Freight / item `100`, Tax / item `50`. |
| U6 | Line total | **21,500** (10 x (2,000 + 100 + 50)). A note under the line mentions the freight and tax. |
| U7 | Field **Sea Freight / Shipping (overall)** (help text "Added on top of per-item freight.") | Type `5000`. Summary: Items subtotal **21,500**, Sea freight **5,000**, Total **26,500**. |
| U8 | Type the unit cost key by key as `2000.5` | The box keeps whole francs (shows 2,000); the total does not become 100 times too big. Set it back to `2000` if needed. |
| U9 | Toggle **China Supplier / RMB Pricing** ("Enter prices in Chinese Yuan (¥)") | Shows **Exchange Rate (1 ¥ =)** (default 190) with the text "Rate used for all items", and price boxes "RMB price". Enter RMB price `10` for a test line: local cost **1,900**. Then switch the RMB toggle OFF again (restore the first line to unit cost 2,000). Do not save with RMB on. |
| U10 | **Deposit / Advance Paid** | Leave empty for now. |
| U11 | **Payment Status**: buttons **Paid in Full** and **Pay Later** | Choose **Pay Later** (a yellow note says the full total is added to the supplier balance). |
| U12 | Click **Save Purchase** | Saved; goes to Home. |
| U13 | Inventory: TEST Btn Part | Warehouse **10**, Store **5** (a purchase adds to the WAREHOUSE). Cost price is now **2,150** (unit cost + freight + tax). |
| U14 | Suppliers list | TEST Btn Supplier shows **Owe 26,500**. |
| U15 | Second purchase: same supplier, 5 x TEST Btn Part, Unit cost `1000`, no freight or tax, no sea freight, **Paid in Full** | Total 5,000; saved. Supplier balance is still **26,500** (paid in full adds nothing). Warehouse stock now 15; cost price 1,000. |

## B. Purchases list and detail (title "Purchases")
| # | Control / step | Expected result |
|---|---|---|
| R1 | List opens with the last 30 days | Shows your 2 purchases; each row: supplier, date, total (26,500 and 5,000) and a status. |
| R2 | Status pills (All / Paid / Unpaid / and similar) | **Unpaid** shows the 26,500 purchase only; **Paid** shows the 5,000 one. |
| R3 | Search box "Search supplier, date, amount…" | `26500` or `26,500` finds the first; `TEST Btn` finds both; the clear (x) clears it. |
| R4 | Click the 26,500 purchase (title "Purchase Detail") | Section **Items Received**: TEST Btn Part, 10, cost per unit 2,150, line 21,500; **Total 26,500**; the supplier's balance 26,500. |
| R5 | Button **Record Payment to Supplier** (only on unpaid purchases) | Opens **Record Payment**. Go back without saving (the supplier payment test is in file 06). |

## C. Quotations (title "Quotations")
| # | Control / step | Expected result |
|---|---|---|
| Q1 | List page | Button **+ New Quotation**, search box "Search customer, date, amount…", status pills (All, Draft, Sent, Converted, Expired). Empty at first. |
| Q2 | **+ New Quotation** (title "New Quotation") | Sections Customer ("Optional — tap to assign customer →"), Expiry Date (optional), Items ("No items yet." and **+ Add Product**), Notes (optional), VAT (18%) and Total, button **Save Quotation**. |
| Q3 | **Save Quotation** with no items | Error "Add at least one product." |
| Q4 | **+ Add Product**, search `TEST-BTN-5`, pick it | One line with unit price 2,500 and quantity buttons. Set quantity 2. Subtotal 5,000, VAT (18%) **900**, Total **5,900**. Notes: `TEST Btn quote`. |
| Q5 | **Save Quotation** | Opens the quotation detail, status **Draft**. Items, Subtotal 5,000, VAT 900, Total 5,900, Notes. |
| Q6 | Button **Mark as Sent** | Status becomes **Sent**. |
| Q7 | Button **Convert to Sale** | Shows "Select payment method" with **Cash**, **Mobile Money**, **On Credit**, plus **Cancel** and **Confirm**. Click **Cancel**: nothing changes. |
| Q8 | Convert to Sale again, choose **Cash**, click **Confirm** | Opens the new sale ("Sale Detail"): TEST Btn Part 2 x 2,500, VAT 900, Total 5,900. |
| Q9 | Back on the quotation | Status **Converted** and a link **View Converted Sale →** that opens that sale. |
| Q10 | Inventory | TEST Btn Part store stock now **3**. |
| Q11 | Second quotation: 9 x TEST Btn Part, Save, then **Convert to Sale**, **Cash**, **Confirm** | Error text "Not enough store stock for …" naming the product (store has only 3). Nothing is converted; leave this quotation as Draft. |
| Q12 | Quotation list | Pills: **Converted** shows 1, **Draft** shows 1. |

## D. Returns (title "Returns")
First note the invoice number of the converted sale: Sale Detail > **View invoice** > read "Invoice #XXXXXXXX" > close the invoice (do not print).

| # | Control / step | Expected result |
|---|---|---|
| X1 | List page | Button **+ New Return**, search "Search reason, sale no., date, amount…", date presets, count and total. Empty. |
| X2 | **+ New Return** (title "New Return"): field "Original Sale (optional)" with **Find** | Type `ZZZZZZZZ` and click **Find**: error "Sale not found. Check the ID and try again." |
| X3 | Type the 8-character invoice number from above and click **Find** | Section **Items from original sale** lists TEST Btn Part x 2 with a **Return** link. |
| X4 | Click **Return** | The link becomes "Added"; section **Items Being Returned** shows TEST Btn Part quantity 1 (maximum 2). |
| X5 | Click **Save Return** with the Reason empty | Error "Enter a reason (at least 3 characters)." |
| X6 | Reason `TEST Btn return`. Totals | Subtotal 2,500, VAT (18%) 450, **Return Total 2,950**. |
| X7 | **Save Return** | Saved. |
| X8 | Returns list | One row: reason "TEST Btn return", the date, a link "Sale #XXXXXXXX", total **2,950**; summary count 1. |
| X9 | Inventory: TEST Btn Part | Store stock back to **4** (+1). |
| X10 | **+ Add Item Manually** on a new return | Picker "Select Product" (search "Search name or SKU…") lists active products; pick one, then abandon the return with the back arrow (do not save). |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
