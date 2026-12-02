# สถาปัตยกรรมระบบและแบบร่างฐานข้อมูล (Architecture & Data Model)

**สถานะเอกสาร:** Phase 0 Draft — รอผลยืนยันการตัดสินใจของเจ้าของแบรนด์ (D-01 ถึง D-05) และการทดสอบ Next.js Runtime Spike หลังติดตั้ง Node.js

---

## 1. ตัวเลือกสถาปัตยกรรม (Proposed & Alternatives)

### ตัวเลือก A — Cloudflare Native (ข้อเสนอหลักจาก PRD)
- **Frontend / App:** Next.js (App Router, TypeScript) + Tailwind CSS + Zod
- **Compute Runtime:** Cloudflare Workers Free ผ่าน `@opennextjs/cloudflare` (โดเมนฟรี `*.workers.dev`)
- **Database:** Cloudflare D1 Free (Serverless SQLite + Drizzle ORM Migrations)
- **Storage:** Cloudflare R2 Free (รูปสินค้าสาธารณะ + สลิปส่วนตัวผ่าน Worker Auth) — **ข้อควรระวัง: ต้องผูกบัตรเครดิตและคิดเงินตามจริงหากเกินโควต้า**
- **CI/Repo:** GitHub Free Private Repo + GitHub Actions

### ตัวเลือก B — Zero-Card Alternative (ไม่ต้องผูกบัตรเครดิตเลย)
- **B1 (Hybrid Zero-Card):** Cloudflare Workers Free + Cloudflare D1 Free + **Supabase Free Storage** (1 GB, Private Bucket ผ่าน RLS/Signed URL, ไม่ต้องผูกบัตร; มีข้อจำกัด Egress 5 GB/เดือน และหยุดพักหากไม่ใช้งาน 7 วัน)
- **B2 (Netlify + Supabase):** **Netlify Free** (`*.netlify.app`) + **Supabase Free** (PostgreSQL 500 MB + Auth 50k MAU + Storage 1 GB) — ไม่มีข้อจำกัด CPU 10 ms ของ Workers Free สำหรับ Next.js SSR และได้ PostgreSQL ACID เต็มรูปแบบ

### ตัวเลือก C — Edge-Native Fallback
- หาก Next.js + `@opennextjs/cloudflare` ใช้ CPU เกินเพดาน **10 ms/request** บน Cloudflare Workers Free ในช่วง Spike ให้เปลี่ยนชั้นเว็บเป็น **Astro SSR + React** หรือ **Hono + React** บน Workers Free + D1

> **ตัวเลือกที่คัดออก:** **Vercel Hobby** ไม่อนุญาตให้ใช้งานเชิงพาณิชย์ตามข้อกำหนดการใช้งานของ Vercel

---

## 2. แผนภาพสถาปัตยกรรมและเส้นทางออเดอร์

```mermaid
flowchart LR
    U["ลูกค้า / แอดมิน (Mobile & Desktop)"] --> W["Web App & Server Actions\n(Next.js / Edge Runtime)"]
    W -->|"Atomic SQL / RBAC / Audit"| DB["Managed Relational DB\n(Cloudflare D1 หรือ Supabase Postgres)"]
    W -->|"Public Product Images"| PUB["Public Media Storage"]
    W -->|"Authenticated Private Stream"| PRIV["Private Slip Storage\n(Magic-byte & Size Validated)"]
```

```mermaid
flowchart LR
    A["สร้างออเดอร์ (Guest Checkout)\nAtomic Stock Reserve"] --> B["Payment: awaiting_payment\nFulfilment: unfulfilled"]
    B -->|"ลูกค้าอัปโหลดสลิป"| C["Payment: payment_review\n(ยังไม่ถือว่าชำระเงินแล้ว)"]
    B -->|"เกินเวลาจองสต็อก"| X["คืนสต็อกอัตโนมัติ\nFulfilment: cancelled"]
    C -->|"แอดมินตรวจยอดธนาคารจริง"| D["Payment: paid\n(บันทึก Audit Log)"]
    C -->|"ยอดไม่ตรง / สลิปไม่ชัด"| E["Payment: rejected หรือ needs_review"]
    D --> F["Fulfilment: processing -> shipped (+Tracking) -> completed"]
```

---

## 3. โครงสร้างหน้าเว็บ (Sitemap — `/th/...` และ `/en/...`)

- **หน้าร้าน (Public):** `/` (Home), `/shop`, `/collections/[slug]`, `/products/[slug]`, `/cart`, `/checkout`, `/order/[ref]` (Token-protected lookup + slip upload), `/policies/[privacy|terms|shipping|returns|preorder]`, `/account` *(P1 / Phase 5)*
- **แอดมิน (Protected):** `/admin` (Operational Overview), `/admin/products`, `/admin/orders`, `/admin/settings`, `/admin/users` *(RBAC foundation)*

---

## 4. แบบร่างโครงสร้างฐานข้อมูล (Relational Data Model)

หลักการสำคัญ:
- เก็บจำนวนเงินทั้งหมดเป็นจำนวนเต็มหน่วย **สตางค์ (`*_satang INTEGER`)** ห้ามใช้ Floating-point
- บังคับ `CHECK` constraint ป้องกันสต็อกติดลบและป้องกัน `reserved_qty > ready_stock_qty`
- แยก `payment_status` และ `fulfilment_status` ออกจากกันอย่างชัดเจน
- เก็บ Snapshot ชื่อสินค้า/SKU/ตัวเลือก/ราคา/ประเภทจัดส่ง ลงใน `order_items` ณ เวลาสั่งซื้อ

```sql
-- 1. Products & Variants
CREATE TABLE products (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title_th TEXT NOT NULL,
    title_en TEXT NOT NULL,
    description_th TEXT NOT NULL,
    description_en TEXT NOT NULL,
    category_slug TEXT,
    collection_slug TEXT,
    size_guide_th TEXT,
    size_guide_en TEXT,
    seo_title_th TEXT,
    seo_title_en TEXT,
    seo_desc_th TEXT,
    seo_desc_en TEXT,
    status TEXT NOT NULL CHECK (status IN ('draft','active','archived','sold_out')),
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE product_variants (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id),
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
    preorder_eta_th TEXT,
    preorder_eta_en TEXT,
    preorder_terms_th TEXT,
    preorder_terms_en TEXT,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE product_images (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id),
    variant_id TEXT REFERENCES product_variants(id),
    storage_key TEXT NOT NULL,
    alt_th TEXT NOT NULL,
    alt_en TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

-- 2. Orders, Snapshots, Payments & Shipments
CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    order_ref TEXT NOT NULL UNIQUE,
    guest_token_hash TEXT NOT NULL,
    customer_id TEXT, -- FK เชื่อม customers ใน Phase 5
    idempotency_key TEXT NOT NULL UNIQUE,
    locale TEXT NOT NULL CHECK (locale IN ('th','en')),
    payment_status TEXT NOT NULL CHECK (payment_status IN ('awaiting_payment','payment_review','paid','rejected','needs_review','refunded')),
    fulfilment_status TEXT NOT NULL CHECK (fulfilment_status IN ('unfulfilled','processing','partially_fulfilled','shipped','completed','cancelled')),
    subtotal_satang INTEGER NOT NULL CHECK (subtotal_satang >= 0),
    shipping_satang INTEGER NOT NULL CHECK (shipping_satang >= 0),
    discount_satang INTEGER NOT NULL DEFAULT 0 CHECK (discount_satang >= 0),
    grand_total_satang INTEGER NOT NULL CHECK (grand_total_satang = subtotal_satang + shipping_satang - discount_satang),
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    shipping_address_line TEXT NOT NULL,
    subdistrict TEXT NOT NULL,
    district TEXT NOT NULL,
    province TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    delivery_note TEXT,
    order_note TEXT,
    reservation_expires_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id),
    product_id TEXT NOT NULL REFERENCES products(id),
    variant_id TEXT NOT NULL REFERENCES product_variants(id),
    product_title_th TEXT NOT NULL,
    product_title_en TEXT NOT NULL,
    sku TEXT NOT NULL,
    variant_label_th TEXT NOT NULL,
    variant_label_en TEXT NOT NULL,
    fulfilment_type TEXT NOT NULL CHECK (fulfilment_type IN ('ready_to_ship','pre_order')),
    preorder_eta_snapshot_th TEXT,
    preorder_eta_snapshot_en TEXT,
    unit_price_satang INTEGER NOT NULL CHECK (unit_price_satang > 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    line_total_satang INTEGER NOT NULL CHECK (line_total_satang = unit_price_satang * quantity)
);

CREATE TABLE payment_submissions (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id),
    storage_key TEXT NOT NULL, -- Private bucket key only
    mime_type TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
    submitted_amount_satang INTEGER,
    transferred_at TEXT,
    review_status TEXT NOT NULL CHECK (review_status IN ('pending','approved','rejected','needs_review')),
    reviewed_by_admin_id TEXT REFERENCES admin_users(id),
    reviewed_at TEXT,
    review_note TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE shipments (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id),
    carrier_name TEXT NOT NULL,
    tracking_number TEXT NOT NULL,
    shipped_at TEXT NOT NULL,
    notes TEXT,
    created_by_admin_id TEXT NOT NULL REFERENCES admin_users(id),
    created_at TEXT NOT NULL
);

-- 3. Admin RBAC, Audit Logs & Store Settings
CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE, -- owner, store_manager, order_fulfilment, catalogue_editor
    name TEXT NOT NULL
);

CREATE TABLE role_permissions (
    role_id TEXT NOT NULL REFERENCES roles(id),
    permission_code TEXT NOT NULL,
    PRIMARY KEY (role_id, permission_code)
);

CREATE TABLE admin_users (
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

CREATE TABLE audit_logs (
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

CREATE TABLE store_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_by_admin_id TEXT REFERENCES admin_users(id),
    updated_at TEXT NOT NULL
);
```

## 5. แนวทาง Provider Abstraction

เพื่อลดความเสี่ยงหากต้องย้ายผู้ให้บริการในอนาคต (เช่น จาก Supabase Storage ไป R2 หรือเปลี่ยนผู้ให้บริการส่งอีเมล) จะสร้าง Interface แยกชัดเจนสำหรับ:
- `MediaStorageProvider` (`putPublicImage`, `putPrivateSlip`, `getPrivateSlipStream`, `deleteObject`)
- `EmailProvider` (เปิดใช้งานเฉพาะเมื่อมีแนวทาง 0 บาทที่ตรวจสอบแล้วใน Phase 5+)
