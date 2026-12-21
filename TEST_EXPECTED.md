# Test project — expected numbers

Files: `TEST_DB_SETUP.sql` (run first) → `TEST_SEED.sql` (run second). Both are for a **separate, empty Supabase test project only**. Neither is committed.

Every figure below was worked out three ways and they agree: a plain by-hand model, SQL totals on the seed in a local Postgres, and the app's own report code run on the same data with the clock fixed at 17 Dec 2026.

> **Date assumption.** The numbers hold while today is between **16 Dec and 31 Dec 2026** (This Month = December, Last Month = November, All Time ends today). From January 2027 use the **Custom** range (1–31 Dec 2026, 1–30 Nov 2026) and note that "All Time" and the loan/fixed charges would also include January.

---

## 1. What the seed contains

| | |
|---|---|
| Products (6) | Two named exactly **Brake pads** (part numbers `TEST-BP-1001` retail 15,000 cost 9,000 stock 11 store + 10 warehouse; `TEST-BP-2002` retail 14,000 cost 8,500 stock 5 store + 5 warehouse; both wholesale 12,000). Four others: `TEST Oil filter` (TEST-OF-300), `TEST Spark plug set` (TEST-SP-410), `TEST Car battery 60Ah` (TEST-BAT-60), and **`TEST Wiper blades` with no part number**. |
| Customers (2) | `TEST Customer One`, `TEST Customer Two` (all sales are paid; no credit balances) |
| Sales (14) | 25 Nov – 16 Dec 2026. Sale 5 is **23:50 Kigali on 30 Nov**; sale 14 is **00:30 Kigali on 16 Dec** (22:30 UTC on the 15th). |
| One-off expenses (8) | Nov: 28,000 in total. Dec: 768,500 in total, including a **Bank Loan one-off of 700,000 on 3 Dec**. |
| Fixed expenses, loans | **None.** You add them in the app. |

The 700,000 one-off is deliberately not 756,000, so you can tell "replaced" (700,000) from "added on top" (1,456,000) from "ignored" (756,000) at a glance.

Revenue is the sale **subtotal** (VAT is extra and not income). Cost of goods = quantity × the item's cost price. All amounts are in the app's currency units.

### Sales working

| # | Date (Kigali) | Items | Subtotal (revenue) | VAT 18% | Total | Cost of goods | Gross profit |
|---|---|---|---:|---:|---:|---:|---:|
| 1 | 2026-11-25 10:15 | 2×TEST-BP-1001 @15,000; 3×TEST-OF-300 @4,000 | 42,000 | 7,560 | 49,560 | 25,500 | 16,500 |
| 2 | 2026-11-26 14:30 | 1×TEST-BP-2002 @14,000; 2×Wiper blades @6,000 | 26,000 | — | 26,000 | 14,500 | 11,500 |
| 3 | 2026-11-28 09:05 | 1×TEST-BAT-60 @85,000 | 85,000 | 15,300 | 100,300 | 62,000 | 23,000 |
| 4 | 2026-11-29 16:40 | 2×TEST-SP-410 @12,000; 1×TEST-OF-300 @4,000 | 28,000 | — | 28,000 | 16,500 | 11,500 |
| 5 | 2026-11-30 23:50 | 1×TEST-BP-1001 @15,000; 2×TEST-BP-2002 @14,000 | 43,000 | 7,740 | 50,740 | 26,000 | 17,000 |
| | | **November total (5 sales)** | **224,000** | 30,600 | | **144,500** | **79,500** |
| 6 | 2026-12-01 08:20 | 1×Wiper blades @6,000; 2×TEST-OF-300 @4,000 | 14,000 | — | 14,000 | 8,000 | 6,000 |
| 7 | 2026-12-02 11:00 | 1×TEST-SP-410 @12,000; 1×TEST-BP-2002 @14,000 | 26,000 | 4,680 | 30,680 | 15,500 | 10,500 |
| 8 | 2026-12-04 13:25 | 3×TEST-BP-1001 @12,000 (wholesale) | 36,000 | — | 36,000 | 27,000 | 9,000 |
| 9 | 2026-12-07 15:10 | 1×TEST-BAT-60 @85,000; 1×TEST-OF-300 @4,000 | 89,000 | 16,020 | 105,020 | 64,500 | 24,500 |
| 10 | 2026-12-09 10:45 | 2×TEST-BP-2002 @14,000; 1×TEST-SP-410 @12,000 | 40,000 | — | 40,000 | 24,000 | 16,000 |
| 11 | 2026-12-11 17:30 | 2×TEST-BP-1001 @15,000; 3×Wiper blades @6,000 | 48,000 | 8,640 | 56,640 | 27,000 | 21,000 |
| 12 | 2026-12-14 12:00 | 4×TEST-OF-300 @4,000 | 16,000 | — | 16,000 | 10,000 | 6,000 |
| 13 | 2026-12-15 18:15 | 1×TEST-BAT-60 @85,000 | 85,000 | 15,300 | 100,300 | 62,000 | 23,000 |
| 14 | 2026-12-16 00:30 | 1×TEST-BP-1001 @15,000; 1×TEST-BP-2002 @14,000 | 29,000 | — | 29,000 | 17,500 | 11,500 |
| | | **December total (9 sales)** | **383,000** | 44,640 | | **255,500** | **127,500** |
| | | **All Time (14 sales)** | **607,000** | 75,240 | | **400,000** | **207,000** |

Revenue check, December: 14,000 + 26,000 + 36,000 + 89,000 + 40,000 + 48,000 + 16,000 + 85,000 + 29,000 = **383,000**. November: 42,000 + 26,000 + 85,000 + 28,000 + 43,000 = **224,000**.

### One-off expenses working

| Date | Category | Amount |
|---|---|---:|
| 2026-11-27 | Transport | 15,000 |
| 2026-11-28 | Supplies | 8,000 |
| 2026-11-30 | Other | 5,000 |
| | **November total** | **28,000** |
| 2026-12-02 | Transport | 20,000 |
| 2026-12-03 | **Bank Loan** | **700,000** |
| 2026-12-05 | Maintenance | 30,000 |
| 2026-12-10 | Advertising | 12,000 |
| 2026-12-13 | Supplies | 6,500 |
| | **December total** | **768,500** |
| | **All Time** | **796,500** |

---

## 2. Baseline — before you add any fixed expense or loan

Reports → **P&L**. Check this first; it proves the seed loaded and the dates are right.

| Line on screen | This Month (1–31 Dec) | Last Month (1–30 Nov) | All Time |
|---|---:|---:|---:|
| Revenue | **383,000** (9 sales) | **224,000** (5 sales) | **607,000** (14 sales) |
| Cost of Goods Sold | **255,500** | **144,500** | **400,000** |
| Gross Profit | **127,500** | **79,500** | **207,000** |
| Operating Expenses | **768,500** | **28,000** | **796,500** |
| Net Profit | **−641,000** | **51,500** | **−589,500** |
| VAT Collected (not in revenue) | 44,640 | 30,600 | 75,240 |

Working: Net Profit = Gross Profit − Operating Expenses → 127,500 − 768,500 = −641,000; 79,500 − 28,000 = 51,500; 207,000 − 796,500 = −589,500.

Sale 5 (23:50 on 30 Nov) must appear in **Last Month**; sale 14 (00:30 on 16 Dec) must appear in **This Month** and be dated 16 Dec on its detail page.

---

## 3. The rules the reports apply (so you can follow the working)

* **Fixed monthly expenses** are charged once for every calendar month from the start month (or, if empty, the month of the first sale/expense — here **November**, because the first sale is 25 Nov) up to this month, never future months. A month counts if the report range touches it.
* If a **one-off expense with the same category** was logged in that month (here the Bank Loan on 3 Dec), the logged amount is used and the fixed amount is skipped for that month.
* **Loans** are charged their monthly amount once per calendar month from the start month to the end month (or this month, if the end is later). Future months are not charged.
* In any month where a **loan from the Loans page applies**, the fixed Bank Loan amount **and** one-off "Bank Loan" expenses for that month are not added on top (so nothing is counted twice).

Reset between scenarios: **More → Loans → Remove** every test loan, and **More → Fixed Monthly Expenses → Bank Loan = 0 → Save**. Let it sync, then check the baseline (section 2) again before starting the next scenario.

---

## 4. Scenario (a) — fixed Bank Loan 756,000 per month, no Loans entry

Enter: **More → Fixed Monthly Expenses → Bank Loan = 756000**, start and end month empty → Save.

| Month | What happens | Bank Loan cost |
|---|---|---:|
| Oct 2026 | before the first sale (25 Nov) | 0 |
| Nov 2026 | no Bank Loan one-off in Nov → fixed amount charged | 756,000 |
| Dec 2026 | one-off Bank Loan (700,000, 3 Dec) **replaces** the fixed amount | 700,000 (the one-off) |

| | This Month | Last Month | All Time |
|---|---:|---:|---:|
| Revenue / COGS / Gross Profit | 383,000 / 255,500 / 127,500 | 224,000 / 144,500 / 79,500 | 607,000 / 400,000 / 207,000 |
| One-off expenses | 768,500 | 28,000 | 796,500 |
| + Fixed Bank Loan | 0 (replaced by the 700,000 one-off) | 756,000 | 756,000 |
| **Operating Expenses** | **768,500** | **784,000** | **1,552,500** |
| **Net Profit** | **−641,000** | **−704,500** | **−1,345,500** |

Expenses by Category — This Month: Bank Loan 700,000, Maintenance 30,000, Transport 20,000, Advertising 12,000, Supplies 6,500. Last Month: **Bank Loan 756,000**, Transport 15,000, Supplies 8,000, Other 5,000. All Time: Bank Loan 1,456,000 (756,000 + 700,000), Transport 35,000, Maintenance 30,000, Supplies 14,500, Advertising 12,000, Other 5,000.

Last Month must show **756,000, never 1,512,000**.

---

## 5. Scenario (b) — one Loans entry, 756,000, Oct 2026 to Mar 2027

Enter: **More → Loans → Add a loan**: name `TEST Loan 756k`, amount per month `756000`, start month `2026-10`, end month `2027-03`. (Fixed Bank Loan = 0.)

Months charged: Oct, Nov, Dec 2026 (Jan–Mar 2027 are in the future, so not charged). The 700,000 Bank Loan one-off in December is **not** added on top — the loan covers it.

| | This Month | Last Month | All Time |
|---|---:|---:|---:|
| Revenue / COGS / Gross Profit | 383,000 / 255,500 / 127,500 | 224,000 / 144,500 / 79,500 | 607,000 / 400,000 / 207,000 |
| One-off expenses (Bank Loan one-off removed) | 68,500 (768,500 − 700,000) | 28,000 | 96,500 (796,500 − 700,000) |
| + Loan: TEST Loan 756k | 756,000 (Dec) | 756,000 (Nov) | 2,268,000 (Oct + Nov + Dec) |
| **Operating Expenses** | **824,500** | **784,000** | **2,364,500** |
| **Net Profit** | **−697,000** | **−704,500** | **−2,157,500** |

Expenses by Category — This Month: `Loan: TEST Loan 756k` 756,000, Maintenance 30,000, Transport 20,000, Advertising 12,000, Supplies 6,500 (no separate Bank Loan line). All Time shows the loan at 2,268,000 — October counts because the loan starts in October, even though your sales start on 25 Nov.

### (b2) Same loan, and the fixed Bank Loan 756,000 also left on (the double-count test)

Enter the loan above **and** set Fixed Bank Loan = 756000. **Every figure must be identical to (b)**: This Month 824,500 / Last Month 784,000 / All Time 2,364,500. If any is higher, the loan is being counted twice. The Fixed Monthly Expenses page also shows an amber "Loans belong in Loans" warning.

---

## 6. Scenario (c) — two loans with different amounts and end dates

Enter two loans (Fixed Bank Loan = 0):

* `TEST Loan A` — 100,000 per month, start `2026-10`, end `2026-11`
* `TEST Loan B` — 250,000 per month, start `2026-11`, end `2027-02`

| Month | Loan A | Loan B | Total |
|---|---:|---:|---:|
| Oct 2026 | 100,000 | — (starts Nov) | 100,000 |
| Nov 2026 | 100,000 | 250,000 | 350,000 |
| Dec 2026 | — (ended Nov) | 250,000 | 250,000 |
| Jan–Feb 2027 | — | future, not charged | 0 |

| | This Month | Last Month | All Time |
|---|---:|---:|---:|
| Revenue / COGS / Gross Profit | 383,000 / 255,500 / 127,500 | 224,000 / 144,500 / 79,500 | 607,000 / 400,000 / 207,000 |
| One-off expenses (Bank Loan one-off removed) | 68,500 | 28,000 | 96,500 |
| + Loans | 250,000 (B only) | 350,000 (A 100,000 + B 250,000) | 700,000 (A 200,000 + B 500,000) |
| **Operating Expenses** | **318,500** | **378,000** | **796,500** |
| **Net Profit** | **−191,000** | **−298,500** | **−589,500** |

Note: All Time here equals the baseline's 796,500 and −589,500 **by coincidence** (the loans add 700,000, and the 700,000 Bank Loan one-off is removed).

Expenses by Category — Last Month: `Loan: TEST Loan A` 100,000, `Loan: TEST Loan B` 250,000, Transport 15,000, Supplies 8,000, Other 5,000. All Time: Loan A 200,000, Loan B 500,000.

---

## 7. All results at a glance

Operating Expenses / Net Profit (Revenue, COGS and Gross Profit never change).

| Scenario | This Month | Last Month | All Time |
|---|---:|---:|---:|
| Baseline | 768,500 / −641,000 | 28,000 / 51,500 | 796,500 / −589,500 |
| (a) fixed Bank Loan 756,000 | 768,500 / −641,000 | 784,000 / −704,500 | 1,552,500 / −1,345,500 |
| (b) loan 756,000 Oct–Mar | 824,500 / −697,000 | 784,000 / −704,500 | 2,364,500 / −2,157,500 |
| (b2) loan + fixed Bank Loan | 824,500 / −697,000 | 784,000 / −704,500 | 2,364,500 / −2,157,500 |
| (c) loans A and B | 318,500 / −191,000 | 378,000 / −298,500 | 796,500 / −589,500 |

## 8. Other things the seed lets you check

* Search "brake" in New Sale: **two** "Brake pads" rows that differ by part number, price and stock; searching `TEST-BP-2002` finds only one.
* `TEST Wiper blades` shows "No part number".
* Stock after the seed (store / warehouse): BP-1001 11/10, BP-2002 5/5, Oil filter 29/20, Spark plugs 11/6, Wiper blades 19/0, Battery 2/2.
* In the Supabase SQL Editor, `scripts/check_sale_dates.sql` should list **no** mis-dated sales (the 00:30 and 23:50 sales are dated correctly).
* Two-device test: add a loan on device A, sync, confirm it appears on B; remove it on A, confirm B drops it and the report numbers return to the previous scenario.

---

# README — pointing the app at the TEST project

**Golden rule: the test data must never reach your real project, and the real project's keys are never used here.**

### 1. Prepare the test project (once)
1. Create a new Supabase project (name it clearly, e.g. `autoparts-TEST`). Note its ref (the part of its URL before `.supabase.co`).
2. SQL Editor → run **`TEST_DB_SETUP.sql`** (it refuses to run if the app's tables already exist), then **`TEST_SEED.sql`**.
3. Authentication → Users → **Add user** (email + password, tick *Auto Confirm User*). This is a test login; it is separate from your real account.
4. Project Settings → API: copy the **Project URL** and the **anon / publishable** key of the TEST project. Never use or copy the `service_role` key.

### 2. Point the app at it
Create `.env.local` in the project root (it is git-ignored: `*.local`):

```
VITE_SUPABASE_URL=https://<TEST-PROJECT-REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key of the TEST project>
```

Then start the app **on its own port, in a browser profile used only for testing**:

```
npm run dev -- --port 5174
```

Why: each browser origin (address + port) has its own local database. A separate port/profile keeps the test data away from anything you ever opened at `localhost:5173` or on the live site. (If you build with `npm run build`, the keys are baked in at build time — rebuild after changing `.env.local`.)

### 3. Check it talks to the TEST project, not the real one
1. Open DevTools → **Network**, tick *Preserve log*, sign in, and filter by `supabase`. Every request host must be `<TEST-PROJECT-REF>.supabase.co`.
2. In the same filter search for your real project's ref (`lanjpqjbhsnmgdpltylw`): there must be **no** results.
3. DevTools → Application → Local Storage → the key `sb-<ref>-auth-token` must contain the TEST ref.
4. After sign-in the products list shows the TEST items; add a loan and see the row appear in the test project's Table Editor (`loans`). The real project never has TEST rows.

If any check fails, stop, close the tab, and fix `.env.local` before doing anything else.

### 4. Switch back to the real project
1. Stop the dev server.
2. Remove the test settings: `mv .env.local .env.local.test` (or delete it). Never leave `.env.local` in place when you run a local build you might deploy.
3. **Clear the test browser data** (Application → Storage → *Clear site data* for `localhost:5174`), or simply discard that browser profile. This matters: the browser keeps its own copy of the test data and any not-yet-synced rows, and the next sync would upload them to whatever project the app is then pointed at.
4. Restart with `npm run dev` (normal port) and, if you check the real app, use a different browser profile from the test one. Repeat the Network check from step 3 — only the real ref should appear.
