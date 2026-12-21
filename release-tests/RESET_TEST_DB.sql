-- ═════════════════════════════════════════════════════════════════════════════
-- RESET_TEST_DB.sql — TEST PROJECT ONLY. Wipes ALL app data and reloads the seed.
--
-- Run in the TEST project's SQL Editor (needs MARK_TEST_PROJECT.sql run once before).
-- It keeps: the logged-in test user (auth.users is never touched), every table
-- structure, trigger, grant, policy and the marker table. It only deletes ROWS
-- of the app tables and then re-inserts the seed rows (copied unchanged from
-- TEST_SEED.sql). Safe to run again and again.
--
-- The Supabase SQL Editor sends the whole script as ONE batch: if the guard
-- below fails, nothing after it runs.
--
-- AFTER RUNNING IT: every browser/device that used the test app still has its OWN
-- copy of the old data. Clear the site data of localhost:5176 (DevTools >
-- Application > Storage > Clear site data) and sign in again, otherwise the old
-- local rows are uploaded again on the next sync.
--
-- DATE NOTE: the seed dates are fixed (25 Nov - 16 Dec 2026). The baseline below
-- ("This Month" = December, "Last Month" = November, "All Time" ends today) only
-- holds while today is 16-31 December 2026. From January 2027 "This Month" is
-- January: use the Custom range (1-31 Dec 2026, 1-30 Nov 2026) for the numbers,
-- or move every seed date forward by the same number of months (sales.date,
-- expenses.date, stock_movements.created_at) and update the expected numbers.
-- Nothing is changed here for that.
-- ═════════════════════════════════════════════════════════════════════════════

-- 1. GUARD (must stay the FIRST statement): abort unless this is the marked TEST project.
DO $$
BEGIN
  IF to_regclass('public.test_project_marker') IS NULL THEN
    RAISE EXCEPTION 'STOP: table test_project_marker does not exist. This is not a marked TEST project. NOTHING WAS DELETED.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.test_project_marker WHERE marker = 'TEST PROJECT ONLY') THEN
    RAISE EXCEPTION 'STOP: test_project_marker does not contain the row ''TEST PROJECT ONLY''. NOTHING WAS DELETED.';
  END IF;
END $$;

-- 2. WIPE all app rows (children first, so foreign keys are always satisfied).
DELETE FROM payments;
DELETE FROM return_items;
DELETE FROM returns;
DELETE FROM quotation_items;
DELETE FROM quotations;
DELETE FROM purchase_items;
DELETE FROM purchases;
DELETE FROM sale_items;
DELETE FROM sales;
DELETE FROM stock_movements;
DELETE FROM supplier_tabs;
DELETE FROM loans;
DELETE FROM fixed_expense_config;
DELETE FROM expenses;
DELETE FROM products;
DELETE FROM customers;
DELETE FROM suppliers;

-- 3. RELOAD the seed (identical to TEST_SEED.sql, minus its own "database must be empty" guard).
-- ── Customers ────────────────────────────────────────────────────────────────
INSERT INTO customers (id, name, phone, credit_limit, balance_owed) VALUES
  ('c1000000-0000-4000-8000-000000000001', 'TEST Customer One', '+250 700 000 001', 100000, 0),
  ('c1000000-0000-4000-8000-000000000002', 'TEST Customer Two', '+250 700 000 002', 100000, 0);

-- ── Products (cost / retail "selling_price" / wholesale; part number = sku) ──
INSERT INTO products (id, name, sku, category, cost_price, selling_price, qty_warehouse, qty_store, reorder_level, wholesale_price, active, vehicle_makes, vehicle_models, year_from, year_to, description) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'Brake pads', 'TEST-BP-1001', 'TEST', 9000, 15000, 10, 11, 5, 12000, 'true', 'Toyota', 'Corolla', 2010, 2020, 'TEST DATA - front axle, ceramic (brand A)'),
  ('a1000000-0000-4000-8000-000000000002', 'Brake pads', 'TEST-BP-2002', 'TEST', 8500, 14000, 5, 5, 5, 12000, 'true', 'Honda', 'Civic', 2008, 2016, 'TEST DATA - front axle, semi-metallic (brand B)'),
  ('a1000000-0000-4000-8000-000000000003', 'TEST Oil filter', 'TEST-OF-300', 'TEST', 2500, 4000, 20, 29, 10, 3500, 'true', NULL, NULL, NULL, NULL, 'TEST DATA - spin-on oil filter'),
  ('a1000000-0000-4000-8000-000000000004', 'TEST Spark plug set', 'TEST-SP-410', 'TEST', 7000, 12000, 6, 11, 4, 10000, 'true', NULL, NULL, NULL, NULL, 'TEST DATA - set of 4 iridium plugs'),
  ('a1000000-0000-4000-8000-000000000005', 'TEST Wiper blades', NULL, 'TEST', 3000, 6000, 0, 19, 6, 5000, 'true', NULL, NULL, NULL, NULL, 'TEST DATA - product WITHOUT a part number'),
  ('a1000000-0000-4000-8000-000000000006', 'TEST Car battery 60Ah', 'TEST-BAT-60', 'TEST', 62000, 85000, 2, 2, 2, 78000, 'true', NULL, NULL, NULL, NULL, 'TEST DATA - 12V 60Ah battery');

-- ── Sales (subtotal excludes VAT; VAT = 18% of subtotal when vat_included) ───
-- date is the Kigali calendar date. Sale 5 is 23:50 Kigali on 30 Nov, sale 14 is
-- 00:30 Kigali on 16 Dec (22:30 UTC on the 15th) — see the stock movement times.
INSERT INTO sales (id, date, customer_id, payment_method, status, total, subtotal, vat_amount, voided, vat_included, salesman_name, synced) VALUES
  ('d1000000-0000-4000-8000-000000000001', '2026-11-25', 'c1000000-0000-4000-8000-000000000001', 'cash', 'completed', 49560, 42000, 7560, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000002', '2026-11-26', NULL, 'cash', 'completed', 26000, 26000, 0, 'false', 'false', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000003', '2026-11-28', 'c1000000-0000-4000-8000-000000000002', 'mobile_money', 'completed', 100300, 85000, 15300, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000004', '2026-11-29', NULL, 'cash', 'completed', 28000, 28000, 0, 'false', 'false', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000005', '2026-11-30', 'c1000000-0000-4000-8000-000000000001', 'cash', 'completed', 50740, 43000, 7740, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000006', '2026-12-01', NULL, 'cash', 'completed', 14000, 14000, 0, 'false', 'false', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000007', '2026-12-02', 'c1000000-0000-4000-8000-000000000002', 'cash', 'completed', 30680, 26000, 4680, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000008', '2026-12-04', NULL, 'mobile_money', 'completed', 36000, 36000, 0, 'false', 'false', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000009', '2026-12-07', 'c1000000-0000-4000-8000-000000000001', 'cash', 'completed', 105020, 89000, 16020, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000010', '2026-12-09', NULL, 'cash', 'completed', 40000, 40000, 0, 'false', 'false', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000011', '2026-12-11', 'c1000000-0000-4000-8000-000000000002', 'mobile_money', 'completed', 56640, 48000, 8640, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000012', '2026-12-14', NULL, 'cash', 'completed', 16000, 16000, 0, 'false', 'false', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000013', '2026-12-15', 'c1000000-0000-4000-8000-000000000001', 'cash', 'completed', 100300, 85000, 15300, 'false', 'true', 'TEST Salesman', 'true'),
  ('d1000000-0000-4000-8000-000000000014', '2026-12-16', NULL, 'cash', 'completed', 29000, 29000, 0, 'false', 'false', 'TEST Salesman', 'true');

INSERT INTO sale_items (id, sale_id, product_id, quantity, unit_price, subtotal, cost_price) VALUES
  ('d2000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 2, 15000, 30000, 9000),
  ('d2000000-0000-4000-8000-000000000002', 'd1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000003', 3, 4000, 12000, 2500),
  ('d2000000-0000-4000-8000-000000000003', 'd1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 1, 14000, 14000, 8500),
  ('d2000000-0000-4000-8000-000000000004', 'd1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000005', 2, 6000, 12000, 3000),
  ('d2000000-0000-4000-8000-000000000005', 'd1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000006', 1, 85000, 85000, 62000),
  ('d2000000-0000-4000-8000-000000000006', 'd1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000004', 2, 12000, 24000, 7000),
  ('d2000000-0000-4000-8000-000000000007', 'd1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000003', 1, 4000, 4000, 2500),
  ('d2000000-0000-4000-8000-000000000008', 'd1000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000001', 1, 15000, 15000, 9000),
  ('d2000000-0000-4000-8000-000000000009', 'd1000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000002', 2, 14000, 28000, 8500),
  ('d2000000-0000-4000-8000-000000000010', 'd1000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000005', 1, 6000, 6000, 3000),
  ('d2000000-0000-4000-8000-000000000011', 'd1000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000003', 2, 4000, 8000, 2500),
  ('d2000000-0000-4000-8000-000000000012', 'd1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000004', 1, 12000, 12000, 7000),
  ('d2000000-0000-4000-8000-000000000013', 'd1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000002', 1, 14000, 14000, 8500),
  ('d2000000-0000-4000-8000-000000000014', 'd1000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000001', 3, 12000, 36000, 9000),
  ('d2000000-0000-4000-8000-000000000015', 'd1000000-0000-4000-8000-000000000009', 'a1000000-0000-4000-8000-000000000006', 1, 85000, 85000, 62000),
  ('d2000000-0000-4000-8000-000000000016', 'd1000000-0000-4000-8000-000000000009', 'a1000000-0000-4000-8000-000000000003', 1, 4000, 4000, 2500),
  ('d2000000-0000-4000-8000-000000000017', 'd1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000002', 2, 14000, 28000, 8500),
  ('d2000000-0000-4000-8000-000000000018', 'd1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000004', 1, 12000, 12000, 7000),
  ('d2000000-0000-4000-8000-000000000019', 'd1000000-0000-4000-8000-000000000011', 'a1000000-0000-4000-8000-000000000001', 2, 15000, 30000, 9000),
  ('d2000000-0000-4000-8000-000000000020', 'd1000000-0000-4000-8000-000000000011', 'a1000000-0000-4000-8000-000000000005', 3, 6000, 18000, 3000),
  ('d2000000-0000-4000-8000-000000000021', 'd1000000-0000-4000-8000-000000000012', 'a1000000-0000-4000-8000-000000000003', 4, 4000, 16000, 2500),
  ('d2000000-0000-4000-8000-000000000022', 'd1000000-0000-4000-8000-000000000013', 'a1000000-0000-4000-8000-000000000006', 1, 85000, 85000, 62000),
  ('d2000000-0000-4000-8000-000000000023', 'd1000000-0000-4000-8000-000000000014', 'a1000000-0000-4000-8000-000000000001', 1, 15000, 15000, 9000),
  ('d2000000-0000-4000-8000-000000000024', 'd1000000-0000-4000-8000-000000000014', 'a1000000-0000-4000-8000-000000000002', 1, 14000, 14000, 8500);

-- ── Stock movements (one per sold item; created_at = the real time of sale) ──
INSERT INTO stock_movements (id, product_id, movement_type, qty_change, qty_before, qty_after, location, reference_id, reference_type, note, created_at) VALUES
  ('f1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'sale', -2, 30, 28, 'store', 'd1000000-0000-4000-8000-000000000001', 'sale', 'TEST DATA - sale 2026-11-25 10:15 Kigali', '2026-11-25 08:15:00+00'),
  ('f1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000003', 'sale', -3, 60, 57, 'store', 'd1000000-0000-4000-8000-000000000001', 'sale', 'TEST DATA - sale 2026-11-25 10:15 Kigali', '2026-11-25 08:15:00+00'),
  ('f1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000002', 'sale', -1, 17, 16, 'store', 'd1000000-0000-4000-8000-000000000002', 'sale', 'TEST DATA - sale 2026-11-26 14:30 Kigali', '2026-11-26 12:30:00+00'),
  ('f1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000005', 'sale', -2, 25, 23, 'store', 'd1000000-0000-4000-8000-000000000002', 'sale', 'TEST DATA - sale 2026-11-26 14:30 Kigali', '2026-11-26 12:30:00+00'),
  ('f1000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000006', 'sale', -1, 7, 6, 'store', 'd1000000-0000-4000-8000-000000000003', 'sale', 'TEST DATA - sale 2026-11-28 09:05 Kigali', '2026-11-28 07:05:00+00'),
  ('f1000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000004', 'sale', -2, 21, 19, 'store', 'd1000000-0000-4000-8000-000000000004', 'sale', 'TEST DATA - sale 2026-11-29 16:40 Kigali', '2026-11-29 14:40:00+00'),
  ('f1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000003', 'sale', -1, 57, 56, 'store', 'd1000000-0000-4000-8000-000000000004', 'sale', 'TEST DATA - sale 2026-11-29 16:40 Kigali', '2026-11-29 14:40:00+00'),
  ('f1000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000001', 'sale', -1, 28, 27, 'store', 'd1000000-0000-4000-8000-000000000005', 'sale', 'TEST DATA - sale 2026-11-30 23:50 Kigali', '2026-11-30 21:50:00+00'),
  ('f1000000-0000-4000-8000-000000000009', 'a1000000-0000-4000-8000-000000000002', 'sale', -2, 16, 14, 'store', 'd1000000-0000-4000-8000-000000000005', 'sale', 'TEST DATA - sale 2026-11-30 23:50 Kigali', '2026-11-30 21:50:00+00'),
  ('f1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000005', 'sale', -1, 23, 22, 'store', 'd1000000-0000-4000-8000-000000000006', 'sale', 'TEST DATA - sale 2026-12-01 08:20 Kigali', '2026-12-01 06:20:00+00'),
  ('f1000000-0000-4000-8000-000000000011', 'a1000000-0000-4000-8000-000000000003', 'sale', -2, 56, 54, 'store', 'd1000000-0000-4000-8000-000000000006', 'sale', 'TEST DATA - sale 2026-12-01 08:20 Kigali', '2026-12-01 06:20:00+00'),
  ('f1000000-0000-4000-8000-000000000012', 'a1000000-0000-4000-8000-000000000004', 'sale', -1, 19, 18, 'store', 'd1000000-0000-4000-8000-000000000007', 'sale', 'TEST DATA - sale 2026-12-02 11:00 Kigali', '2026-12-02 09:00:00+00'),
  ('f1000000-0000-4000-8000-000000000013', 'a1000000-0000-4000-8000-000000000002', 'sale', -1, 14, 13, 'store', 'd1000000-0000-4000-8000-000000000007', 'sale', 'TEST DATA - sale 2026-12-02 11:00 Kigali', '2026-12-02 09:00:00+00'),
  ('f1000000-0000-4000-8000-000000000014', 'a1000000-0000-4000-8000-000000000001', 'sale', -3, 27, 24, 'store', 'd1000000-0000-4000-8000-000000000008', 'sale', 'TEST DATA - sale 2026-12-04 13:25 Kigali', '2026-12-04 11:25:00+00'),
  ('f1000000-0000-4000-8000-000000000015', 'a1000000-0000-4000-8000-000000000006', 'sale', -1, 6, 5, 'store', 'd1000000-0000-4000-8000-000000000009', 'sale', 'TEST DATA - sale 2026-12-07 15:10 Kigali', '2026-12-07 13:10:00+00'),
  ('f1000000-0000-4000-8000-000000000016', 'a1000000-0000-4000-8000-000000000003', 'sale', -1, 54, 53, 'store', 'd1000000-0000-4000-8000-000000000009', 'sale', 'TEST DATA - sale 2026-12-07 15:10 Kigali', '2026-12-07 13:10:00+00'),
  ('f1000000-0000-4000-8000-000000000017', 'a1000000-0000-4000-8000-000000000002', 'sale', -2, 13, 11, 'store', 'd1000000-0000-4000-8000-000000000010', 'sale', 'TEST DATA - sale 2026-12-09 10:45 Kigali', '2026-12-09 08:45:00+00'),
  ('f1000000-0000-4000-8000-000000000018', 'a1000000-0000-4000-8000-000000000004', 'sale', -1, 18, 17, 'store', 'd1000000-0000-4000-8000-000000000010', 'sale', 'TEST DATA - sale 2026-12-09 10:45 Kigali', '2026-12-09 08:45:00+00'),
  ('f1000000-0000-4000-8000-000000000019', 'a1000000-0000-4000-8000-000000000001', 'sale', -2, 24, 22, 'store', 'd1000000-0000-4000-8000-000000000011', 'sale', 'TEST DATA - sale 2026-12-11 17:30 Kigali', '2026-12-11 15:30:00+00'),
  ('f1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000005', 'sale', -3, 22, 19, 'store', 'd1000000-0000-4000-8000-000000000011', 'sale', 'TEST DATA - sale 2026-12-11 17:30 Kigali', '2026-12-11 15:30:00+00'),
  ('f1000000-0000-4000-8000-000000000021', 'a1000000-0000-4000-8000-000000000003', 'sale', -4, 53, 49, 'store', 'd1000000-0000-4000-8000-000000000012', 'sale', 'TEST DATA - sale 2026-12-14 12:00 Kigali', '2026-12-14 10:00:00+00'),
  ('f1000000-0000-4000-8000-000000000022', 'a1000000-0000-4000-8000-000000000006', 'sale', -1, 5, 4, 'store', 'd1000000-0000-4000-8000-000000000013', 'sale', 'TEST DATA - sale 2026-12-15 18:15 Kigali', '2026-12-15 16:15:00+00'),
  ('f1000000-0000-4000-8000-000000000023', 'a1000000-0000-4000-8000-000000000001', 'sale', -1, 22, 21, 'store', 'd1000000-0000-4000-8000-000000000014', 'sale', 'TEST DATA - sale 2026-12-16 00:30 Kigali', '2026-12-15 22:30:00+00'),
  ('f1000000-0000-4000-8000-000000000024', 'a1000000-0000-4000-8000-000000000002', 'sale', -1, 11, 10, 'store', 'd1000000-0000-4000-8000-000000000014', 'sale', 'TEST DATA - sale 2026-12-16 00:30 Kigali', '2026-12-15 22:30:00+00');

-- ── One-off expenses ─────────────────────────────────────────────────────────
INSERT INTO expenses (id, date, category, amount, description) VALUES
  ('e1000000-0000-4000-8000-000000000001', '2026-11-27', 'Transport', 15000, 'TEST DATA - delivery run'),
  ('e1000000-0000-4000-8000-000000000002', '2026-11-28', 'Supplies', 8000, 'TEST DATA - packaging'),
  ('e1000000-0000-4000-8000-000000000003', '2026-11-30', 'Other', 5000, 'TEST DATA - misc'),
  ('e1000000-0000-4000-8000-000000000004', '2026-12-02', 'Transport', 20000, 'TEST DATA - delivery run'),
  ('e1000000-0000-4000-8000-000000000005', '2026-12-03', 'Bank Loan', 700000, 'TEST DATA - one-off bank loan instalment'),
  ('e1000000-0000-4000-8000-000000000006', '2026-12-05', 'Maintenance', 30000, 'TEST DATA - shop repairs'),
  ('e1000000-0000-4000-8000-000000000007', '2026-12-10', 'Advertising', 12000, 'TEST DATA - flyers'),
  ('e1000000-0000-4000-8000-000000000008', '2026-12-13', 'Supplies', 6500, 'TEST DATA - receipt rolls');


-- 4. CHECK (read-only). Expected after a reset, while today is 16-31 Dec 2026:
--    products 6 | customers 2 | suppliers 0 | sales 14 | sale_items 24 | expenses 8
--    loans 0 | fixed_expense_config 0 | purchases 0 | payments 0 | quotations 0 | returns 0
--    stock_movements 24
SELECT
  (SELECT count(*) FROM products)             AS products,
  (SELECT count(*) FROM customers)            AS customers,
  (SELECT count(*) FROM suppliers)            AS suppliers,
  (SELECT count(*) FROM sales)                AS sales,
  (SELECT count(*) FROM sale_items)           AS sale_items,
  (SELECT count(*) FROM expenses)             AS expenses,
  (SELECT count(*) FROM loans)                AS loans,
  (SELECT count(*) FROM fixed_expense_config) AS fixed_expense_config,
  (SELECT count(*) FROM purchases)            AS purchases,
  (SELECT count(*) FROM payments)             AS payments,
  (SELECT count(*) FROM quotations)           AS quotations,
  (SELECT count(*) FROM returns)              AS returns,
  (SELECT count(*) FROM stock_movements)      AS stock_movements;

-- P&L baseline, computed from the data (revenue = sale subtotal, VAT excluded;
-- cost of goods = quantity x the cost saved on each sale line; expenses = one-off only).
-- Expected:
--   period      revenue  cogs     gross    expenses  net
--   this month  383000   255500   127500   768500    -641000   (1-31 Dec 2026)
--   last month  224000   144500   79500    28000     51500     (1-30 Nov 2026)
--   all time    607000   400000   207000   796500    -589500
WITH periods(label, d_from, d_to) AS (
  VALUES ('this month', DATE '2026-12-01', DATE '2026-12-31'),
         ('last month', DATE '2026-11-01', DATE '2026-11-30'),
         ('all time',   DATE '2000-01-01', DATE '2099-12-31')
), rev AS (
  SELECT p.label, COALESCE(SUM(s.subtotal), 0) AS revenue
  FROM periods p LEFT JOIN sales s ON s.date BETWEEN p.d_from AND p.d_to AND NOT s.voided
  GROUP BY p.label
), cogs AS (
  SELECT p.label, COALESCE(SUM(i.quantity * i.cost_price), 0) AS cogs
  FROM periods p
  LEFT JOIN sales s ON s.date BETWEEN p.d_from AND p.d_to AND NOT s.voided
  LEFT JOIN sale_items i ON i.sale_id = s.id
  GROUP BY p.label
), exp AS (
  SELECT p.label, COALESCE(SUM(e.amount), 0) AS expenses
  FROM periods p LEFT JOIN expenses e ON e.date BETWEEN p.d_from AND p.d_to
  GROUP BY p.label
)
SELECT rev.label, rev.revenue, cogs.cogs,
       rev.revenue - cogs.cogs                         AS gross_profit,
       exp.expenses,
       rev.revenue - cogs.cogs - exp.expenses          AS net_profit
FROM rev JOIN cogs USING (label) JOIN exp USING (label)
ORDER BY CASE rev.label WHEN 'this month' THEN 1 WHEN 'last month' THEN 2 ELSE 3 END;
