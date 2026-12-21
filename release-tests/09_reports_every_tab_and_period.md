# 09. Reports, every tab and period: Claude in Chrome test prompt

> **For you (not for Claude):** run `RESET_TEST_DB.sql` in the TEST project first, clear the site data of `localhost:5176`, sign in yourself, then paste everything below the line into Claude in Chrome. Read the README for the order.

---

You are testing the AutoParts Manager web app in Chrome, as a careful real user would. Test ONLY the category **Reports, every tab and period**. Use the real labels below. Report what you actually see, never what you expect.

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

This file creates NOTHING. It only reads the reports on the clean seed. All numbers assume today is 16 to 31 December 2026. If you cannot see these numbers, START STATE NOT CLEAN: stop.

## A. Report screen (title "Reports", More > Financial Reports, or the sidebar "Reports")
| # | Control / step | Expected result |
|---|---|---|
| R1 | Tabs | **P & L, Balance Sheet, Cash Flow, Inventory** (only these four). |
| R2 | Date pills | **This Month, Last Month, 3 Months, This Year, All Time, Custom**; they show only on **P & L** and **Cash Flow** (not on Balance Sheet or Inventory). |
| R3 | The range text under the pills | This Month: 2026-12-01 to 2026-12-31; Last Month: 2026-11-01 to 2026-11-30. |
| R4 | Pill **Custom** | Shows **From** and **To** date boxes (default today). Set From `2026-12-01`, To `2026-12-15`. |
| R5 | On first load of a brand-new device | A grey "Downloading your data… reports appear when the first sync finishes." state may show instead of zeros. BY HAND (needs a second, empty browser profile). |

## B. P & L (tab "P & L"), pill by pill
Rows are in the **Breakdown** card; KPI cards at the top show Revenue, Expenses and Net Profit as whole numbers.

| # | Pill | Revenue | Cost of Goods Sold | Gross Profit | Operating Expenses | Net Profit | VAT Collected |
|---|---|---|---|---|---|---|---|
| P1 | **This Month** | 383,000 (9 sales) | 255,500 | 127,500 | 768,500 | -641,000 (shown as (641,000) in the Breakdown, red) | 44,640 |
| P2 | **Last Month** | 224,000 (5 sales) | 144,500 | 79,500 | 28,000 | 51,500 (green) | 30,600 |
| P3 | **All Time** | 607,000 (14 sales) | 400,000 | 207,000 | 796,500 | -589,500 | 75,240 |
| P4 | **3 Months** | same as All Time (607,000 / 400,000 / 207,000 / 796,500 / -589,500) | | | | | 75,240 |
| P5 | **This Year** | same as All Time | | | | | 75,240 |
| P6 | **Custom** 2026-12-01 to 2026-12-15 | 354,000 (8 sales) | 238,000 | 116,000 | 768,500 | -652,500 | 44,640 |
| P7 | **Custom** 2026-11-30 to 2026-12-01 | 57,000 (2 sales) | 34,000 | 23,000 | 5,000 | 18,000 | 7,740 |

| # | Control / step | Expected result |
|---|---|---|
| P8 | Margin percentages next to Gross Profit and Net Profit (This Month) | About **33.3%** and about **-167.4%**. Last Month about 35.5% and 23.0%. All Time about 34.1% and -97.1%. |
| P9 | The Breakdown rows | "Revenue (9 sales)", "Cost of Goods Sold" and "Operating Expenses" in brackets, "Gross Profit", "Net Profit". |
| P10 | Card **VAT Collected (18%)** | Shown with the note "Shown for reference only — held for tax remittance, not counted as revenue or profit." VAT is NOT inside Revenue. |
| P11 | **Expenses by Category** (This Month), largest first | Bank Loan **700,000**, Maintenance 30,000, Transport 20,000, Advertising 12,000, Supplies 6,500. Last Month: Transport 15,000, Supplies 8,000, Other 5,000. All Time: Bank Loan 700,000, Transport 35,000, Maintenance 30,000, Supplies 14,500, Advertising 12,000, Other 5,000. |
| P12 | **Monthly Trend** chart | Appears only for ranges with more than one month (All Time, 3 Months, This Year): two months (Nov 26, Dec 26), blue Revenue bars and green Net Profit bars; the December Net Profit bar is RED (a loss). Under it: "Red bars = months with a net loss". Not shown for This Month. |
| P13 | A custom range with no data: From `2026-01-01`, To `2026-01-31` | All zeros, no "NaN", no "Infinity", no error. |
| P14 | Sale 5 (23:50 on 30 Nov) and sale 14 (00:30 on 16 Dec) | Sale 5 is counted in Last Month; sale 14 in This Month (the P1/P2 numbers already prove it: 5 and 9 sales). |

## C. Balance Sheet (tab "Balance Sheet": no date pills; a snapshot of all data)
| # | Control / step | Expected result |
|---|---|---|
| B1 | Top card **Owner's Equity** ("Assets − Liabilities") | **1,006,240** (green). |
| B2 | Section **Assets**: Cash on Hand (est.) | **(114,260)** or -114,260 (negative: all sales 682,240 minus all one-off expenses 796,500), with the note "Negative cash indicates more outflows are recorded than inflows". Fixed expenses and loans are NOT in this number. |
| B3 | **Inventory Value** | **1,120,500** (stock at WHOLESALE price; it is higher than the Inventory tab's cost value 820,500, by design in this release). |
| B4 | **Accounts Receivable** | 0. **Total Assets** 1,006,240. |
| B5 | Section **Liabilities**: Accounts Payable (suppliers), Customer Credit (overpayments), Total Liabilities | All 0. |
| B6 | The footer text | "This is a snapshot based on all recorded data — not filtered by date." |

## D. Cash Flow (tab "Cash Flow", with date pills)
| # | Pill | Cash In | Cash Out | Net Flow |
|---|---|---|---|---|
| C1 | **This Month** | 427,640 (sales totals including VAT) | 768,500 | (340,860) |
| C2 | **Last Month** | 254,600 | 28,000 | 226,600 |
| C3 | **All Time** | 682,240 | 796,500 | (114,260) |

| # | Control / step | Expected result |
|---|---|---|
| C4 | Chart and list | "Weekly Cash Movement" bar chart (weeks start Monday) and a dated list of movements such as "Sale · cash" (+), "Sale · mobile money", "Expense · Transport" and "Expense · Bank Loan" (-700,000). |
| C5 | Custom range 2026-01-01 to 2026-01-31 | "No cash transactions in this period." |
| C6 | Loans and fixed expenses | Do NOT appear in Cash Flow (they are only in P & L). |

## E. Inventory report (tab "Inventory": no date pills)
| # | Control / step | Expected result |
|---|---|---|
| I1 | Top cards **Cost Value** ("what you paid"), **Wholesale** ("at wholesale"), **Retail Value** ("if sold retail") | **820,500**, **1,120,500**, **1,309,000** (whole numbers, on one line even on a narrow window). |
| I2 | Two cards **Store** and **Warehouse** | **472,000** and **348,500** (cost values). |
| I3 | Line under the cards | "6 products · 0 out of stock · 0 low stock". |
| I4 | Filter pills **All, Low Stock, Out of Stock, Slow Movers** | All lists 6; **Low Stock** and **Out of Stock** are empty ("No products match this filter."); **Slow Movers** is empty too (every product sold in the last 60 days). |
| I5 | Sort selector: **Sort: Cost ↓**, **Sort: Retail ↓**, **Sort: Qty ↓**, **Sort: Name** | Cost: first row "TEST Car battery 60Ah" (248,000), then Brake pads TEST-BP-1001 (189,000). Qty: Oil filter first (49). Name: the two "Brake pads" first. |
| I6 | Product rows | Show the product name, part number (or "No part number"), last sold date, per-unit Cost / Wholesale / Retail, Store and Warehouse stock and their values. Example: TEST Oil filter: Store 29, Warehouse 20. |
| I7 | Footer **Total — 6 products · 120 units** | Cost value **820,500**, Retail value **1,309,000**. |
| I8 | Narrow window (about 380 px wide), cards Store/Warehouse | The number (for example 348,500) does not overflow its card and does not touch the label "WAREHOUSE". If you cannot resize: BY HAND. |

## F. Things that are NOT in Reports (do not report as bugs)
No export, print or share button on a report; the tabs AR Aging, AP Aging, Sales by Product and Sales by Category do not exist in the app (their code is unused). The text under "Financial Reports" in More still mentions them (note it as a wording problem in the More file).

## Final report format
Start with the mandatory first line. Then one table, one row per step above:

| # | Step | PASS / FAIL / BY HAND / BLOCKED | What you saw (only for FAIL, BY HAND, BLOCKED) |
|---|---|---|---|

Then: **Totals** (how many PASS / FAIL / BY HAND / BLOCKED), **Top problems** (up to 5, worst first, with the exact text on screen), and **Records created** (every "TEST Btn" record: type, name or description, amount).
