# 02. New Sale: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **New Sale**. Use the real labels below. Report what you actually see, never what you expect.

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

This file CREATES 3 sales and 1 customer. After it, the P&L baseline is no longer the seed baseline (run RESET_TEST_DB.sql before the next file).

## Preparation
Open **Customers > + Add**, enter Name `TEST Btn Customer`, Credit limit `20000`, press **Save**. It must appear in the list with no "Owes". (Needed for the credit sale below, so no seed customer is changed.)

## A. Customer, salesman, delivery
Open **New Sale** (`#/sales/new`, or the round New Sale button).

| # | Control / step | Expected result |
|---|---|---|
| S1 | Customer line | Reads "Walk-in customer — tap to assign →". |
| S2 | Click it | A picker "Select Customer" opens with the search box "Search name or phone…" focused. |
| S3 | Type `customer two` | Only "TEST Customer Two" is listed (no "Owes" text). Clear the box: both seed customers and "TEST Btn Customer" are listed. |
| S4 | Type `+250 700 000 001` (phone) | Finds "TEST Customer One". |
| S5 | Click outside the picker, or its close button | Picker closes, customer still Walk-in. |
| S6 | Open the picker again, choose **TEST Btn Customer** | Customer line shows the name (and phone if any) and a **Remove** link. |
| S7 | Click **Remove** | Back to "Walk-in customer — tap to assign →". |
| S8 | Field **Salesman Name** (placeholder "e.g. John") | Accepts text. Type `TEST Btn`. |
| S9 | Field **Delivery Address** (placeholder "Leave blank if customer collects") | Accepts text; leave empty for now. |

## B. Price type and VAT
| # | Control / step | Expected result |
|---|---|---|
| S10 | **Selling Price Type**: buttons **Retail Price** and **Wholesale Price** | Retail is selected by default. |
| S11 | **VAT**: buttons **Include VAT** and **No VAT** | "Include VAT" selected by default; text says 18% added. |

## C. Adding products (picker and part numbers)
| # | Control / step | Expected result |
|---|---|---|
| S12 | **Items** with "No items yet." then **+ Add Product** | Picker "Select Product" opens; search box placeholder "Search name, part number or description…". |
| S13 | Type `brake` | **Two** rows named "Brake pads": one with part number `TEST-BP-1001` (retail 15,000), one with `TEST-BP-2002` (retail 14,000), each with its description ("front axle, ceramic (brand A)" / "semi-metallic (brand B)") and stock. |
| S14 | Clear, type `TEST-BP-2002` | Only the second Brake pads row. |
| S15 | Clear, type `bp-1001` (lower case) | Finds the first Brake pads row. |
| S16 | Clear, type `semi-metallic` (description) | Finds the second Brake pads row. |
| S17 | Clear, type `wiper` | "TEST Wiper blades" shows the italic text **No part number**. |
| S18 | Type `zzzzzz` | Message "No products found. Add some from the Inventory page." |
| S19 | Clear, click **TEST Wiper blades** | The picker closes; one line appears with name, "No part number", "Retail: 6,000 · Wholesale: 5,000", and "19 in store". |
| S20 | **+ Add Product** again, click **TEST Wiper blades** again | Quantity of the SAME line goes to 2 (no second line). |

## D. Quantity and price on a line (use the Wiper blades line)
| # | Control / step | Expected result |
|---|---|---|
| S21 | Quantity buttons **+** and **-** | + raises, - lowers; - stops at 1. Set it back to 2. |
| S22 | Type 0 in the quantity box | Becomes 1 (never 0). Set it back to 2. |
| S23 | Line total | 2 x 6,000 = **12,000**. |
| S24 | Edit the unit price to `5000` | The price box turns blue, line total **10,000**, and a link **Reset to retail price (6,000)** appears. |
| S25 | Click the **Reset to retail price (6,000)** link | Price back to 6,000, amber style gone, total 12,000. |
| S26 | Type a letter (for example `a`) into the price box while a number is shown | The letter is ignored; the value does not change. |
| S27 | Totals area with **Include VAT** | Subtotal **12,000**, VAT (18%) **2,160**, **Total 14,160**. |
| S28 | Click **No VAT** | VAT line disappears; Total **12,000**. Click **Include VAT** again: 14,160. |

## E. Retail / wholesale switch
| # | Control / step | Expected result |
|---|---|---|
| S29 | Add **TEST Oil filter** (search `oil`). Click **Wholesale Price** | The Oil filter line price becomes 3,500; Wiper blades becomes 5,000 (neither was hand-edited). |
| S30 | Edit the Oil filter price by hand to `3600`, then click **Retail Price** | Wiper blades back to 6,000; the hand-edited Oil filter stays 3,600. |
| S31 | Remove the Oil filter line with its **x** | Only the Wiper line remains; totals back to 12,000 / 2,160 / 14,160. |

## F. Stock checks (do NOT save these)
| # | Control / step | Expected result |
|---|---|---|
| S32 | Add **TEST Car battery 60Ah** (store stock 2). Set quantity 3 | The line turns red: "Only 2 in store — transfer from warehouse first". A red notice says some items exceed store stock. **Confirm Sale** is disabled. |
| S33 | Set quantity 2 | Red state gone; Confirm Sale enabled again. |
| S34 | Remove the battery line with its **x** | Only the Wiper line remains. |

## G. Payment method, credit limit, saving
| # | Control / step | Expected result |
|---|---|---|
| S35 | **Payment Method** buttons | **Cash** (default), **Mobile Money**, **On Credit**. |
| S36 | Click **On Credit** with Walk-in | The customer picker opens by itself, or the text "⚠ Select a customer above for a credit sale." shows. Close the picker without choosing, click **Confirm Sale**: error "Select a customer for a credit sale." |
| S37 | Click **Confirm Sale** with an EMPTY cart (remove all lines first, then re-add Wiper blades x2 afterwards) | Button disabled, or the error "Add at least one product." |
| S38 | **SAVE SALE A:** Walk-in, Salesman `TEST Btn`, Retail, Include VAT, **Cash**, Wiper blades x2 (total 14,160). Click **Confirm Sale** | Shows "Saving…", then goes to Home. Home "Today's Sales" now **12,000**. |
| S39 | **SAVE SALE B:** new sale, Salesman `TEST Btn`, **Wholesale Price**, **No VAT**, **Mobile Money**, 1 x TEST Oil filter (3,500) | Total 3,500, no VAT line; saved; Home "Today's Sales" now **15,500**. |
| S40 | **SAVE SALE C (credit):** new sale, Salesman `TEST Btn`, **On Credit**, pick **TEST Btn Customer**, Include VAT, add 2 x TEST Spark plug set (12,000 each) | Total 28,320. A **red credit-limit warning** appears (limit 20,000, current balance 0). It only warns. |
| S41 | In sale C reduce the quantity to 1 | Total 14,160; the red warning disappears. Click **Confirm Sale**: saved, goes to Home. Home "Today's Sales" now **27,500**. |
| S42 | Customers > list | **TEST Btn Customer** shows "Owes 14,160". Home > Receivables = 14,160. |
| S43 | Inventory (stock): Wiper blades, Oil filter, Spark plug set | Store stock now Wiper **17**, Oil filter **28**, Spark plug set **10**. |
| S44 | Leave New Sale with items in the cart (type nothing else) by clicking the back arrow | The cart is lost (no draft is kept); no half-saved sale appears in Sales. |
| S45 | Quantity above 1 typed as `2.5` | Becomes a whole number (2). |

Do not test "double click on Confirm Sale" with Chrome (BY HAND): a double click must create only ONE sale.

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
