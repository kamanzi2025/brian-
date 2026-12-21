# 03. Sales history and sale detail: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Sales history and sale detail**. Use the real labels below. Report what you actually see, never what you expect.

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

This file CREATES 1 sale ("TEST Btn") and voids it. Do not void anything else.

## A. Sales list (`More > Sales History`, or the sidebar "Sales", or `#/sales`)
Page title "Sales". All expectations assume today is 18 Dec 2026; if it is another day between 16 and 31 Dec, "This week" changes (work it out from the seed dates) but "This month" and "Last 30d" stay as written.

| # | Control / step | Expected result |
|---|---|---|
| L1 | Opens with the last 30 days; blue summary line | **14 sales**, total **682,240** (all totals include VAT). Newest first: sale of 16 Dec on top. |
| L2 | Date preset pill **Today** | 0 sales, message "No sales match your filters." |
| L3 | Pill **This week** (starts Monday) | Only sales from Monday 14 Dec on: **3 sales**, 145,300 (14, 15 and 16 Dec). |
| L4 | Pill **This month** | **9 sales**, total **427,640** (all December). |
| L5 | Pill **Last 30d** | **14 sales**, 682,240. The selected pill is highlighted. |
| L6 | Manual **From** / **To** date boxes: From `2026-11-01`, To `2026-11-30` | **5 sales**, total **254,600**. The "To" box cannot be set earlier than "From". |
| L7 | Method pills **All, Cash, Mobile Money, Credit** (use This month first) | Cash: 7 sales; Mobile Money: 2 sales (Dec 4 and Dec 11); Credit: 0 sales. All: 9. |
| L8 | Search box "Search invoice no., customer, date, amount, item…" | Type `customer one`: only sales of TEST Customer One. |
| L9 | Search `29000` (and `29,000`) | Finds the 16 Dec sale (total 29,000) both ways. |
| L10 | Search `TEST-BAT-60` (a part number of a sold item) or `battery` | Finds the sales that contain the battery (28 Nov and 7 Dec and 15 Dec: 3 sales). |
| L11 | Search `2026-12-16` | The 16 Dec sale. |
| L12 | Clear button (x) inside the search box | Clears the text; the full list returns. |
| L13 | Row content | Each row: customer name or "Walk-in", date, payment method, total, and "incl. VAT 7,560" style text when VAT > 0 (for example 25 Nov sale: customer TEST Customer One, Cash, 49,560, incl. VAT 7,560). |
| L14 | Date edge cases: find the sale dated **2026-11-30** (total 50,740) and the sale dated **2026-12-16** (total 29,000) | They are listed with exactly those dates (23:50 and 00:30 Kigali sales are dated correctly). |

## B. Sale detail and "View invoice"
Click the 25 Nov sale (TEST Customer One, 49,560). Page title "Sale Detail".

| # | Control / step | Expected result |
|---|---|---|
| D1 | Header block | Customer **TEST Customer One**, Date **2026-11-25**, Payment **Cash**, Status completed. No "VOIDED" banner. |
| D2 | Section **Items Sold** | Line 1: **Brake pads**, part number **TEST-BP-1001**, its description and "Fits: Toyota · Corolla · 2010–2020", **2 × 15,000**, line total **30,000**. Line 2: **TEST Oil filter**, **TEST-OF-300**, **3 × 4,000**, **12,000**. |
| D3 | Totals | Subtotal **42,000**, VAT (18%) **7,560**, Total **49,560**. |
| D4 | Open the 26 Nov sale (Walk-in, 26,000) | Line "TEST Wiper blades" shows the italic **No part number**; no VAT line (Subtotal = Total = 26,000). |
| D5 | Click **View invoice** on the 25 Nov sale | The invoice overlay opens (header "Invoice" with a close button, then the invoice body). |
| D6 | Invoice content | "AutoParts Store Manager"; **Invoice #D1000000** (all seed sales share this number because their ids start the same; only note it); date 2026-11-25; Customer **TEST Customer One**; Salesman **TEST Salesman**. |
| D7 | Invoice item table (columns Description, Qty, Price, Total) | Both items with part numbers; amounts 15,000 / 30,000 and 4,000 / 12,000 (whole numbers). Subtotal 42,000, VAT (18%) 7,560, Total 49,560, payment method Cash. |
| D8 | Invoice buttons | Exactly ONE action button: **Print / Save as PDF**. There is NO WhatsApp and NO Email button. **Do not click it.** Mark BY HAND: the print dialog, the page count (one A4 page), the suggested file name "Invoice D1000000", and the printed layout. |
| D9 | Close the invoice with its close (x) button | Back on Sale Detail. |
| D10 | Small window check: resize to about 380 x 525 (or press the browser zoom up) and open **View invoice** again | The header with the close button stays visible at the top; the invoice scrolls inside the card; the single button is reachable at the bottom. If you cannot resize: BY HAND. |

## C. Create one sale, then void it
| # | Control / step | Expected result |
|---|---|---|
| V1 | New Sale: Walk-in, Salesman `TEST Btn`, Retail, **No VAT**, **Cash**, 1 x **TEST Wiper blades** (6,000). **Confirm Sale** | Saved, Home shows "Today's Sales" **6,000**. Inventory: Wiper blades store stock **18**. |
| V2 | Sales > This month > the new sale is on top | Today's date, Walk-in, Cash, **6,000**. Open it. |
| V3 | Button **Void Sale** (bottom) | Opens a modal "Void this sale?" with the text "Stock will be returned and the record will be marked as void." and a **Reason** box (placeholder "e.g. Customer returned, duplicate entry…"). |
| V4 | Click **Cancel** | Modal closes, nothing changed (sale still not voided). Open **Void Sale** again. |
| V5 | Type `ab` (2 characters) | Message "Reason must be at least 3 characters." and the **Yes, Void Sale** button is disabled. |
| V6 | Type `TEST Btn void`, click **Yes, Void Sale** | Shows "Voiding…", then returns to the Sales list. The voided sale is **not** in the list. |
| V7 | Home | "Today's Sales" is **0** again. |
| V8 | Inventory: TEST Wiper blades | Store stock back to **19**. |
| V9 | Reports > P & L > This Month | Revenue still **383,000** (voided sale excluded). |
| V10 | Go back (browser Back twice) to the voided sale's detail page | Banner **VOIDED**, with the reason and date; there is no **Void Sale** button any more. |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
