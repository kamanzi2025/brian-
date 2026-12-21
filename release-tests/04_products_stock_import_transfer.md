# 04. Products, Stock, import and stock transfer: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Products, Stock, import and stock transfer**. Use the real labels below. Report what you actually see, never what you expect.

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

This file CREATES products named "TEST Btn ..." and changes ONLY those. Do not edit, remove or transfer seed products.

## A. Inventory list (title "Inventory", `#/products`)
| # | Control / step | Expected result |
|---|---|---|
| P1 | Header buttons | **Import**, **Transfer**, **+ Add** (all readable). |
| P2 | Filter pills | **All (6)** and **Low / Out (0)**. |
| P3 | View toggle **Cards** / **Table** | Cards is the default. Switch to Table and back; the search text and filter stay. |
| P4 | Cards view, first card (they are sorted by name: "Brake pads" x2, "TEST Car battery 60Ah", "TEST Oil filter", "TEST Spark plug set", "TEST Wiper blades") | Each card: name, part number box (e.g. `TEST-BP-1001`), description, "Fits: Toyota · Corolla · 2010–2020" for the first Brake pads, a green stock badge "N in stock", and Cost / Wholesale / Retail, Store and Warehouse units, Cost value, Wholesale value. |
| P5 | First Brake pads (TEST-BP-1001) | Cost 9,000, Wholesale 12,000, Retail 15,000, Store 11, Warehouse 10. Second (TEST-BP-2002): 8,500 / 12,000 / 14,000, Store 5, Warehouse 5. |
| P6 | "TEST Wiper blades" | Shows italic **No part number**; Store 19, Warehouse 0. |
| P7 | Table view column headers | **Date, Item Details, Part No., Cost, Sell Price, Total Value**; footer totals; a note that Total Value uses the wholesale price. |
| P8 | Table footer totals (all 6 products shown) | Cost value **820,500**, Wholesale (Total Value) **1,120,500**, Retail value **1,309,000**. |
| P9 | Search box "Search name, SKU, part number, category…" | Type `brake`: 2 products. Type `TEST-BP-2002`: 1. Type `ceramic` (description): 1. Type `zzzz`: "No products match your search." |
| P10 | The clear button (x) inside the search box | Appears when text is typed; clicking it clears the text and shows all 6 again. |
| P11 | Pill **Low / Out (0)** | Empty list with a friendly message (no product is low in the seed). Back to **All**. |
| P12 | Click a card | Opens the product's edit form ("Edit Product"). Go back. |

## B. Add a product
Click **+ Add** (title "Add Product"; there is no Active switch on a new product).

| # | Control / step | Expected result |
|---|---|---|
| A1 | Click **Add Product** (the save button) with everything empty | Error "Product name is required." |
| A2 | Type name `TEST Btn Pad`, leave **Part number** empty, click **Add Product** | Error "Part number is required." (the label has a red star). |
| A3 | Type spaces only in Part number | Still "Part number is required." |
| A4 | Fill: Part number `TEST-BTN-1`, Description `TEST Btn description`, Category `TEST`, Cost Price `1000`, Retail Price `2000`, Wholesale `1500`, Warehouse Qty `4`, Store Qty `6`, Reorder Level `5` | Number boxes show thousands commas and accept digits only (type a letter: it is ignored). |
| A5 | Type `13500.5` into Cost Price (key by key, as a person does) | The box shows **13,500**; it must NEVER become 135,005. Then set Cost Price back to `1000`. |
| A6 | Fields to look at (do not need values): OEM Number, Barcode, Supplier (dropdown "— None —"), Warranty (months), Vehicle Compatibility: Makes, Models, Year From, Year To | All present and editable. |
| A7 | Click **Add Product** | Saved; returns to the list. "All (7)". The new card shows `TEST-BTN-1`, "TEST Btn description", badge "10 in stock", Store 6, Warehouse 4. |
| A8 | Add a second product: name `TEST Btn Same Name`, part number `TEST-BTN-2`, Retail `3000`, Store `3`. Then add a third with the SAME name `TEST Btn Same Name` and part number `TEST-BTN-3`, Retail `3500`, Store `3` | Both are accepted; they appear as two separate cards told apart by part number. |

## C. Edit, Remove product, Show inactive, re-activate
Open **TEST Btn Pad** (title "Edit Product").

| # | Control / step | Expected result |
|---|---|---|
| E1 | Section **Active** (text "Inactive products are hidden from the sales screen") | The switch is ON. |
| E2 | Clear the Part number and click **Save Changes** | Error "Part number is required." (a product that has a part number must keep one). Re-type `TEST-BTN-1`. |
| E3 | Change Retail Price to `2500` and **Save Changes** | List shows retail 2,500 for the product. |
| E4 | Open the product again. Click **Remove product** (bottom link). **BY HAND** (it opens a browser confirm pop-up; do not click it yourself, ask the user to do E4, E5 and E12 and report) | A confirmation says: "This hides the product from the sales screens. Past sales and invoices keep it." Click Cancel (or the dialog's cancel): nothing changes. |
| E5 | Remove the product WITHOUT a pop-up: switch **Active** OFF and click **Save Changes** (the user tests the real **Remove product** link by hand as E4; both leave the product inactive) | Back in the list; "TEST Btn Pad" is gone from the list. A pill **Show inactive (1)** appears. "All" now counts 6 + 2 = **8** (the two TEST Btn Same Name plus the 6 seed; Pad is hidden). |
| E6 | Open New Sale > + Add Product, search `TEST Btn` | "TEST Btn Pad" is NOT offered; the two "TEST Btn Same Name" are. Close without adding anything. Repeat the search in **New Purchase > + Add Item**, **New Quotation > + Add Product** and **Stock Transfer > + Select Product** (needs warehouse stock): Pad is not offered. |
| E7 | Global search (the Search page, type `TEST-BTN-1`) | The Products group does NOT list TEST Btn Pad. |
| E8 | Inventory > click **Show inactive (1)** | The pill changes to "Hide inactive (1)"; "TEST Btn Pad" is listed with an **Inactive** badge. |
| E9 | Open it: the **Active** switch | It is OFF (it must show the real state, also after a reload and a sync). |
| E10 | Switch **Active** ON and **Save Changes** | The product is back in the normal list and in the New Sale picker. The **Show inactive** pill disappears. |
| E11 | Reload the page (F5) and open Inventory | The product is still active (the removal and re-activation both survived a sync). |
| E12 | Deactivate **TEST Btn Same Name** (part number TEST-BTN-3 only) with the **Active** switch and **Save Changes** as in E5, wait about 10 seconds, reload | Still inactive after the reload (it does not come back after a sync). Then re-activate it the same way as E10. |

## D. Import part numbers (CSV)
Click **Import** on Inventory (title "Import part numbers").

| # | Control / step | Expected result |
|---|---|---|
| I1 | The pop-up text | Explains that part numbers and descriptions of EXISTING products are updated from a CSV; prices and stock never change; empty cells leave the value. |
| I2 | Button "Download template (all N products)" | Shows the real product count (all products including inactive). The download itself and the file contents: BY HAND (file `product-part-numbers-template.csv`, columns id, product name, part number, description, retail price (info only)). |
| I3 | Button **Choose CSV file…** | Opens a file chooser: BY HAND (Chrome cannot choose files). Hand-test list for the user: unknown name = "Not matched"; same name twice without id = "Needs manual review"; part number already used = "Needs manual review"; an `.xlsx` file shows "Excel files must be saved as CSV first…"; "Update N products" updates and shows "N products updated." |
| I4 | Close button **Close** | Closes the pop-up; nothing changed. |

## E. Stock Transfer (title "Stock Transfer", from Inventory > **Transfer**)
Use only YOUR product **TEST Btn Pad** (warehouse 4, store 6). It is active again after E10.

| # | Control / step | Expected result |
|---|---|---|
| T1 | Header text | "Move stock from Warehouse → Store. Only warehouse stock can be transferred." |
| T2 | **+ Select Product** | Picker "Select Product" lists ONLY products with warehouse stock and active: the seed ones with warehouse stock (Brake pads x2, Oil filter, Spark plug set, Car battery) and your TEST Btn Pad; **not** "TEST Wiper blades" (warehouse 0) and no removed product. |
| T3 | Search `TEST-BTN-1` and pick **TEST Btn Pad** | Shows boxes Warehouse **4** and Store **6**. |
| T4 | **Quantity to Transfer** | Cannot go below 1 or above 4 (type 9: it is limited to 4). Set 3. Optional **Note** `TEST Btn`. |
| T5 | Button label | "Transfer 3 units to Store". Click it. |
| T6 | Result | Green text "Transfer complete — stock updated."; the product now shows Warehouse **1**, Store **9**. In Inventory the card agrees (total still 10). |
| T7 | Transfer 2 when warehouse is 1 | Not possible: the button is disabled or the quantity is limited to 1 ("Only 1 units in warehouse."). |
| T8 | There is no store-to-warehouse transfer | Only one direction exists (note only). |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
