# 01. Home and navigation: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Home and navigation**. Use the real labels below. Report what you actually see, never what you expect.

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

## A. Home (Dashboard): every card, link and counter
Open `localhost:5176/#/` (Home).

| # | Control / step | Expected result |
|---|---|---|
| H1 | Hero card "Today's Sales" | Shows the total of today's non-voided sales (subtotals, VAT excluded). The seed has no sale today, so it shows **0**. |
| H2 | "vs yesterday" line / % badge | Yesterday (17 Dec) has no sale, so there is no % badge (never "Infinity%" or "NaN%"). |
| H3 | Card "Gross Margin" | **34.1%** (last 30 days: revenue 607,000, cost 400,000, so 207,000 / 607,000). It must not be "..." once loaded. |
| H4 | Card "Receivables" | **0** (no customer owes anything). Click it: opens **Reports**. Go back. |
| H5 | Card "Store Stock" | **77** (11 + 5 + 29 + 11 + 19 + 2). Click it: opens **Inventory**. Go back. |
| H6 | Card "Warehouse" | **43** (10 + 5 + 20 + 6 + 0 + 2). Click it: opens **Inventory**. Go back. |
| H7 | Search box "Search invoices, parts, customers…" | Click it: opens the **Search** page (title "Search"). Go back. |
| H8 | Section "Quick Actions", button **New Sale** | Opens the New Sale screen. Go back (browser Back or the back arrow). |
| H9 | Quick Actions, button **New Quotation** | Opens New Quotation. Go back. |
| H10 | Quick Actions, button **New Purchase** | Opens New Purchase. Go back. |
| H11 | Quick Actions, button **Add Expense** | Opens Add Expense. Go back. |
| H12 | Counter **Products** | Shows **6**. Click: opens Inventory. Go back. |
| H13 | Counter **Customers** | Shows **2**. Click: opens Customers. Go back. |
| H14 | Counter **Sales** | Shows **14** (voided sales are counted too). Click: opens Sales. Go back. |
| H15 | Yellow banner "N change(s) not yet synced" | NOT shown on a freshly reset, synced app. |
| H16 | Yellow box "N products running low" | NOT shown (no seed product is at or below its reorder level). |
| H17 | Button **Sign out** (top right) | Is visible. **DO NOT CLICK IT** (it would need a password to get back). Mark BY HAND. |
| H18 | Loading state | Reload the page: counters may briefly show "…" and then the real numbers (never a flash of 0 that stays). |

## B. Navigation: phone layout (window narrower than 1024 px)
If you cannot make the window narrower than 1024 px, mark N1 to N8 as BY HAND.

| # | Control / step | Expected result |
|---|---|---|
| N1 | Bottom bar shows five items | **Home, Stock, New Sale (round button), Purchase, More**. |
| N2 | Tap **Stock** | Opens **Inventory**; "Stock" is highlighted. |
| N3 | Tap **New Sale** | Opens **New Sale**. |
| N4 | Tap **Purchase** | Opens the **New Purchase** form (not the list). |
| N5 | Tap **More** | Opens **More**; "More" highlighted. |
| N6 | Tap **Home** | Opens Home; "Home" is highlighted only on Home. |
| N7 | The bottom bar does not cover the last item or the Save button on any page you visit | No overlap. |
| N8 | No horizontal page scroll on Home, Inventory, New Sale, More at about 360-390 px width | No sideways scrolling of the whole page. |

## C. Navigation: laptop layout (window 1024 px or wider)
If you cannot make the window that wide, mark N9 to N14 as BY HAND.

| # | Control / step | Expected result |
|---|---|---|
| N9 | A left sidebar titled "AutoParts / Store Manager" | Visible; the bottom bar is gone. |
| N10 | Group **Sell**: Dashboard, New Sale, Sales, Quotations, Returns | Each opens its page; titles: Home, New Sale, Sales, Quotations, Returns. |
| N11 | Group **Stock**: Inventory, Stock Transfer, Purchases, Suppliers | Each opens its page; titles: Inventory, Stock Transfer, Purchases, Suppliers. |
| N12 | Group **Money**: Customers, Payments, Expenses, Fixed Expenses, Reports | Titles: Customers, Payments, Expenses, Fixed Monthly Expenses, Reports. |
| N13 | Group **Settings**: More | Opens More. There is NO "Loans" entry in the sidebar (Loans is reached from More). |
| N14 | The current page is highlighted; on **New Sale** the entry "Sales" is NOT highlighted | Correct highlight. |

## D. Navigation: every screen
| # | Control / step | Expected result |
|---|---|---|
| N15 | Header back arrow (label "Go back") on Inventory > Add (+ Add), Sale Detail, Loans, Fixed Monthly Expenses | Goes back to the previous screen. |
| N16 | Header search icon (label "Search") on a list page | Opens the Search page. |
| N17 | Open More, scroll down, click **Reports** | Reports opens **scrolled to the top** (the title and tabs are visible without scrolling). Repeat with **Loans** and **Fixed Monthly Expenses**. |
| N18 | Type `localhost:5176/#/abc` in the address bar | Redirects to Home. |
| N19 | Deep link `localhost:5176/#/sales` | Opens the Sales list (signed in). |
| N20 | Browser Back and Forward buttons after visiting 3 screens | Move through the same screens; no blank page. |
| N21 | Reload on `#/reports` | Reports reopens (not Home). |

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
