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
`;
