import { getDb, queryInChunks, type DbAdapter, type SqlValue } from "@/lib/db/adapter";
import {
  generateRandomHex,
  recordAuditLog,
  sha256Hex,
} from "@/lib/auth/admin-auth";
import {
  computeVariantAvailableReady,
  isVariantPreorderAvailable,
  type ProductRow,
  type ProductVariantRow,
} from "@/lib/db/catalogue";
import type { Locale } from "@/lib/i18n";
import { isSyntheticOrdersEnabled } from "@/lib/runtime-config";

/** Confirmed Owner Decision D-03: unpaid ready-to-ship stock reserved for 2 hours (120 minutes). */
export const RESERVATION_TTL_MINUTES = 120;
/** Confirmed Owner Decision D-04: mixed ready-to-ship + pre-order carts ship together. */
export const MIXED_CART_POLICY = "ship_together" as const;

export interface StoreCheckoutConfig {
  shippingFlatRateSatang: number;
  shippingConfigured: boolean;
  reservationTtlMinutes: number;
  mixedCartPolicy: typeof MIXED_CART_POLICY;
}

export interface OrderRow {
  id: string;
  order_ref: string;
  customer_id?: string | null;
  guest_token_hash: string;
  idempotency_key: string;
  locale: Locale;
  payment_status:
    | "awaiting_payment"
    | "payment_review"
    | "paid"
    | "rejected"
    | "needs_review"
    | "refunded";
  fulfilment_status:
    | "unfulfilled"
    | "processing"
    | "partially_fulfilled"
    | "shipped"
    | "completed"
    | "cancelled";
  is_mixed_cart: number;
  mixed_cart_policy: string;
  subtotal_satang: number;
  shipping_satang: number;
  discount_satang: number;
  grand_total_satang: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address_line: string;
  subdistrict: string;
  district: string;
  province: string;
  postal_code: string;
  delivery_note: string;
  order_note: string;
  reservation_expires_at: string | null;
  is_synthetic_test: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_title_th: string;
  product_title_en: string;
  sku: string;
  variant_label_th: string;
  variant_label_en: string;
  fulfilment_type: "ready_to_ship" | "pre_order";
  preorder_eta_snapshot_th: string;
  preorder_eta_snapshot_en: string;
  unit_price_satang: number;
  quantity: number;
  line_total_satang: number;
}

export interface OrderWithItems extends OrderRow {
  items: OrderItemRow[];
}

export interface QuotedCartLine {
  variantId: string;
  productId: string;
  productSlug: string;
  productTitleTh: string;
  productTitleEn: string;
  sku: string;
  variantLabelTh: string;
  variantLabelEn: string;
  imageSrc: string;
  unitPriceSatang: number;
  quantity: number;
  lineTotalSatang: number;
  fulfilmentType: "ready_to_ship" | "pre_order" | "unavailable";
  preorderEtaTh: string;
  preorderEtaEn: string;
  availableReadyQty: number;
  availablePreorderQty: number | null;
  errorCode: string | null;
}

export interface ServerCartQuote {
  lines: QuotedCartLine[];
  hasUnavailable: boolean;
  hasReadyToShip: boolean;
  hasPreOrder: boolean;
  isMixedCart: boolean;
  subtotalSatang: number;
  shippingSatang: number;
  shippingConfigured: boolean;
  discountSatang: number;
  grandTotalSatang: number;
  reservationTtlMinutes: number;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function getStoreCheckoutConfig(dbArg?: DbAdapter): Promise<StoreCheckoutConfig> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ value_json: string }>(
    "SELECT value_json FROM store_settings WHERE key = 'shipping_flat_rate_satang'"
  );
  if (row) {
    try {
      const parsed = JSON.parse(row.value_json) as { satang?: number };
      if (typeof parsed.satang === "number" && Number.isInteger(parsed.satang) && parsed.satang >= 0) {
        return {
          shippingFlatRateSatang: parsed.satang,
          shippingConfigured: true,
          reservationTtlMinutes: RESERVATION_TTL_MINUTES,
          mixedCartPolicy: MIXED_CART_POLICY,
        };
      }
    } catch {
      // fall through to unconfigured default
    }
  }
  // Do NOT invent delivery fees (Master Prompt Rule 3) — default 0 satang until owner configures in Admin Settings
  return {
    shippingFlatRateSatang: 0,
    shippingConfigured: false,
    reservationTtlMinutes: RESERVATION_TTL_MINUTES,
    mixedCartPolicy: MIXED_CART_POLICY,
  };
}

export async function updateShippingFlatRateAdmin(
  adminId: string,
  satang: number,
  dbArg?: DbAdapter
): Promise<void> {
  if (!Number.isInteger(satang) || satang < 0) {
    throw new Error("Invalid shipping satang amount");
  }
  const db = dbArg ?? (await getDb());
  const before = await db.get<{ value_json: string }>(
    "SELECT value_json FROM store_settings WHERE key = 'shipping_flat_rate_satang'"
  );
  const now = new Date().toISOString();
  const valueJson = JSON.stringify({ satang });
  await db.run(
    `INSERT INTO store_settings (key, value_json, updated_by_admin_id, updated_at)
     VALUES ('shipping_flat_rate_satang', ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by_admin_id = excluded.updated_by_admin_id, updated_at = excluded.updated_at`,
    [valueJson, adminId, now]
  );
  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "SHIPPING_SETTINGS_UPDATED",
      entityType: "store_settings",
      entityId: "shipping_flat_rate_satang",
      beforeJson: before?.value_json ?? null,
      afterJson: valueJson,
    },
    db
  );
}

/**
 * Releases expired unpaid ready-to-ship reservations (after 2 hours / D-03).
 * Safe to invoke before stock checks and on order lookup.
 */
export async function releaseExpiredReservations(
  dbArg?: DbAdapter,
  nowDate: Date = new Date()
): Promise<{ releasedOrders: number }> {
  const db = dbArg ?? (await getDb());
  const nowIso = nowDate.toISOString();

  return db.withTransaction(async (tx) => {
    const expiredOrders = await tx.all<{ id: string }>(
      `SELECT id FROM orders
       WHERE payment_status IN ('awaiting_payment', 'rejected')
         AND fulfilment_status = 'unfulfilled'
         AND reservation_expires_at IS NOT NULL
         AND reservation_expires_at <= ?`,
      [nowIso]
    );

    let releasedOrders = 0;
    for (const ord of expiredOrders) {
      // Guard against concurrent double-release via conditional status update
      const cancelRes = await tx.run(
        `UPDATE orders
         SET fulfilment_status = 'cancelled', updated_at = ?
         WHERE id = ?
           AND payment_status IN ('awaiting_payment', 'rejected')
           AND fulfilment_status = 'unfulfilled'`,
        [nowIso, ord.id]
      );
      if (cancelRes.changes !== 1) continue;

      const items = await tx.all<{ variant_id: string; quantity: number; fulfilment_type: string }>(
        "SELECT variant_id, quantity, fulfilment_type FROM order_items WHERE order_id = ?",
        [ord.id]
      );
      for (const item of items) {
        if (item.fulfilment_type === "ready_to_ship") {
          await tx.run(
            `UPDATE product_variants
             SET reserved_qty = MAX(0, reserved_qty - ?), updated_at = ?
             WHERE id = ?`,
            [item.quantity, nowIso, item.variant_id]
          );
        } else if (item.fulfilment_type === "pre_order") {
          await tx.run(
            `UPDATE product_variants
             SET preorder_ordered_qty = MAX(0, preorder_ordered_qty - ?), updated_at = ?
             WHERE id = ?`,
            [item.quantity, nowIso, item.variant_id]
          );
        }
      }

      await recordAuditLog(
        {
          actorType: "system",
          actorId: "reservation-expiry",
          action: "RESERVATION_EXPIRED",
          entityType: "order",
          entityId: ord.id,
          beforeJson: JSON.stringify({ fulfilment_status: "unfulfilled" }),
          afterJson: JSON.stringify({ fulfilment_status: "cancelled", expired_at: nowIso }),
        },
        tx
      );
      releasedOrders += 1;
    }

    return { releasedOrders };
  });
}

function consolidateItems(items: Array<{ variantId: string; quantity: number }>) {
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(item.variantId, (merged.get(item.variantId) ?? 0) + item.quantity);
  }
  return Array.from(merged.entries()).map(([variantId, quantity]) => ({ variantId, quantity }));
}

export async function quoteCartServer(
  rawItems: Array<{ variantId: string; quantity: number }>,
  dbArg?: DbAdapter
): Promise<ServerCartQuote> {
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db);
  const config = await getStoreCheckoutConfig(db);
  const items = consolidateItems(rawItems);

  const lines: QuotedCartLine[] = [];
  let subtotalSatang = 0;
  let hasUnavailable = false;
  let hasReadyToShip = false;
  let hasPreOrder = false;

  for (const item of items) {
    const variant = await db.get<ProductVariantRow>(
      "SELECT * FROM product_variants WHERE id = ?",
      [item.variantId]
    );
    if (!variant) {
      hasUnavailable = true;
      lines.push({
        variantId: item.variantId,
        productId: "",
        productSlug: "",
        productTitleTh: "ไม่พบสินค้า",
        productTitleEn: "Product not found",
        sku: "UNKNOWN",
        variantLabelTh: "",
        variantLabelEn: "",
        imageSrc: "/placeholders/studio-front-dark.svg",
        unitPriceSatang: 0,
        quantity: item.quantity,
        lineTotalSatang: 0,
        fulfilmentType: "unavailable",
        preorderEtaTh: "",
        preorderEtaEn: "",
        availableReadyQty: 0,
        availablePreorderQty: null,
        errorCode: "VARIANT_NOT_FOUND",
      });
      continue;
    }

    const product = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", [
      variant.product_id,
    ]);
    const image = await db.get<{ storage_key: string }>(
      "SELECT storage_key FROM product_images WHERE product_id = ? ORDER BY sort_order ASC LIMIT 1",
      [variant.product_id]
    );

    const readyAvail = computeVariantAvailableReady(variant);
    const preAvail =
      variant.preorder_enabled === 1
        ? variant.preorder_cap_qty === null
          ? null
          : Math.max(0, variant.preorder_cap_qty - variant.preorder_ordered_qty)
        : 0;

    let fulfilmentType: "ready_to_ship" | "pre_order" | "unavailable" = "unavailable";
    let errorCode: string | null = null;

    if (!product || product.status !== "active" || variant.is_active !== 1) {
      errorCode = "PRODUCT_INACTIVE";
      hasUnavailable = true;
    } else if (readyAvail >= item.quantity) {
      fulfilmentType = "ready_to_ship";
      hasReadyToShip = true;
    } else if (
      isVariantPreorderAvailable(variant) &&
      (variant.preorder_cap_qty === null ||
        variant.preorder_cap_qty - variant.preorder_ordered_qty >= item.quantity)
    ) {
      fulfilmentType = "pre_order";
      hasPreOrder = true;
    } else {
      errorCode = "INSUFFICIENT_STOCK";
      hasUnavailable = true;
    }

    const lineTotal = variant.price_satang * item.quantity;
    if (fulfilmentType !== "unavailable") {
      subtotalSatang += lineTotal;
    }

    lines.push({
      variantId: variant.id,
      productId: variant.product_id,
      productSlug: product?.slug ?? "",
      productTitleTh: product?.title_th ?? "",
      productTitleEn: product?.title_en ?? "",
      sku: variant.sku,
      variantLabelTh: `${variant.color_th} / ${variant.size}`,
      variantLabelEn: `${variant.color_en} / ${variant.size}`,
      imageSrc: image?.storage_key ?? "/placeholders/studio-front-dark.svg",
      unitPriceSatang: variant.price_satang,
      quantity: item.quantity,
      lineTotalSatang: lineTotal,
      fulfilmentType,
      preorderEtaTh: variant.preorder_eta_th,
      preorderEtaEn: variant.preorder_eta_en,
      availableReadyQty: readyAvail,
      availablePreorderQty: preAvail,
      errorCode,
    });
  }

  const shippingSatang = subtotalSatang > 0 ? config.shippingFlatRateSatang : 0;
  const discountSatang = 0;
  const grandTotalSatang = subtotalSatang + shippingSatang - discountSatang;

  return {
    lines,
    hasUnavailable,
    hasReadyToShip,
    hasPreOrder,
    isMixedCart: hasReadyToShip && hasPreOrder,
    subtotalSatang,
    shippingSatang,
    shippingConfigured: config.shippingConfigured,
    discountSatang,
    grandTotalSatang,
    reservationTtlMinutes: config.reservationTtlMinutes,
  };
}

export interface CreateGuestOrderInput {
  idempotencyKey: string;
  locale: Locale;
  customer_id?: string | null;
  items: Array<{ variantId: string; quantity: number }>;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address_line: string;
  subdistrict: string;
  district: string;
  province: string;
  postal_code: string;
  delivery_note: string;
  order_note: string;
}

export type CreateGuestOrderResult =
  | {
      ok: true;
      idempotentHit: boolean;
      orderRef: string;
      /** Returned ONLY on initial creation; never stored in plaintext in DB. */
      guestToken: string | null;
      order: OrderWithItems;
    }
  | {
      ok: false;
      code: "INSUFFICIENT_STOCK" | "PRODUCT_INACTIVE" | "EMPTY_CART" | "INVALID_CART";
      message: string;
      failedSku?: string;
    };

export async function createGuestOrderAtomic(
  input: CreateGuestOrderInput,
  dbArg?: DbAdapter,
  nowDate: Date = new Date()
): Promise<CreateGuestOrderResult> {
  const db = dbArg ?? (await getDb());
  const items = consolidateItems(input.items);
  if (items.length === 0) {
    return { ok: false, code: "EMPTY_CART", message: "Cart is empty." };
  }

  // Release any expired unpaid reservations before attempting stock allocation
  await releaseExpiredReservations(db, nowDate);
  const config = await getStoreCheckoutConfig(db);

  return db.withTransaction<CreateGuestOrderResult>(async (tx) => {
    // 1. Idempotency check (prevents duplicate orders & duplicate stock reservation)
    const existing = await tx.get<OrderRow>(
      "SELECT * FROM orders WHERE idempotency_key = ?",
      [input.idempotencyKey]
    );
    if (existing) {
      const existingItems = await tx.all<OrderItemRow>(
        "SELECT * FROM order_items WHERE order_id = ?",
        [existing.id]
      );
      return {
        ok: true,
        idempotentHit: true,
        orderRef: existing.order_ref,
        guestToken: null,
        order: { ...existing, items: existingItems },
      };
    }

    // Track reservations for explicit compensation if running on D1 without SQL BEGIN/ROLLBACK
    const reservedOps: Array<{ variantId: string; qty: number; type: "ready_to_ship" | "pre_order" }> =
      [];
    const preparedOrderItems: Array<Omit<OrderItemRow, "id" | "order_id">> = [];
    const nowIso = nowDate.toISOString();

    async function compensateReservations() {
      for (const op of reservedOps) {
        if (op.type === "ready_to_ship") {
          await tx.run(
            "UPDATE product_variants SET reserved_qty = MAX(0, reserved_qty - ?), updated_at = ? WHERE id = ?",
            [op.qty, nowIso, op.variantId]
          );
        } else {
          await tx.run(
            "UPDATE product_variants SET preorder_ordered_qty = MAX(0, preorder_ordered_qty - ?), updated_at = ? WHERE id = ?",
            [op.qty, nowIso, op.variantId]
          );
        }
      }
    }

    let subtotalSatang = 0;
    let hasReadyToShip = false;
    let hasPreOrder = false;

    for (const item of items) {
      if (item.quantity > 20) {
        return {
          ok: false,
          code: "INVALID_CART",
          message: "Maximum quantity per variant is 20 units per order.",
        };
      }
    }

    try {
      for (const item of items) {
        const variant = await tx.get<ProductVariantRow>(
          "SELECT * FROM product_variants WHERE id = ?",
          [item.variantId]
        );
        if (!variant || variant.is_active !== 1) {
          await compensateReservations();
          return {
            ok: false,
            code: "PRODUCT_INACTIVE",
            message: "One or more selected variants are no longer available.",
            failedSku: variant?.sku,
          };
        }

        const product = await tx.get<ProductRow>("SELECT * FROM products WHERE id = ?", [
          variant.product_id,
        ]);
        if (!product || product.status !== "active") {
          await compensateReservations();
          return {
            ok: false,
            code: "PRODUCT_INACTIVE",
            message: "One or more products are no longer active.",
            failedSku: variant.sku,
          };
        }

        // 2. Atomic Ready-to-Ship Reservation Attempt first
        let allocatedType: "ready_to_ship" | "pre_order" | null = null;
        const readyRes = await tx.run(
          `UPDATE product_variants
           SET reserved_qty = reserved_qty + ?, updated_at = ?
           WHERE id = ?
             AND is_active = 1
             AND (ready_stock_qty - reserved_qty) >= ?`,
          [item.quantity, nowIso, variant.id, item.quantity]
        );

        if (readyRes.changes === 1) {
          allocatedType = "ready_to_ship";
          hasReadyToShip = true;
          reservedOps.push({ variantId: variant.id, qty: item.quantity, type: "ready_to_ship" });
        } else if (variant.preorder_enabled === 1) {
          // 3. Atomic Pre-Order Cap Allocation Attempt
          const preRes = await tx.run(
            `UPDATE product_variants
             SET preorder_ordered_qty = preorder_ordered_qty + ?, updated_at = ?
             WHERE id = ?
               AND is_active = 1
               AND preorder_enabled = 1
               AND (preorder_cap_qty IS NULL OR (preorder_cap_qty - preorder_ordered_qty) >= ?)`,
            [item.quantity, nowIso, variant.id, item.quantity]
          );
          if (preRes.changes === 1) {
            allocatedType = "pre_order";
            hasPreOrder = true;
            reservedOps.push({ variantId: variant.id, qty: item.quantity, type: "pre_order" });
          }
        }

        if (!allocatedType) {
          await compensateReservations();
          return {
            ok: false,
            code: "INSUFFICIENT_STOCK",
            message: `Insufficient stock or pre-order allocation for SKU ${variant.sku}.`,
            failedSku: variant.sku,
          };
        }

        const lineTotal = variant.price_satang * item.quantity;
        subtotalSatang += lineTotal;

        preparedOrderItems.push({
          product_id: product.id,
          variant_id: variant.id,
          product_title_th: product.title_th,
          product_title_en: product.title_en,
          sku: variant.sku,
          variant_label_th: `${variant.color_th} / ${variant.size}`,
          variant_label_en: `${variant.color_en} / ${variant.size}`,
          fulfilment_type: allocatedType,
          preorder_eta_snapshot_th: allocatedType === "pre_order" ? variant.preorder_eta_th : "",
          preorder_eta_snapshot_en: allocatedType === "pre_order" ? variant.preorder_eta_en : "",
          unit_price_satang: variant.price_satang,
          quantity: item.quantity,
          line_total_satang: lineTotal,
        });
      }

      // 4. Server-calculated totals & non-sequential reference + hashed guest token
      const shippingSatang = config.shippingFlatRateSatang;
      const discountSatang = 0;
      const grandTotalSatang = subtotalSatang + shippingSatang - discountSatang;
      const isMixedCart = hasReadyToShip && hasPreOrder ? 1 : 0;

      // Set 2-hour reservation expiry (D-03) on unpaid orders holding stock/allocation
      const reservationExpiresAt = new Date(
        nowDate.getTime() + config.reservationTtlMinutes * 60 * 1000
      ).toISOString();

      const orderId = `ord-${generateRandomHex(8)}`;
      const orderRef = `SW-${generateRandomHex(4).toUpperCase()}`;
      const guestToken = generateRandomHex(32);
      const guestTokenHash = await sha256Hex(guestToken);

      const isSyntheticFlag = isSyntheticOrdersEnabled() ? 1 : 0;

      await tx.run(
        `INSERT INTO orders (
          id, order_ref, customer_id, guest_token_hash, idempotency_key, locale,
          payment_status, fulfilment_status, is_mixed_cart, mixed_cart_policy,
          subtotal_satang, shipping_satang, discount_satang, grand_total_satang,
          customer_name, customer_phone, customer_email,
          shipping_address_line, subdistrict, district, province, postal_code,
          delivery_note, order_note, reservation_expires_at, is_synthetic_test,
          created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          'awaiting_payment', 'unfulfilled', ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?
        )`,
        [
          orderId,
          orderRef,
          input.customer_id ?? null,
          guestTokenHash,
          input.idempotencyKey,
          input.locale,
          isMixedCart,
          MIXED_CART_POLICY,
          subtotalSatang,
          shippingSatang,
          discountSatang,
          grandTotalSatang,
          input.customer_name,
          input.customer_phone,
          input.customer_email,
          input.shipping_address_line,
          input.subdistrict,
          input.district,
          input.province,
          input.postal_code,
          input.delivery_note,
          input.order_note,
          reservationExpiresAt,
          isSyntheticFlag,
          nowIso,
          nowIso,
        ]
      );

      const insertedItems: OrderItemRow[] = [];
      for (const oi of preparedOrderItems) {
        const itemId = `item-${generateRandomHex(8)}`;
        await tx.run(
          `INSERT INTO order_items (
            id, order_id, product_id, variant_id,
            product_title_th, product_title_en, sku,
            variant_label_th, variant_label_en, fulfilment_type,
            preorder_eta_snapshot_th, preorder_eta_snapshot_en,
            unit_price_satang, quantity, line_total_satang
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            itemId,
            orderId,
            oi.product_id,
            oi.variant_id,
            oi.product_title_th,
            oi.product_title_en,
            oi.sku,
            oi.variant_label_th,
            oi.variant_label_en,
            oi.fulfilment_type,
            oi.preorder_eta_snapshot_th,
            oi.preorder_eta_snapshot_en,
            oi.unit_price_satang,
            oi.quantity,
            oi.line_total_satang,
          ]
        );
        insertedItems.push({ id: itemId, order_id: orderId, ...oi });
      }

      await recordAuditLog(
        {
          actorType: "customer",
          actorId: input.customer_id ?? "guest",
          action: "ORDER_CREATED",
          entityType: "order",
          entityId: orderId,
          afterJson: JSON.stringify({
            order_ref: orderRef,
            grand_total_satang: grandTotalSatang,
            is_mixed_cart: isMixedCart,
            item_count: insertedItems.length,
          }),
        },
        tx
      );

      const createdOrder = (await tx.get<OrderRow>("SELECT * FROM orders WHERE id = ?", [
        orderId,
      ]))!;

      return {
        ok: true,
        idempotentHit: false,
        orderRef,
        guestToken,
        order: { ...createdOrder, items: insertedItems },
      };
    } catch (err) {
      // Ensure reserved stock/pre-order allocations are NEVER leaked on D1 if INSERT fails
      await compensateReservations();
      const message = err instanceof Error ? err.message : "";
      if (message.includes("idempotency_key")) {
        const raced = await tx.get<OrderRow>("SELECT * FROM orders WHERE idempotency_key = ?", [
          input.idempotencyKey,
        ]);
        if (raced) {
          const racedItems = await tx.all<OrderItemRow>(
            "SELECT * FROM order_items WHERE order_id = ?",
            [raced.id]
          );
          return {
            ok: true,
            idempotentHit: true,
            orderRef: raced.order_ref,
            guestToken: null,
            order: { ...raced, items: racedItems },
          };
        }
      }
      throw err;
    }
  });
}

export async function getGuestOrderByRefAndToken(
  orderRef: string,
  rawToken: string | undefined,
  dbArg?: DbAdapter,
  nowDate: Date = new Date()
): Promise<OrderWithItems | null> {
  if (!orderRef || !rawToken) return null;
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db, nowDate);

  const order = await db.get<OrderRow>("SELECT * FROM orders WHERE order_ref = ?", [
    orderRef.trim().toUpperCase(),
  ]);
  if (!order) return null;

  const providedHash = await sha256Hex(rawToken.trim());
  if (!timingSafeEqualHex(providedHash, order.guest_token_hash)) {
    return null;
  }

  const items = await db.all<OrderItemRow>("SELECT * FROM order_items WHERE order_id = ?", [
    order.id,
  ]);
  return { ...order, items };
}

export async function listAdminOrders(
  dbArg?: DbAdapter,
  limit: number | null = 100
): Promise<OrderWithItems[]> {
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db);
  const orders =
    limit === null
      ? await db.all<OrderRow>("SELECT * FROM orders ORDER BY created_at DESC")
      : await db.all<OrderRow>("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?", [limit]);
  if (orders.length === 0) return [];
  const ids = orders.map((o) => o.id);
  const allItems = await queryInChunks<OrderItemRow>(
    db,
    ids,
    (ph) => `SELECT * FROM order_items WHERE order_id IN (${ph})`
  );
  const byOrder = new Map<string, OrderItemRow[]>();
  for (const item of allItems) {
    const arr = byOrder.get(item.order_id) ?? [];
    arr.push(item);
    byOrder.set(item.order_id, arr);
  }
  return orders.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
}

export interface AdminOrderKpiSummary {
  allOrdersCount: number;
  periodOrdersCount: number;
  pendingPaymentReviews: number;
  grossOrderSatang: number;
}

/**
 * Computes Admin Overview order KPIs directly in SQL with optional UTC date bounds,
 * avoiding loading all orders & order items into Workers memory.
 */
export async function getAdminOrderKpiSummary(
  options: { startUtcIso?: string | null; endUtcIso?: string | null } = {},
  dbArg?: DbAdapter
): Promise<AdminOrderKpiSummary> {
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db);

  const clauses: string[] = [];
  const params: SqlValue[] = [];
  if (options.startUtcIso) {
    clauses.push("created_at >= ?");
    params.push(options.startUtcIso);
  }
  if (options.endUtcIso) {
    clauses.push("created_at < ?");
    params.push(options.endUtcIso);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const [allRow, periodRow] = await Promise.all([
    db.get<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM orders"),
    db.get<{
      period_cnt: number;
      pending_reviews: number | null;
      gross_satang: number | null;
    }>(
      `SELECT COUNT(*) AS period_cnt,
              SUM(CASE WHEN payment_status = 'payment_review' THEN 1 ELSE 0 END) AS pending_reviews,
              SUM(CASE WHEN fulfilment_status != 'cancelled' THEN grand_total_satang ELSE 0 END) AS gross_satang
       FROM orders
       ${whereSql}`,
      params
    ),
  ]);

  return {
    allOrdersCount: Number(allRow?.cnt ?? 0),
    periodOrdersCount: Number(periodRow?.period_cnt ?? 0),
    pendingPaymentReviews: Number(periodRow?.pending_reviews ?? 0),
    grossOrderSatang: Number(periodRow?.gross_satang ?? 0),
  };
}

export interface AdminOrdersPageResult {
  orders: OrderWithItems[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const VALID_PAYMENT_FILTERS = new Set([
  "awaiting_payment",
  "payment_review",
  "paid",
  "rejected",
  "needs_review",
  "refunded",
]);
const VALID_FULFILMENT_FILTERS = new Set([
  "unfulfilled",
  "processing",
  "partially_fulfilled",
  "shipped",
  "completed",
  "cancelled",
]);

/**
 * SQL-filtered and paginated order listing for `/admin/orders`.
 */
export async function listAdminOrdersPage(
  options: {
    page?: number;
    pageSize?: number;
    paymentStatus?: string;
    fulfilmentStatus?: string;
    search?: string;
  } = {},
  dbArg?: DbAdapter
): Promise<AdminOrdersPageResult> {
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db);

  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 25));
  const requestedPage = Math.max(1, options.page ?? 1);

  const clauses: string[] = [];
  const params: SqlValue[] = [];
  if (options.paymentStatus && VALID_PAYMENT_FILTERS.has(options.paymentStatus)) {
    clauses.push("payment_status = ?");
    params.push(options.paymentStatus);
  }
  if (options.fulfilmentStatus && VALID_FULFILMENT_FILTERS.has(options.fulfilmentStatus)) {
    clauses.push("fulfilment_status = ?");
    params.push(options.fulfilmentStatus);
  }
  if (options.search?.trim()) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    clauses.push(
      "(LOWER(order_ref) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ?)"
    );
    params.push(q, q, q);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const countRow = await db.get<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM orders ${whereSql}`,
    params
  );
  const totalCount = Number(countRow?.cnt ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * pageSize;

  const orders = await db.all<OrderRow>(
    `SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );
  if (orders.length === 0) {
    return { orders: [], totalCount, page, pageSize, totalPages };
  }

  const ids = orders.map((o) => o.id);
  const allItems = await queryInChunks<OrderItemRow>(
    db,
    ids,
    (ph) => `SELECT * FROM order_items WHERE order_id IN (${ph})`
  );
  const byOrder = new Map<string, OrderItemRow[]>();
  for (const item of allItems) {
    const arr = byOrder.get(item.order_id) ?? [];
    arr.push(item);
    byOrder.set(item.order_id, arr);
  }

  return {
    orders: orders.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] })),
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}
