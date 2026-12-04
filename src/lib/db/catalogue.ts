import { getDb, queryInChunks, type DbAdapter, type SqlValue } from "@/lib/db/adapter";
import { generateRandomHex, recordAuditLog } from "@/lib/auth/admin-auth";

export interface ProductRow {
  id: string;
  slug: string;
  title_th: string;
  title_en: string;
  description_th: string;
  description_en: string;
  category_slug: string;
  collection_slug: string;
  size_guide_th: string;
  size_guide_en: string;
  seo_title_th: string;
  seo_title_en: string;
  seo_desc_th: string;
  seo_desc_en: string;
  status: "draft" | "active" | "archived" | "sold_out";
  is_synthetic: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  color_th: string;
  color_en: string;
  size: string;
  price_satang: number;
  compare_at_satang: number | null;
  ready_stock_qty: number;
  reserved_qty: number;
  preorder_enabled: number;
  preorder_cap_qty: number | null;
  preorder_ordered_qty: number;
  preorder_eta_th: string;
  preorder_eta_en: string;
  preorder_terms_th: string;
  preorder_terms_en: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  storage_key: string;
  alt_th: string;
  alt_en: string;
  sort_order: number;
  created_at: string;
}

export type ProductAvailabilityBadge = "ready_to_ship" | "pre_order" | "mixed" | "sold_out";

export interface ProductWithDetails extends ProductRow {
  variants: ProductVariantRow[];
  images: ProductImageRow[];
  minPriceSatang: number;
  maxPriceSatang: number;
  availability: ProductAvailabilityBadge;
  primaryPreorderEtaTh: string;
  primaryPreorderEtaEn: string;
}

export function computeVariantAvailableReady(v: ProductVariantRow): number {
  return Math.max(0, v.ready_stock_qty - v.reserved_qty);
}

export function isVariantPreorderAvailable(v: ProductVariantRow): boolean {
  if (v.is_active !== 1 || v.preorder_enabled !== 1) return false;
  if (v.preorder_cap_qty === null) return true;
  return v.preorder_cap_qty - v.preorder_ordered_qty > 0;
}

export function computeProductAvailability(
  product: ProductRow,
  variants: ProductVariantRow[]
): ProductAvailabilityBadge {
  if (product.status === "sold_out") return "sold_out";
  const activeVariants = variants.filter((v) => v.is_active === 1);
  const hasReady = activeVariants.some((v) => computeVariantAvailableReady(v) > 0);
  const hasPreorder = activeVariants.some((v) => isVariantPreorderAvailable(v));

  if (hasReady && hasPreorder) return "mixed";
  if (hasReady) return "ready_to_ship";
  if (hasPreorder) return "pre_order";
  return "sold_out";
}

function hydrateProducts(
  products: ProductRow[],
  variants: ProductVariantRow[],
  images: ProductImageRow[]
): ProductWithDetails[] {
  const variantsByProduct = new Map<string, ProductVariantRow[]>();
  for (const v of variants) {
    const arr = variantsByProduct.get(v.product_id) ?? [];
    arr.push(v);
    variantsByProduct.set(v.product_id, arr);
  }
  const imagesByProduct = new Map<string, ProductImageRow[]>();
  for (const img of images) {
    const arr = imagesByProduct.get(img.product_id) ?? [];
    arr.push(img);
    imagesByProduct.set(img.product_id, arr);
  }

  return products.map((product) => {
    const pVariants = variantsByProduct.get(product.id) ?? [];
    const pImages = imagesByProduct.get(product.id) ?? [];
    const activeVariants = pVariants.filter((v) => v.is_active === 1);
    const pricedVariants = activeVariants.length > 0 ? activeVariants : pVariants;
    const prices = pricedVariants.map((v) => v.price_satang);
    const minPriceSatang = prices.length ? Math.min(...prices) : 0;
    const maxPriceSatang = prices.length ? Math.max(...prices) : 0;
    const preorderVariant = activeVariants.find((v) => v.preorder_enabled === 1);

    return {
      ...product,
      variants: pVariants,
      images: pImages,
      minPriceSatang,
      maxPriceSatang,
      availability: computeProductAvailability(product, pVariants),
      primaryPreorderEtaTh: preorderVariant?.preorder_eta_th ?? "",
      primaryPreorderEtaEn: preorderVariant?.preorder_eta_en ?? "",
    };
  });
}

export interface CatalogueFilter {
  search?: string;
  category?: string;
  collection?: string;
  availability?: "all" | "ready_to_ship" | "pre_order";
  sort?: "newest" | "price_asc" | "price_desc";
}

export async function listPublicProducts(
  filter: CatalogueFilter = {},
  dbArg?: DbAdapter
): Promise<ProductWithDetails[]> {
  const db = dbArg ?? (await getDb());
  const clauses: string[] = ["status IN ('active', 'sold_out')"];
  const params: SqlValue[] = [];

  if (filter.category && filter.category !== "all") {
    clauses.push("category_slug = ?");
    params.push(filter.category);
  }

  if (
    filter.collection &&
    filter.collection !== "all" &&
    filter.collection !== "new-arrivals" &&
    filter.collection !== "ready-to-ship" &&
    filter.collection !== "pre-order"
  ) {
    clauses.push("collection_slug = ?");
    params.push(filter.collection);
  }

  const products = await db.all<ProductRow>(
    `SELECT * FROM products WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC`,
    params
  );

  if (products.length === 0) return [];

  const ids = products.map((p) => p.id);
  const [variants, images] = await Promise.all([
    queryInChunks<ProductVariantRow>(
      db,
      ids,
      (ph) => `SELECT * FROM product_variants WHERE product_id IN (${ph}) ORDER BY created_at ASC`
    ),
    queryInChunks<ProductImageRow>(
      db,
      ids,
      (ph) => `SELECT * FROM product_images WHERE product_id IN (${ph}) ORDER BY sort_order ASC`
    ),
  ]);

  let hydrated = hydrateProducts(products, variants, images);

  // Filter by keyword (product TH/EN title, description, or variant SKU)
  if (filter.search?.trim()) {
    const q = filter.search.trim().toLowerCase();
    hydrated = hydrated.filter((p) => {
      const inProduct =
        p.title_en.toLowerCase().includes(q) ||
        p.title_th.toLowerCase().includes(q) ||
        p.description_en.toLowerCase().includes(q) ||
        p.description_th.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      const inSku = p.variants.some((v) => v.sku.toLowerCase().includes(q));
      return inProduct || inSku;
    });
  }

  // Availability filter (also respects virtual collections ready-to-ship / pre-order)
  const effectiveAvailability =
    filter.availability && filter.availability !== "all"
      ? filter.availability
      : filter.collection === "ready-to-ship"
        ? "ready_to_ship"
        : filter.collection === "pre-order"
          ? "pre_order"
          : "all";

  if (effectiveAvailability === "ready_to_ship") {
    hydrated = hydrated.filter(
      (p) => p.availability === "ready_to_ship" || p.availability === "mixed"
    );
  } else if (effectiveAvailability === "pre_order") {
    hydrated = hydrated.filter(
      (p) => p.availability === "pre_order" || p.availability === "mixed"
    );
  }

  if (filter.sort === "price_asc") {
    hydrated.sort((a, b) => a.minPriceSatang - b.minPriceSatang);
  } else if (filter.sort === "price_desc") {
    hydrated.sort((a, b) => b.minPriceSatang - a.minPriceSatang);
  }

  return hydrated;
}

export async function getPublicProductBySlug(
  slug: string,
  dbArg?: DbAdapter
): Promise<ProductWithDetails | null> {
  const db = dbArg ?? (await getDb());
  const product = await db.get<ProductRow>(
    "SELECT * FROM products WHERE slug = ? AND status IN ('active', 'sold_out')",
    [slug]
  );
  if (!product) return null;
  const [variants, images] = await Promise.all([
    db.all<ProductVariantRow>(
      "SELECT * FROM product_variants WHERE product_id = ? ORDER BY created_at ASC",
      [product.id]
    ),
    db.all<ProductImageRow>(
      "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC",
      [product.id]
    ),
  ]);
  return hydrateProducts([product], variants, images)[0] ?? null;
}

export async function listAdminProducts(dbArg?: DbAdapter): Promise<ProductWithDetails[]> {
  const db = dbArg ?? (await getDb());
  const products = await db.all<ProductRow>("SELECT * FROM products ORDER BY updated_at DESC");
  if (products.length === 0) return [];
  const [variants, images] = await Promise.all([
    db.all<ProductVariantRow>("SELECT * FROM product_variants ORDER BY created_at ASC"),
    db.all<ProductImageRow>("SELECT * FROM product_images ORDER BY sort_order ASC"),
  ]);
  return hydrateProducts(products, variants, images);
}

export async function getAdminProductById(
  id: string,
  dbArg?: DbAdapter
): Promise<ProductWithDetails | null> {
  const db = dbArg ?? (await getDb());
  const product = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", [id]);
  if (!product) return null;
  const [variants, images] = await Promise.all([
    db.all<ProductVariantRow>(
      "SELECT * FROM product_variants WHERE product_id = ? ORDER BY created_at ASC",
      [product.id]
    ),
    db.all<ProductImageRow>(
      "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC",
      [product.id]
    ),
  ]);
  return hydrateProducts([product], variants, images)[0] ?? null;
}

export async function createProductAdmin(
  adminId: string,
  data: Omit<ProductRow, "id" | "is_synthetic" | "archived_at" | "created_at" | "updated_at">,
  dbArg?: DbAdapter
): Promise<string> {
  const db = dbArg ?? (await getDb());
  const id = `prod-${generateRandomHex(6)}`;
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO products (
      id, slug, title_th, title_en, description_th, description_en,
      category_slug, collection_slug, size_guide_th, size_guide_en,
      seo_title_th, seo_title_en, seo_desc_th, seo_desc_en,
      status, is_synthetic, archived_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`,
    [
      id,
      data.slug,
      data.title_th,
      data.title_en,
      data.description_th,
      data.description_en,
      data.category_slug,
      data.collection_slug,
      data.size_guide_th,
      data.size_guide_en,
      data.seo_title_th,
      data.seo_title_en,
      data.seo_desc_th,
      data.seo_desc_en,
      data.status,
      now,
      now,
    ]
  );

  // Add default studio placeholder image so product cards render cleanly until real media is uploaded
  await db.run(
    `INSERT INTO product_images (id, product_id, variant_id, storage_key, alt_th, alt_en, sort_order, created_at)
     VALUES (?, ?, NULL, ?, ?, ?, 0, ?)`,
    [
      `img-${generateRandomHex(6)}`,
      id,
      "/placeholders/studio-front-dark.svg",
      `${data.title_th} (ภาพตัวอย่าง)`,
      `${data.title_en} (Placeholder)`,
      now,
    ]
  );

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "PRODUCT_CREATED",
      entityType: "product",
      entityId: id,
      afterJson: JSON.stringify({ slug: data.slug, status: data.status }),
    },
    db
  );
  return id;
}

export async function updateProductAdmin(
  adminId: string,
  productId: string,
  data: Omit<
    ProductRow,
    | "id"
    | "is_synthetic"
    | "archived_at"
    | "created_at"
    | "updated_at"
    | "seo_title_th"
    | "seo_title_en"
    | "seo_desc_th"
    | "seo_desc_en"
  > & {
    seo_title_th?: string;
    seo_title_en?: string;
    seo_desc_th?: string;
    seo_desc_en?: string;
  },
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  const before = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", [productId]);
  if (!before) throw new Error("Product not found");

  const now = new Date().toISOString();
  const archivedAt = data.status === "archived" ? before.archived_at ?? now : null;
  await db.run(
    `UPDATE products SET
      slug = ?, title_th = ?, title_en = ?, description_th = ?, description_en = ?,
      category_slug = ?, collection_slug = ?, size_guide_th = ?, size_guide_en = ?,
      seo_title_th = ?, seo_title_en = ?, seo_desc_th = ?, seo_desc_en = ?,
      status = ?, archived_at = ?, updated_at = ?
     WHERE id = ?`,
    [
      data.slug,
      data.title_th,
      data.title_en,
      data.description_th,
      data.description_en,
      data.category_slug,
      data.collection_slug,
      data.size_guide_th,
      data.size_guide_en,
      data.seo_title_th ?? before.seo_title_th,
      data.seo_title_en ?? before.seo_title_en,
      data.seo_desc_th ?? before.seo_desc_th,
      data.seo_desc_en ?? before.seo_desc_en,
      data.status,
      archivedAt,
      now,
      productId,
    ]
  );

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "PRODUCT_UPDATED",
      entityType: "product",
      entityId: productId,
      beforeJson: JSON.stringify({ slug: before.slug, status: before.status }),
      afterJson: JSON.stringify({ slug: data.slug, status: data.status }),
    },
    db
  );
}

export async function archiveProductAdmin(
  adminId: string,
  productId: string,
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  const before = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", [productId]);
  if (!before) throw new Error("Product not found");
  const now = new Date().toISOString();
  await db.run(
    "UPDATE products SET status = 'archived', archived_at = ?, updated_at = ? WHERE id = ?",
    [now, now, productId]
  );
  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "PRODUCT_ARCHIVED",
      entityType: "product",
      entityId: productId,
      beforeJson: JSON.stringify({ status: before.status }),
      afterJson: JSON.stringify({ status: "archived", archived_at: now }),
    },
    db
  );
}

/**
 * Counts how many order_items reference each product (chunked safely for D1's 100-param limit).
 */
export async function getProductOrderCounts(
  productIds: string[],
  dbArg?: DbAdapter
): Promise<Record<string, number>> {
  const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
  if (uniqueIds.length === 0) return {};
  const db = dbArg ?? (await getDb());
  const rows = await queryInChunks<{ product_id: string; cnt: number }>(
    db,
    uniqueIds,
    (ph) =>
      `SELECT product_id, COUNT(*) AS cnt FROM order_items WHERE product_id IN (${ph}) GROUP BY product_id`
  );
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[row.product_id] = Number(row.cnt ?? 0);
  }
  return counts;
}

/**
 * Permanently deletes a product ONLY when it has zero order_items history and zero
 * active stock reservations / pre-order allocations. Database ON DELETE RESTRICT
 * foreign keys on order_items provide an additional atomic safeguard against races.
 */
export async function deleteProductPermanentlyAdmin(
  adminId: string,
  productId: string,
  dbArg?: DbAdapter
): Promise<{ deletedSlug: string; variantCount: number }> {
  const db = dbArg ?? (await getDb());

  return db.withTransaction(async (tx) => {
    const before = await tx.get<ProductRow>("SELECT * FROM products WHERE id = ?", [productId]);
    if (!before) throw new Error("Product not found");

    const orderRef = await tx.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM order_items
       WHERE product_id = ?
          OR variant_id IN (SELECT id FROM product_variants WHERE product_id = ?)`,
      [productId, productId]
    );
    if (Number(orderRef?.cnt ?? 0) > 0) {
      throw new Error(
        "Cannot permanently delete a product that has order history. Archive it instead."
      );
    }

    const activeAlloc = await tx.get<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM product_variants
       WHERE product_id = ? AND (reserved_qty > 0 OR preorder_ordered_qty > 0)`,
      [productId]
    );
    if (Number(activeAlloc?.cnt ?? 0) > 0) {
      throw new Error(
        "Cannot permanently delete a product with reserved or pre-ordered stock."
      );
    }

    const variantsCountRow = await tx.get<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM product_variants WHERE product_id = ?",
      [productId]
    );
    const variantCount = Number(variantsCountRow?.cnt ?? 0);

    try {
      await tx.run("DELETE FROM product_images WHERE product_id = ?", [productId]);
      await tx.run("DELETE FROM product_variants WHERE product_id = ?", [productId]);
      await tx.run("DELETE FROM products WHERE id = ?", [productId]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/FOREIGN KEY constraint failed/i.test(msg)) {
        throw new Error(
          "Cannot permanently delete a product that has order history. Archive it instead."
        );
      }
      throw err;
    }

    await recordAuditLog(
      {
        actorType: "admin",
        actorId: adminId,
        action: "PRODUCT_DELETED",
        entityType: "product",
        entityId: productId,
        beforeJson: JSON.stringify({
          slug: before.slug,
          title_th: before.title_th,
          title_en: before.title_en,
          status: before.status,
          variantCount,
        }),
        afterJson: JSON.stringify({ deleted: true }),
      },
      tx
    );

    return { deletedSlug: before.slug, variantCount };
  });
}

export async function createVariantAdmin(
  adminId: string,
  productId: string,
  data: {
    sku: string;
    color_th: string;
    color_en: string;
    size: string;
    price_satang: number;
    compare_at_satang: number | null;
    ready_stock_qty: number;
    preorder_enabled: number;
    preorder_cap_qty: number | null;
    preorder_eta_th: string;
    preorder_eta_en: string;
    preorder_terms_th: string;
    preorder_terms_en: string;
    is_active: number;
  },
  dbArg?: DbAdapter
): Promise<string> {
  const db = dbArg ?? (await getDb());
  const id = `var-${generateRandomHex(6)}`;
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO product_variants (
      id, product_id, sku, color_th, color_en, size,
      price_satang, compare_at_satang, ready_stock_qty, reserved_qty,
      preorder_enabled, preorder_cap_qty, preorder_ordered_qty,
      preorder_eta_th, preorder_eta_en, preorder_terms_th, preorder_terms_en,
      is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      productId,
      data.sku,
      data.color_th,
      data.color_en,
      data.size,
      data.price_satang,
      data.compare_at_satang,
      data.ready_stock_qty,
      data.preorder_enabled,
      data.preorder_cap_qty,
      data.preorder_eta_th,
      data.preorder_eta_en,
      data.preorder_terms_th,
      data.preorder_terms_en,
      data.is_active,
      now,
      now,
    ]
  );
  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "VARIANT_CREATED",
      entityType: "product_variant",
      entityId: id,
      afterJson: JSON.stringify({
        productId,
        sku: data.sku,
        price_satang: data.price_satang,
        ready_stock_qty: data.ready_stock_qty,
        preorder_enabled: data.preorder_enabled,
      }),
    },
    db
  );
  return id;
}

export async function updateVariantStockAndPriceAdmin(
  adminId: string,
  variantId: string,
  data: {
    price_satang: number;
    ready_stock_qty: number;
    preorder_enabled: number;
    preorder_cap_qty: number | null;
    preorder_eta_th: string;
    preorder_eta_en: string;
    is_active: number;
  },
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  const before = await db.get<ProductVariantRow>("SELECT * FROM product_variants WHERE id = ?", [
    variantId,
  ]);
  if (!before) throw new Error("Variant not found");
  if (data.ready_stock_qty < before.reserved_qty) {
    throw new Error(`Ready stock cannot be lower than currently reserved qty (${before.reserved_qty})`);
  }
  if (
    data.preorder_cap_qty !== null &&
    data.preorder_cap_qty < before.preorder_ordered_qty
  ) {
    throw new Error(
      `Pre-order cap cannot be lower than already-ordered pre-order qty (${before.preorder_ordered_qty})`
    );
  }
  const nextCompareAt =
    before.compare_at_satang !== null && before.compare_at_satang < data.price_satang
      ? null
      : before.compare_at_satang;
  const now = new Date().toISOString();
  await db.run(
    `UPDATE product_variants SET
      price_satang = ?, compare_at_satang = ?, ready_stock_qty = ?, preorder_enabled = ?,
      preorder_cap_qty = ?, preorder_eta_th = ?, preorder_eta_en = ?,
      is_active = ?, updated_at = ?
     WHERE id = ?`,
    [
      data.price_satang,
      nextCompareAt,
      data.ready_stock_qty,
      data.preorder_enabled,
      data.preorder_cap_qty,
      data.preorder_eta_th,
      data.preorder_eta_en,
      data.is_active,
      now,
      variantId,
    ]
  );
  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "VARIANT_UPDATED",
      entityType: "product_variant",
      entityId: variantId,
      beforeJson: JSON.stringify({
        price_satang: before.price_satang,
        ready_stock_qty: before.ready_stock_qty,
        preorder_enabled: before.preorder_enabled,
      }),
      afterJson: JSON.stringify({
        price_satang: data.price_satang,
        ready_stock_qty: data.ready_stock_qty,
        preorder_enabled: data.preorder_enabled,
      }),
    },
    db
  );
}

export interface AuditLogRow {
  id: string;
  actor_type: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
}

export interface EnrichedAuditLogRow extends AuditLogRow {
  actor_display_name: string | null;
  actor_email: string | null;
  actor_role_code: string | null;
}

export async function listRecentAuditLogs(limit = 20, dbArg?: DbAdapter): Promise<AuditLogRow[]> {
  const db = dbArg ?? (await getDb());
  return db.all<AuditLogRow>("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?", [limit]);
}

export async function listEnrichedAuditLogs(
  options: {
    limit?: number;
    startUtcIso?: string | null;
    endUtcIso?: string | null;
  } = {},
  dbArg?: DbAdapter
): Promise<EnrichedAuditLogRow[]> {
  const db = dbArg ?? (await getDb());
  const clauses: string[] = [];
  const params: SqlValue[] = [];

  if (options.startUtcIso) {
    clauses.push("a.created_at >= ?");
    params.push(options.startUtcIso);
  }
  if (options.endUtcIso) {
    clauses.push("a.created_at < ?");
    params.push(options.endUtcIso);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const limit = options.limit ?? 50;
  params.push(limit);

  return db.all<EnrichedAuditLogRow>(
    `SELECT a.*,
            COALESCE(u.display_name, c.full_name) AS actor_display_name,
            COALESCE(u.email, c.email) AS actor_email,
            r.code AS actor_role_code
     FROM audit_logs a
     LEFT JOIN admin_users u ON a.actor_type = 'admin' AND u.id = a.actor_id
     LEFT JOIN roles r ON r.id = u.role_id
     LEFT JOIN customers c ON a.actor_type = 'customer' AND c.id = a.actor_id
     ${whereSql}
     ORDER BY a.created_at DESC
     LIMIT ?`,
    params
  );
}
