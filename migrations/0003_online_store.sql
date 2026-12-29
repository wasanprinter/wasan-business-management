PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO store_settings(key,value) VALUES
 ('store_name','WASAN PRINTER'),
 ('promptpay_id',''),
 ('promptpay_type','mobile'),
 ('shipping_fee_satang','5000'),
 ('free_shipping_min_satang','100000'),
 ('phone',''),
 ('line_id','');
CREATE TABLE IF NOT EXISTS store_product_meta (
  product_id TEXT PRIMARY KEY REFERENCES products(id),
  category TEXT NOT NULL DEFAULT 'อื่น ๆ',
  image_url TEXT,
  description TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK(is_featured IN(0,1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS store_orders (
  id TEXT PRIMARY KEY,
  order_no TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  customer_note TEXT,
  subtotal_satang INTEGER NOT NULL,
  shipping_fee_satang INTEGER NOT NULL DEFAULT 0,
  total_satang INTEGER NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN('pending','slip_uploaded','verified','rejected','refunded')),
  order_status TEXT NOT NULL DEFAULT 'pending_payment' CHECK(order_status IN('pending_payment','paid','processing','shipped','completed','cancelled')),
  tracking_no TEXT,
  sale_id TEXT REFERENCES sales(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS store_order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES store_orders(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  sku_snapshot TEXT NOT NULL,
  name_snapshot TEXT NOT NULL,
  quantity REAL NOT NULL CHECK(quantity>0),
  unit_price_satang INTEGER NOT NULL,
  line_total_satang INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS store_payment_slips (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES store_orders(id),
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_data TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK(review_status IN('pending','approved','rejected')),
  review_note TEXT
);
CREATE INDEX IF NOT EXISTS idx_store_orders_created ON store_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_store_orders_status ON store_orders(order_status,payment_status);
CREATE INDEX IF NOT EXISTS idx_store_order_items_order ON store_order_items(order_id);
