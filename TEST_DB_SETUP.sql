-- ═════════════════════════════════════════════════════════════════════════════
-- AutoParts Manager — TEST DATABASE SETUP
--
-- Builds the complete database on an EMPTY Supabase project. The result is the
-- same as the live database after supabase_schema.sql + migrations v2 … v8
-- (v7 products.description and v8 fixed_expense_config start/end dates + loans
-- are included).
--
-- USE ON A SEPARATE, EMPTY TEST PROJECT ONLY.
-- Supabase → SQL Editor → paste this whole file → Run. Run it once.
--
-- Safety guard: if the app's tables already exist (for example you pasted this
-- into the REAL project by mistake) the script stops at the first statement and
-- changes nothing. Everything below the guard is plain CREATE statements; there
-- is no DROP, DELETE or TRUNCATE of data anywhere in this file.
-- ═════════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  IF to_regclass('public.products') IS NOT NULL
     OR to_regclass('public.sales') IS NOT NULL
     OR to_regclass('public.loans') IS NOT NULL THEN
    RAISE EXCEPTION 'STOP: this database already has AutoParts tables. TEST_DB_SETUP.sql is for an EMPTY test project only — nothing was changed.';
  END IF;
END $$;


-- ── 0. Helper: server-side updated_at (the sync cursor) ──────────────────────
-- Fires BEFORE INSERT OR UPDATE on every synced table (migration v3 + v8), so
-- updated_at is always the server clock, never a device clock.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ── 1. Tables (in foreign-key order) ─────────────────────────────────────────

CREATE TABLE suppliers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  phone         TEXT,
  balance_owed  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  email         TEXT,                      -- v3
  address       TEXT,                      -- v3
  payment_terms TEXT,                      -- v3
  notes         TEXT,                      -- v3
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced        BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE customers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  phone         TEXT,
  credit_limit  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  balance_owed  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced        BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE products (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  sku              TEXT,                    -- the part number
  category         TEXT,
  cost_price       NUMERIC(12, 2) NOT NULL DEFAULT 0,
  selling_price    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  qty_warehouse    INTEGER NOT NULL DEFAULT 0,
  qty_store        INTEGER NOT NULL DEFAULT 0,
  reorder_level    INTEGER NOT NULL DEFAULT 0,
  supplier_id      UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  oem_number       TEXT,                    -- v3
  wholesale_price  NUMERIC(12, 2) NOT NULL DEFAULT 0,  -- v3
  warranty_months  INTEGER NOT NULL DEFAULT 0,         -- v3
  active           BOOLEAN NOT NULL DEFAULT TRUE,      -- v3
  barcode          TEXT,                    -- v3
  vehicle_makes    TEXT,                    -- v3
  vehicle_models   TEXT,                    -- v3
  year_from        INTEGER,                 -- v3
  year_to          INTEGER,                 -- v3
  description      TEXT,                    -- v7
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE sales (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date             DATE NOT NULL DEFAULT CURRENT_DATE,
  customer_id      UUID REFERENCES customers(id) ON DELETE SET NULL,
  payment_method   TEXT,                    -- 'cash' | 'credit' | 'mobile_money' | …
  status           TEXT NOT NULL DEFAULT 'completed',
  total            NUMERIC(12, 2) NOT NULL DEFAULT 0,
  subtotal         NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- v3
  vat_amount       NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- v3
  voided           BOOLEAN NOT NULL DEFAULT FALSE,      -- v3
  void_reason      TEXT,                                -- v3
  voided_at        TIMESTAMPTZ,                         -- v3
  quote_id         UUID,                                -- v3
  salesman_name    TEXT,                                -- v2
  delivery_address TEXT,                                -- v2
  vat_included     BOOLEAN NOT NULL DEFAULT TRUE,       -- v4
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE sale_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id     UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id  UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity    INTEGER NOT NULL DEFAULT 1,
  unit_price  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  subtotal    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  cost_price  NUMERIC(12, 2) NOT NULL DEFAULT 0         -- v3
);

CREATE TABLE purchases (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date           DATE NOT NULL DEFAULT CURRENT_DATE,
  supplier_id    UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',        -- 'paid' | 'unpaid' | 'partial'
  total          NUMERIC(12, 2) NOT NULL DEFAULT 0,
  rmb_total      NUMERIC(14, 4),                        -- v2
  exchange_rate  NUMERIC(10, 4),                        -- v2
  deposit_paid   NUMERIC(12, 2) NOT NULL DEFAULT 0,     -- v2
  freight_cost   NUMERIC(12, 2) NOT NULL DEFAULT 0,     -- v2
  tab_id         UUID,                                  -- v2
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced         BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE purchase_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id   UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id    UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity      INTEGER NOT NULL DEFAULT 1,
  unit_cost     NUMERIC(12, 2) NOT NULL DEFAULT 0,
  rmb_unit_cost NUMERIC(14, 4),                         -- v2
  freight_cost  NUMERIC(12, 2) NOT NULL DEFAULT 0,      -- v2
  tax_per_item  NUMERIC(12, 2) NOT NULL DEFAULT 0       -- v2
);

CREATE TABLE expenses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  category    TEXT,
  amount      NUMERIC(12, 2) NOT NULL DEFAULT 0,
  description TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  related_sale_id     UUID REFERENCES sales(id) ON DELETE SET NULL,
  related_purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
  date                DATE NOT NULL DEFAULT CURRENT_DATE,
  amount              NUMERIC(12, 2) NOT NULL DEFAULT 0,
  method              TEXT,                 -- 'cash' | 'mobile_money' | 'bank' | …
  direction           TEXT NOT NULL,        -- 'in' (from customer) | 'out' (to supplier)
  supplier_id         UUID REFERENCES suppliers(id) ON DELETE SET NULL,  -- v2
  recipient_name      TEXT,                 -- v2
  proof_image         TEXT,                 -- v2 (base64 data URL)
  rmb_amount          NUMERIC(14, 4),       -- v2
  exchange_rate       NUMERIC(10, 4),       -- v2
  note                TEXT,                 -- v2
  customer_id         UUID REFERENCES customers(id) ON DELETE SET NULL,  -- v5
  deleted             BOOLEAN DEFAULT FALSE,                             -- v6 (soft delete)
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced              BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE quotations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date              DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date       DATE,
  customer_id       UUID REFERENCES customers(id) ON DELETE SET NULL,
  status            TEXT NOT NULL DEFAULT 'draft',      -- draft | sent | converted | expired
  subtotal          NUMERIC(12, 2) NOT NULL DEFAULT 0,
  vat_amount        NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total             NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes             TEXT,
  converted_sale_id UUID,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced            BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE quotation_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id  UUID NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  product_id    UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity      INTEGER NOT NULL DEFAULT 1,
  unit_price    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  cost_price    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  subtotal      NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE returns (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_sale_id UUID REFERENCES sales(id) ON DELETE SET NULL,
  date             DATE NOT NULL DEFAULT CURRENT_DATE,
  reason           TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'completed',
  subtotal         NUMERIC(12, 2) NOT NULL DEFAULT 0,
  vat_amount       NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total            NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE return_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  return_id   UUID NOT NULL REFERENCES returns(id) ON DELETE CASCADE,
  product_id  UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity    INTEGER NOT NULL DEFAULT 1,
  unit_price  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  cost_price  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  subtotal    NUMERIC(12, 2) NOT NULL DEFAULT 0
);

-- Append-only audit log: one row per stock change.
-- movement_type: sale | purchase | return | transfer_in | transfer_out | void_reversal | adjustment
CREATE TABLE stock_movements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id     UUID REFERENCES products(id) ON DELETE SET NULL,
  movement_type  TEXT NOT NULL,
  qty_change     INTEGER NOT NULL,          -- positive = in, negative = out
  qty_before     INTEGER NOT NULL DEFAULT 0,
  qty_after      INTEGER NOT NULL DEFAULT 0,
  location       TEXT,                      -- 'store' | 'warehouse'
  reference_id   UUID,
  reference_type TEXT,
  note           TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced         BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE supplier_tabs (                -- v2
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id      UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  status           TEXT NOT NULL DEFAULT 'open',        -- 'open' | 'closed'
  opened_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  closed_date      DATE,
  total_purchases  NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_paid       NUMERIC(14, 2) NOT NULL DEFAULT 0,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced           BOOLEAN NOT NULL DEFAULT TRUE
);

-- One shared row for the whole shop (the app always uses the id
-- 00000000-0000-4000-8000-000000000001). v2 + v8 start/end dates.
CREATE TABLE fixed_expense_config (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rent         NUMERIC(12, 2) NOT NULL DEFAULT 0,
  salaries     NUMERIC(12, 2) NOT NULL DEFAULT 0,
  electricity  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  water        NUMERIC(12, 2) NOT NULL DEFAULT 0,
  fuel         NUMERIC(12, 2) NOT NULL DEFAULT 0,
  bank_loan    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  other_fixed  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  start_date   DATE,                        -- v8
  end_date     DATE,                        -- v8
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced       BOOLEAN NOT NULL DEFAULT TRUE
);

-- v8: one row per loan; `deleted` is a soft delete so removals reach every device.
CREATE TABLE loans (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  lender         TEXT,
  monthly_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (monthly_amount >= 0),
  start_date     DATE NOT NULL,
  end_date       DATE,
  note           TEXT,
  deleted        BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced         BOOLEAN NOT NULL DEFAULT TRUE
);


-- ── 2. updated_at triggers (BEFORE INSERT OR UPDATE — v3 + v8) ───────────────
CREATE TRIGGER products_updated_at             BEFORE INSERT OR UPDATE ON products             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER customers_updated_at            BEFORE INSERT OR UPDATE ON customers            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER suppliers_updated_at            BEFORE INSERT OR UPDATE ON suppliers            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER sales_updated_at                BEFORE INSERT OR UPDATE ON sales                FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER purchases_updated_at            BEFORE INSERT OR UPDATE ON purchases            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER expenses_updated_at             BEFORE INSERT OR UPDATE ON expenses             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER payments_updated_at             BEFORE INSERT OR UPDATE ON payments             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER quotations_updated_at           BEFORE INSERT OR UPDATE ON quotations           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER returns_updated_at              BEFORE INSERT OR UPDATE ON returns              FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER stock_movements_updated_at      BEFORE INSERT OR UPDATE ON stock_movements      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER supplier_tabs_updated_at        BEFORE INSERT OR UPDATE ON supplier_tabs        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER fixed_expense_config_updated_at BEFORE INSERT OR UPDATE ON fixed_expense_config FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER loans_updated_at                BEFORE INSERT OR UPDATE ON loans                FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ── 3. Indexes ───────────────────────────────────────────────────────────────
-- Pull query ("everything updated since X")
CREATE INDEX ON products    (updated_at);
CREATE INDEX ON customers   (updated_at);
CREATE INDEX ON suppliers   (updated_at);
CREATE INDEX ON sales       (updated_at);
CREATE INDEX ON purchases   (updated_at);
CREATE INDEX ON expenses    (updated_at);
CREATE INDEX ON payments    (updated_at);
CREATE INDEX idx_quotations_updated_at           ON quotations           (updated_at);
CREATE INDEX idx_returns_updated_at              ON returns              (updated_at);
CREATE INDEX idx_stock_mov_updated               ON stock_movements      (updated_at);
CREATE INDEX idx_supplier_tabs_updated           ON supplier_tabs        (updated_at);
CREATE INDEX idx_fixed_expense_config_updated    ON fixed_expense_config (updated_at);
CREATE INDEX idx_loans_updated                   ON loans                (updated_at);

-- Foreign keys (Postgres does not index them automatically)
CREATE INDEX ON products       (supplier_id);
CREATE INDEX ON sales          (customer_id);
CREATE INDEX ON sale_items     (sale_id);
CREATE INDEX ON sale_items     (product_id);
CREATE INDEX ON purchases      (supplier_id);
CREATE INDEX ON purchase_items (purchase_id);
CREATE INDEX ON purchase_items (product_id);
CREATE INDEX ON payments       (related_sale_id);
CREATE INDEX ON payments       (related_purchase_id);
CREATE INDEX idx_payments_supplier     ON payments (supplier_id);
CREATE INDEX idx_payments_customer     ON payments (customer_id);
CREATE INDEX idx_quotations_customer   ON quotations (customer_id);
CREATE INDEX idx_quotations_status     ON quotations (status);
CREATE INDEX idx_quotation_items_qid   ON quotation_items (quotation_id);
CREATE INDEX idx_quotation_items_pid   ON quotation_items (product_id);
CREATE INDEX idx_returns_sale          ON returns (original_sale_id);
CREATE INDEX idx_return_items_rid      ON return_items (return_id);
CREATE INDEX idx_return_items_pid      ON return_items (product_id);
CREATE INDEX idx_stock_mov_product     ON stock_movements (product_id);
CREATE INDEX idx_stock_mov_created     ON stock_movements (created_at);
CREATE INDEX idx_stock_mov_reference   ON stock_movements (reference_id);
CREATE INDEX idx_supplier_tabs_supplier ON supplier_tabs (supplier_id);
CREATE INDEX idx_supplier_tabs_status  ON supplier_tabs (status);

-- Catalogue / reporting lookups
CREATE INDEX idx_sales_voided      ON sales (voided);
CREATE INDEX idx_products_active   ON products (active);
CREATE INDEX idx_products_oem      ON products (oem_number);
CREATE INDEX idx_products_sku      ON products (sku);       -- v7


-- ── 4. Row-level security: signed-in users only, on every table ──────────────
ALTER TABLE suppliers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE products             ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales                ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items           ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases            ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses             ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotations           ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotation_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE returns              ENABLE ROW LEVEL SECURITY;
ALTER TABLE return_items         ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements      ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_tabs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixed_expense_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans                ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner full access" ON suppliers            FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON customers            FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON products             FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON sales                FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON sale_items           FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON purchases            FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON purchase_items       FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON expenses             FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON payments             FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON quotations           FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON quotation_items      FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON returns              FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON return_items         FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON stock_movements      FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON supplier_tabs        FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON fixed_expense_config FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "owner full access" ON loans                FOR ALL USING (auth.role() = 'authenticated');

-- ── 6. Table privileges for logged-in users ──────────────────────────────────
-- Row-level security decides WHICH rows; these grants let the "authenticated"
-- role touch the tables at all. GRANT is idempotent (safe to run again).
GRANT SELECT, INSERT, UPDATE, DELETE ON loans                TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON fixed_expense_config TO authenticated;
