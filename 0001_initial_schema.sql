PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO app_settings(key,value) VALUES
 ('default_language','th'),('currency','THB'),('business_vat_status','non_vat'),
 ('cost_method','weighted_average'),('allow_negative_stock','1'),('receipt_tax_invoice_enabled','0');

CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 display_name TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN(0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS customers (
 id TEXT PRIMARY KEY, customer_code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT, email TEXT,
 address TEXT, tax_id TEXT, default_credit_days INTEGER NOT NULL DEFAULT 0 CHECK(default_credit_days>=0),
 credit_limit_satang INTEGER, notes TEXT, is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN(0,1)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY, sku TEXT NOT NULL UNIQUE, barcode TEXT, name_th TEXT NOT NULL, name_en TEXT,
 item_type TEXT NOT NULL CHECK(item_type IN('product','service')), unit_name_th TEXT NOT NULL DEFAULT 'ชิ้น',
 unit_name_en TEXT NOT NULL DEFAULT 'pcs', selling_price_satang INTEGER NOT NULL DEFAULT 0 CHECK(selling_price_satang>=0),
 average_cost_satang INTEGER NOT NULL DEFAULT 0 CHECK(average_cost_satang>=0),
 has_cost_history INTEGER NOT NULL DEFAULT 0 CHECK(has_cost_history IN(0,1)), stock_quantity REAL NOT NULL DEFAULT 0,
 track_stock INTEGER NOT NULL DEFAULT 1 CHECK(track_stock IN(0,1)), is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN(0,1)),
 notes TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(item_type!='service' OR track_stock=0)
);
CREATE TABLE IF NOT EXISTS customer_price_lists (
 id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES customers(id), product_id TEXT NOT NULL REFERENCES products(id),
 price_satang INTEGER NOT NULL CHECK(price_satang>=0), valid_from TEXT, valid_until TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(customer_id,product_id,valid_from)
);
CREATE TABLE IF NOT EXISTS stock_movements (
 id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id),
 movement_type TEXT NOT NULL CHECK(movement_type IN('opening','purchase','sale','sale_return','purchase_return','adjustment','manual')),
 quantity_change REAL NOT NULL, unit_cost_satang INTEGER NOT NULL DEFAULT 0 CHECK(unit_cost_satang>=0),
 total_cost_satang INTEGER NOT NULL DEFAULT 0, reference_type TEXT, reference_id TEXT, note TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sales (
 id TEXT PRIMARY KEY, receipt_no TEXT NOT NULL UNIQUE, customer_id TEXT REFERENCES customers(id), sale_date TEXT NOT NULL,
 due_date TEXT, credit_days INTEGER NOT NULL DEFAULT 0 CHECK(credit_days>=0),
 payment_terms TEXT NOT NULL DEFAULT 'cash' CHECK(payment_terms IN('cash','credit','partial')),
 subtotal_satang INTEGER NOT NULL DEFAULT 0, discount_satang INTEGER NOT NULL DEFAULT 0,
 total_satang INTEGER NOT NULL DEFAULT 0, cost_total_satang INTEGER NOT NULL DEFAULT 0,
 gross_profit_satang INTEGER NOT NULL DEFAULT 0, paid_total_satang INTEGER NOT NULL DEFAULT 0,
 balance_due_satang INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'completed' CHECK(status IN('draft','completed','cancelled','returned')),
 note TEXT, created_by TEXT REFERENCES users(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sale_items (
 id TEXT PRIMARY KEY, sale_id TEXT NOT NULL REFERENCES sales(id), product_id TEXT NOT NULL REFERENCES products(id),
 item_name_snapshot TEXT NOT NULL, item_type_snapshot TEXT NOT NULL CHECK(item_type_snapshot IN('product','service')),
 quantity REAL NOT NULL CHECK(quantity>0), unit_price_satang INTEGER NOT NULL CHECK(unit_price_satang>=0),
 discount_satang INTEGER NOT NULL DEFAULT 0, line_total_satang INTEGER NOT NULL,
 unit_cost_snapshot_satang INTEGER NOT NULL DEFAULT 0, line_cost_snapshot_satang INTEGER NOT NULL DEFAULT 0,
 gross_profit_snapshot_satang INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS cash_accounts (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, account_type TEXT NOT NULL CHECK(account_type IN('cash','bank','other')),
 opening_balance_satang INTEGER NOT NULL DEFAULT 0, current_balance_satang INTEGER NOT NULL DEFAULT 0,
 is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN(0,1)), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS payments (
 id TEXT PRIMARY KEY, sale_id TEXT NOT NULL REFERENCES sales(id), cash_account_id TEXT NOT NULL REFERENCES cash_accounts(id),
 payment_date TEXT NOT NULL, amount_satang INTEGER NOT NULL CHECK(amount_satang>0),
 payment_method TEXT NOT NULL CHECK(payment_method IN('cash','bank_transfer','card','other')),
 reference_no TEXT, note TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS expenses (
 id TEXT PRIMARY KEY, expense_no TEXT NOT NULL UNIQUE, expense_date TEXT NOT NULL, category TEXT NOT NULL,
 description TEXT NOT NULL, vendor_name TEXT, amount_satang INTEGER NOT NULL CHECK(amount_satang>=0),
 payment_account_id TEXT REFERENCES cash_accounts(id),
 expense_class TEXT NOT NULL DEFAULT 'operating' CHECK(expense_class IN('operating','inventory_purchase','asset','other')),
 status TEXT NOT NULL DEFAULT 'paid' CHECK(status IN('draft','paid','unpaid','cancelled')),
 note TEXT, created_by TEXT REFERENCES users(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS expense_certificates (
 id TEXT PRIMARY KEY, certificate_no TEXT NOT NULL UNIQUE, expense_id TEXT NOT NULL UNIQUE REFERENCES expenses(id),
 issued_date TEXT NOT NULL, payee_name TEXT NOT NULL, payee_address TEXT, payee_id_reference TEXT,
 purpose TEXT NOT NULL, amount_satang INTEGER NOT NULL CHECK(amount_satang>=0), evidence_note TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS other_income (
 id TEXT PRIMARY KEY, income_no TEXT NOT NULL UNIQUE, income_date TEXT NOT NULL, category TEXT NOT NULL,
 description TEXT NOT NULL, amount_satang INTEGER NOT NULL CHECK(amount_satang>=0),
 received_account_id TEXT REFERENCES cash_accounts(id), note TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), action TEXT NOT NULL, entity_type TEXT NOT NULL,
 entity_id TEXT NOT NULL, before_json TEXT, after_json TEXT, reason TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS idx_products_name_th ON products(name_th);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_customer_prices_lookup ON customer_price_lists(customer_id,product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date ON stock_movements(product_id,created_at);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_customer_date ON sales(customer_id,sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_due_date ON sales(due_date,status);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product ON sale_items(product_id);
CREATE INDEX IF NOT EXISTS idx_payments_sale_date ON payments(sale_id,payment_date);
CREATE INDEX IF NOT EXISTS idx_expenses_date_category ON expenses(expense_date,category);
CREATE INDEX IF NOT EXISTS idx_income_date ON other_income(income_date);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type,entity_id,created_at);
