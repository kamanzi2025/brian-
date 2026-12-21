# 06. Customers and suppliers: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Customers and suppliers**. Use the real labels below. Report what you actually see, never what you expect.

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

This file CREATES a customer, a supplier, a product, one credit sale, one purchase and several payments, all named "TEST Btn". Never record a payment for a seed customer.

## A. Customers (title "Customers")
| # | Control / step | Expected result |
|---|---|---|
| C1 | List and search | Shows TEST Customer One and TEST Customer Two, no "Owes" or "Credit" text (balances are 0). Search box "Search name, phone, amount…". Type `two`: only Customer Two; type `+250 700 000 001`: only Customer One; type `zzzz`: "No customers match your search."; the clear (x) button empties the search. |
| C2 | Button **+ Add** | Opens a form "New Customer" with Name * (placeholder), Phone, Credit limit, buttons **Save** and **Cancel**. |
| C3 | Click **Save** with the name empty | Nothing is saved (the form stays open). |
| C4 | Click **Cancel** | Form closes; nothing saved. |
| C5 | **+ Add**: Name `TEST Btn Debtor`, Phone `0788000111`, Credit limit `50000` (type it as `50000.9`: the box shows 50,000, never 500,009). **Save** | Appears in the list. |
| C6 | Click **TEST Btn Debtor** | Opens "Edit Customer" with the current values. Change Phone to `0788000222`, **Save**. The list shows the new phone and the balance is unchanged. |
| C7 | There is no Delete button for a customer | Note only. |
| C8 | Create a second customer with the SAME name `TEST Btn Debtor` and no phone | Allowed; both appear and can be told apart by phone. (Remember it is a test record.) |

## B. A credit sale for the debtor
Create the product first: **Inventory > + Add**: name `TEST Btn Part`, Part number `TEST-BTN-6`, Cost `4000`, Retail `10000`, Wholesale `9000`, Store Qty `5`, Warehouse Qty `0`. Then **New Sale**: customer **TEST Btn Debtor** (the one WITH phone 0788000222), Salesman `TEST Btn`, **On Credit**, **No VAT**, 1 x TEST Btn Part, **Confirm Sale**.

| # | Control / step | Expected result |
|---|---|---|
| B1 | Customers list | TEST Btn Debtor shows **Owes 10,000**. |
| B2 | Home > Receivables | **10,000**. |

## C. Record Payment from the customer (title "Record Payment", `More > Record Payment`)
| # | Control / step | Expected result |
|---|---|---|
| Y1 | The direction buttons | **↓ Received from Customer** (default) and **↑ Paid to Supplier**. |
| Y2 | Click **Record Payment** (save) with nothing filled | Error "Select a customer." |
| Y3 | Pick **TEST Btn Debtor** (picker "Select Customer", search "Search name or phone…") and click save with the amount empty | Shows "Balance owed: 10,000" after choosing; error "Enter a valid amount." |
| Y4 | Method buttons | **Cash, Mobile Money, AliPay, Bank Transfer**. Date defaults to today and can be changed. **Note (optional)** box (placeholder "Reference number, description…"). |
| Y5 | Amount `4000`, Method **Cash**, Note `TEST Btn pay 1`, save | Saved (goes to More). Customers: Debtor **Owes 6,000**. |
| Y6 | Record Payment again, pick the same debtor, click the link **Use full balance (6,000)** | The amount box fills with 6,000. Method **Mobile Money**, Note `TEST Btn pay 2`. Save. Customers: no "Owes" text any more (balance 0). |
| Y7 | Record Payment, pick the debtor again, amount `1500`, Note `TEST Btn credit` | An amber note says the customer only owes 0 and the extra 1,500 will be kept as credit. Save. Customers: Debtor shows green **Credit 1,500**. |
| Y8 | Home > Receivables | **0** (credit is not counted as receivables). |

## D. Payment history (title "Payments", `More > Payment History`)
| # | Control / step | Expected result |
|---|---|---|
| H1 | Summary cards and pills | Cards **Received** and **Paid Out**; pills **All, Received, Paid out**; date presets; search "Search note, method, date, amount…". |
| H2 | After the 3 payments above (last 30 days) | Received **11,500** (4,000 + 6,000 + 1,500), Paid Out 0 (before section F). Rows show a green "+4,000", "+6,000", "+1,500" with method and note. |
| H3 | Search `TEST Btn pay` | Two rows. Clear with the (x). |
| H4 | There is no edit or delete on a payment | Note only. |

## E. Suppliers (title "Suppliers")
| # | Control / step | Expected result |
|---|---|---|
| E1 | The list | Empty: "No suppliers yet. Tap + Add." Search box "Search name, phone, amount…". |
| E2 | **+ Add** | Form "New Supplier": Supplier name *, Phone, Email, Address, Payment terms (e.g. Net 30), Notes (optional); **Save**, **Cancel**. |
| E3 | **Save** with the name empty | Nothing saved. |
| E4 | Name `TEST Btn Supplier`, Phone `0788000333`, Email `test@example.com`, Address `TEST Btn street`, Terms `Net 30`, Notes `TEST Btn`. **Save** | Row shows the name, phone, terms and green **Paid in full**. |
| E5 | Click the row | Opens "Supplier" detail with tabs **Overview**, **Purchase Tabs**, **Payments**. A balance banner shows **Balance Owed 0**. |
| E6 | Tab **Overview** | Shows the phone, email, address, terms and notes you entered, **Total Purchases 0** and **Total Paid 0**. |
| E7 | Tab **Purchase Tabs**: button **+ Open New Purchase Tab** | A tab appears with an "Open" badge and its opened date. |
| E8 | Click **+ Open New Purchase Tab** again | Error text "Supplier already has an open tab." |
| E9 | **Close this tab** | The tab becomes "Closed" with a close date. |
| E10 | Tab **Payments** | "No payments recorded yet." |

## F. Buy on credit, then pay the supplier
**New Purchase**: supplier TEST Btn Supplier, add TEST Btn Part, quantity 1, Unit cost `8000`, **Pay Later**, **Save Purchase**.

| # | Control / step | Expected result |
|---|---|---|
| F1 | Suppliers list | TEST Btn Supplier **Owe 8,000**; detail banner "Balance Owed 8,000". |
| F2 | **Record Payment**, direction **↑ Paid to Supplier** | Extra fields appear: **Supplier Payment Details**, **Recipient Name** (placeholder "Name of person / company paid"), **Proof of Payment (screenshot)** with **+ Upload Screenshot**, and a collapsible **RMB Currency Converter**. |
| F3 | Save with no supplier chosen | Error "Select a supplier." |
| F4 | RMB Currency Converter: Amount (¥ RMB) `100`, Rate (1 ¥ =) `190` | **Equivalent local amount 19,000**; it can fill the Amount box (yuan and rate boxes keep decimals). Do not save this. Clear the converter / reload the form. |
| F5 | **+ Upload Screenshot** | BY HAND (file chooser). |
| F6 | Pick TEST Btn Supplier, amount `8000`, Method **Bank Transfer**, Recipient Name `TEST Btn Recipient`, Note `TEST Btn supplier pay` | A green banner "✓ PAID IN FULL" appears (and says the balance will be cleared). Save. |
| F7 | Suppliers list | TEST Btn Supplier shows **Paid in full** again. Tab **Payments** in its detail lists the payment (8,000, method, recipient). |
| F8 | Payments page | Paid Out **8,000**; the row shows a red "-8,000"; Received still 11,500. |
| F9 | Switch the direction buttons back and forth on an empty Record Payment form | The picked customer/supplier and recipient are cleared on every switch. Keeping the typed amount when the direction changes is accepted (not a bug). |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
