/**
 * Bundled SQL schema (exact mirror of db/migrations/0001_initial_catalogue.sql)
 * so Next.js standalone and Cloudflare Workers never depend on runtime fs.readFileSync.
 */
export const INITIAL_CATALOGUE_SQL = `
CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title_th TEXT NOT NULL,
    title_en TEXT NOT NULL,
    description_th TEXT NOT NULL,
    description_en TEXT NOT NULL,
    category_slug TEXT NOT NULL,
    collection_slug TEXT NOT NULL DEFAULT 'drop-01',
    size_guide_th TEXT NOT NULL DEFAULT '',
    size_guide_en TEXT NOT NULL DEFAULT '',
    seo_title_th TEXT NOT NULL DEFAULT '',
    seo_title_en TEXT NOT NULL DEFAULT '',
    seo_desc_th TEXT NOT NULL DEFAULT '',
    seo_desc_en TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('draft','active','archived','sold_out')),
    is_synthetic INTEGER NOT NULL DEFAULT 0 CHECK (is_synthetic IN (0,1)),
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_slug);
CREATE INDEX IF NOT EXISTS idx_products_collection ON products(collection_slug);

CREATE TABLE IF NOT EXISTS product_variants (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    sku TEXT NOT NULL UNIQUE,
    color_th TEXT NOT NULL,
    color_en TEXT NOT NULL,
    size TEXT NOT NULL,
    price_satang INTEGER NOT NULL CHECK (price_satang > 0),
    compare_at_satang INTEGER CHECK (compare_at_satang IS NULL OR compare_at_satang >= price_satang),
    ready_stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (ready_stock_qty >= 0),
    reserved_qty INTEGER NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0 AND reserved_qty <= ready_stock_qty),
    preorder_enabled INTEGER NOT NULL DEFAULT 0 CHECK (preorder_enabled IN (0,1)),
    preorder_cap_qty INTEGER CHECK (preorder_cap_qty IS NULL OR preorder_cap_qty >= 0),
    preorder_ordered_qty INTEGER NOT NULL DEFAULT 0 CHECK (preorder_ordered_qty >= 0),
    preorder_eta_th TEXT NOT NULL DEFAULT '',
    preorder_eta_en TEXT NOT NULL DEFAULT '',
    preorder_terms_th TEXT NOT NULL DEFAULT '',
    preorder_terms_en TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);

CREATE TABLE IF NOT EXISTS product_images (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
    storage_key TEXT NOT NULL,
    alt_th TEXT NOT NULL,
    alt_en TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id, sort_order);

CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_code TEXT NOT NULL,
    PRIMARY KEY (role_id, permission_code)
);

CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    role_id TEXT NOT NULL REFERENCES roles(id),
    password_hash TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    last_login_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY,
    admin_user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_type TEXT NOT NULL CHECK (actor_type IN ('admin','system','customer')),
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    before_json TEXT,
    after_json TEXT,
    ip_hash TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS store_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_by_admin_id TEXT REFERENCES admin_users(id),
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    last_login_at TEXT,
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_ref TEXT NOT NULL UNIQUE,
    guest_token_hash TEXT NOT NULL,
    customer_id TEXT REFERENCES customers(id),
    idempotency_key TEXT NOT NULL UNIQUE,
    locale TEXT NOT NULL CHECK (locale IN ('th','en')),
    payment_status TEXT NOT NULL CHECK (payment_status IN ('awaiting_payment','payment_review','paid','rejected','needs_review','refunded')),
    fulfilment_status TEXT NOT NULL CHECK (fulfilment_status IN ('unfulfilled','processing','partially_fulfilled','shipped','completed','cancelled')),
    is_mixed_cart INTEGER NOT NULL DEFAULT 0 CHECK (is_mixed_cart IN (0,1)),
    mixed_cart_policy TEXT NOT NULL DEFAULT 'ship_together',
    subtotal_satang INTEGER NOT NULL CHECK (subtotal_satang >= 0),
    shipping_satang INTEGER NOT NULL CHECK (shipping_satang >= 0),
    discount_satang INTEGER NOT NULL DEFAULT 0 CHECK (discount_satang >= 0),
    grand_total_satang INTEGER NOT NULL CHECK (grand_total_satang = subtotal_satang + shipping_satang - discount_satang),
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT NOT NULL DEFAULT '',
    shipping_address_line TEXT NOT NULL,
    subdistrict TEXT NOT NULL,
    district TEXT NOT NULL,
    province TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    delivery_note TEXT NOT NULL DEFAULT '',
    order_note TEXT NOT NULL DEFAULT '',
    reservation_expires_at TEXT,
    is_synthetic_test INTEGER NOT NULL DEFAULT 1 CHECK (is_synthetic_test IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_ref ON orders(order_ref);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_expiry ON orders(payment_status, fulfilment_status, reservation_expires_at);

CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    variant_id TEXT NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    product_title_th TEXT NOT NULL,
    product_title_en TEXT NOT NULL,
    sku TEXT NOT NULL,
    variant_label_th TEXT NOT NULL,
    variant_label_en TEXT NOT NULL,
    fulfilment_type TEXT NOT NULL CHECK (fulfilment_type IN ('ready_to_ship','pre_order')),
    preorder_eta_snapshot_th TEXT NOT NULL DEFAULT '',
    preorder_eta_snapshot_en TEXT NOT NULL DEFAULT '',
    unit_price_satang INTEGER NOT NULL CHECK (unit_price_satang > 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    line_total_satang INTEGER NOT NULL CHECK (line_total_satang = unit_price_satang * quantity)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS payment_submissions (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    storage_key TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp')),
    file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 5242880),
    transferred_at_note TEXT NOT NULL DEFAULT '',
    review_status TEXT NOT NULL CHECK (review_status IN ('pending','approved','rejected','needs_review')),
    reviewed_by_admin_id TEXT REFERENCES admin_users(id),
    reviewed_at TEXT,
    review_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_submissions_order ON payment_submissions(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS shipments (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    carrier_name TEXT NOT NULL,
    tracking_number TEXT NOT NULL,
    shipped_at TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_by_admin_id TEXT NOT NULL REFERENCES admin_users(id),
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS customer_sessions (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_token ON customer_sessions(token_hash);

CREATE TABLE IF NOT EXISTS customer_addresses (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    label TEXT NOT NULL DEFAULT 'Home',
    recipient_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address_line TEXT NOT NULL,
    subdistrict TEXT NOT NULL,
    district TEXT NOT NULL,
    province TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON customer_addresses(customer_id);

CREATE TABLE IF NOT EXISTS customer_password_resets (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    created_by_admin_id TEXT REFERENCES admin_users(id),
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_resets_token ON customer_password_resets(token_hash);
`;
