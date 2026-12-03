import { getDb, type DbAdapter } from "@/lib/db/adapter";
import {
  generateRandomHex,
  recordAuditLog,
  type AdminPrincipal,
} from "@/lib/auth/admin-auth";
import {
  getGuestOrderByRefAndToken,
  releaseExpiredReservations,
  type OrderItemRow,
  type OrderRow,
} from "@/lib/db/orders";
import { validateRasterImageUpload } from "@/lib/security/upload-validation";
import {
  getPrivateStorage,
  StorageUnavailableError,
  type PrivateStorageProvider,
  type StoredObject,
} from "@/lib/storage/private-storage";
import type { AuditLogRow } from "@/lib/db/catalogue";

export const MAX_SLIPS_PER_ORDER = 5;

export interface PaymentInstructionsConfig {
  enabled: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
  promptPayId: string;
  qrStorageKey: string;
  instructionsTh: string;
  instructionsEn: string;
}

export interface PaymentSubmissionRow {
  id: string;
  order_id: string;
  storage_key: string;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  file_size_bytes: number;
  transferred_at_note: string;
  review_status: "pending" | "approved" | "rejected" | "needs_review";
  reviewed_by_admin_id: string | null;
  reviewed_at: string | null;
  review_note: string;
  created_at: string;
}

export interface ShipmentRow {
  id: string;
  order_id: string;
  carrier_name: string;
  tracking_number: string;
  shipped_at: string;
  notes: string;
  created_by_admin_id: string;
  created_at: string;
}

export interface AdminOrderFullDetail {
  order: OrderRow;
  items: OrderItemRow[];
  submissions: PaymentSubmissionRow[];
  shipments: ShipmentRow[];
  auditLogs: AuditLogRow[];
}

const DEFAULT_PAYMENT_CONFIG: PaymentInstructionsConfig = {
  enabled: false,
  bankName: "",
  accountName: "",
  accountNumber: "",
  promptPayId: "",
  qrStorageKey: "",
  instructionsTh: "",
  instructionsEn: "",
};

export async function getPaymentInstructionsConfig(
  dbArg?: DbAdapter
): Promise<PaymentInstructionsConfig> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ value_json: string }>(
    "SELECT value_json FROM store_settings WHERE key = 'payment_instructions'"
  );
  if (!row) return { ...DEFAULT_PAYMENT_CONFIG };
  try {
    const parsed = JSON.parse(row.value_json) as Partial<PaymentInstructionsConfig>;
    return { ...DEFAULT_PAYMENT_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_PAYMENT_CONFIG };
  }
}

export async function savePaymentInstructionsAdmin(
  adminId: string,
  input: Omit<PaymentInstructionsConfig, "qrStorageKey"> & {
    qrFile?: { bytes: Uint8Array; mime: string } | null;
    clearQr?: boolean;
  },
  dbArg?: DbAdapter,
  storageArg?: PrivateStorageProvider
): Promise<PaymentInstructionsConfig> {
  const db = dbArg ?? (await getDb());
  const storage = storageArg ?? (await getPrivateStorage());
  const current = await getPaymentInstructionsConfig(db);

  let qrStorageKey = input.clearQr ? "" : current.qrStorageKey;
  if (input.qrFile) {
    const validation = validateRasterImageUpload(input.qrFile.bytes, input.qrFile.mime);
    if (!validation.ok) {
      throw new Error(validation.message);
    }
    qrStorageKey = `brand-qr/qr-${generateRandomHex(8)}.${validation.extension}`;
    try {
      await storage.put(qrStorageKey, input.qrFile.bytes, validation.mime);
    } catch (err) {
      if (err instanceof StorageUnavailableError) {
        throw new Error(
          "ยังไม่ได้เชื่อมต่อพื้นที่จัดเก็บไฟล์ (Cloudflare R2) จึงยังไม่สามารถอัปโหลดรูป QR ได้ในโหมดพรีวิว 0 บาท (สามารถบันทึกเลขบัญชี/PromptPay ID ได้ตามปกติ) / File storage (R2) is not configured on this 0-THB preview yet; text bank/PromptPay settings can still be saved without a QR image."
        );
      }
      throw err;
    }
  }

  const next: PaymentInstructionsConfig = {
    enabled: input.enabled,
    bankName: input.bankName,
    accountName: input.accountName,
    accountNumber: input.accountNumber,
    promptPayId: input.promptPayId,
    qrStorageKey,
    instructionsTh: input.instructionsTh,
    instructionsEn: input.instructionsEn,
  };

  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO store_settings (key, value_json, updated_by_admin_id, updated_at)
     VALUES ('payment_instructions', ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by_admin_id = excluded.updated_by_admin_id, updated_at = excluded.updated_at`,
    [JSON.stringify(next), adminId, now]
  );

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: adminId,
      action: "PAYMENT_SETTINGS_UPDATED",
      entityType: "store_settings",
      entityId: "payment_instructions",
      beforeJson: JSON.stringify({ enabled: current.enabled, bankName: current.bankName, hasQr: Boolean(current.qrStorageKey) }),
      afterJson: JSON.stringify({ enabled: next.enabled, bankName: next.bankName, hasQr: Boolean(next.qrStorageKey) }),
    },
    db
  );

  return next;
}

export type SubmitSlipResult =
  | { ok: true; submission: PaymentSubmissionRow }
  | {
      ok: false;
      code:
        | "UNAUTHORIZED_ORDER"
        | "ORDER_NOT_ELIGIBLE"
        | "TOO_MANY_SLIPS"
        | "INVALID_FILE"
        | "STORAGE_UNCONFIGURED";
      message: string;
    };

/**
 * Stores a customer payment slip in PRIVATE storage and transitions order payment_status
 * to `payment_review`. NEVER marks payment_status as `paid` automatically.
 */
export async function submitGuestPaymentSlip(
  input: {
    orderRef: string;
    guestToken?: string | null;
    customerId?: string | null;
    fileBytes: Uint8Array;
    declaredMime: string;
    transferredAtNote?: string;
  },
  dbArg?: DbAdapter,
  storageArg?: PrivateStorageProvider
): Promise<SubmitSlipResult> {
  const db = dbArg ?? (await getDb());
  const storage = storageArg ?? (await getPrivateStorage());

  let order: OrderRow | null = null;
  if (input.guestToken) {
    order = await getGuestOrderByRefAndToken(input.orderRef, input.guestToken, db);
  }
  if (!order && input.customerId) {
    await releaseExpiredReservations(db);
    order =
      (await db.get<OrderRow>(
        "SELECT * FROM orders WHERE order_ref = ? AND customer_id = ?",
        [input.orderRef.trim().toUpperCase(), input.customerId]
      )) ?? null;
  }

  if (!order) {
    return {
      ok: false,
      code: "UNAUTHORIZED_ORDER",
      message: "Invalid order reference or access token.",
    };
  }

  if (
    order.fulfilment_status === "cancelled" ||
    order.payment_status === "paid" ||
    order.payment_status === "refunded"
  ) {
    return {
      ok: false,
      code: "ORDER_NOT_ELIGIBLE",
      message: "This order is no longer eligible for payment slip submission.",
    };
  }

  const countRow = await db.get<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM payment_submissions WHERE order_id = ?",
    [order.id]
  );
  if ((countRow?.cnt ?? 0) >= MAX_SLIPS_PER_ORDER) {
    return {
      ok: false,
      code: "TOO_MANY_SLIPS",
      message: `Maximum of ${MAX_SLIPS_PER_ORDER} payment slip uploads per order reached.`,
    };
  }

  const validation = validateRasterImageUpload(input.fileBytes, input.declaredMime);
  if (!validation.ok) {
    return { ok: false, code: "INVALID_FILE", message: validation.message };
  }

  const submissionId = `pay-${generateRandomHex(8)}`;
  const storageKey = `slips/${order.id}/${generateRandomHex(12)}.${validation.extension}`;
  try {
    await storage.put(storageKey, input.fileBytes, validation.mime);
  } catch (err) {
    if (err instanceof StorageUnavailableError) {
      return {
        ok: false,
        code: "STORAGE_UNCONFIGURED",
        message: err.message,
      };
    }
    throw err;
  }

  const now = new Date().toISOString();
  const note = (input.transferredAtNote ?? "").trim().slice(0, 120);

  let updatedOrderOk = false;
  try {
    await db.withTransaction(async (tx) => {
      // Atomically claim transition to `payment_review` ONLY if the order is still open (not cancelled/paid/refunded)
      const orderUpdate = await tx.run(
        `UPDATE orders
         SET payment_status = 'payment_review', updated_at = ?
         WHERE id = ?
           AND fulfilment_status != 'cancelled'
           AND payment_status IN ('awaiting_payment', 'needs_review', 'rejected', 'payment_review')`,
        [now, order.id]
      );
      if (orderUpdate.changes !== 1) {
        return;
      }
      updatedOrderOk = true;

      await tx.run(
        `INSERT INTO payment_submissions (
          id, order_id, storage_key, mime_type, file_size_bytes,
          transferred_at_note, review_status, reviewed_by_admin_id, reviewed_at, review_note, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, '', ?)`,
        [submissionId, order.id, storageKey, validation.mime, validation.sizeBytes, note, now]
      );

      await recordAuditLog(
        {
          actorType: "customer",
          actorId: input.customerId ?? "guest",
          action: "PAYMENT_SLIP_SUBMITTED",
          entityType: "order",
          entityId: order.id,
          beforeJson: JSON.stringify({ payment_status: order.payment_status }),
          afterJson: JSON.stringify({
            payment_status: "payment_review",
            submission_id: submissionId,
            mime_type: validation.mime,
            file_size_bytes: validation.sizeBytes,
          }),
        },
        tx
      );
    });
  } catch (err) {
    try {
      await storage.delete(storageKey);
    } catch {
      // best-effort cleanup
    }
    throw err;
  }

  if (!updatedOrderOk) {
    try {
      await storage.delete(storageKey);
    } catch {
      // best-effort cleanup
    }
    return {
      ok: false,
      code: "ORDER_NOT_ELIGIBLE",
      message: "This order is no longer accepting payment slips (cancelled or already paid).",
    };
  }

  const created = (await db.get<PaymentSubmissionRow>(
    "SELECT * FROM payment_submissions WHERE id = ?",
    [submissionId]
  ))!;

  return { ok: true, submission: created };
}

/**
 * Private slip access control: accessible ONLY to an authorized Admin,
 * the order's guest with valid `orderRef + guestToken`,
 * OR the authenticated customer who owns the order (`orders.customer_id = customerId`).
 */
export async function getAuthorizedPaymentSlipObject(
  input: {
    submissionId: string;
    admin?: AdminPrincipal | null;
    customerId?: string | null;
    guestOrderRef?: string | null;
    guestToken?: string | null;
  },
  dbArg?: DbAdapter,
  storageArg?: PrivateStorageProvider
): Promise<{ submission: PaymentSubmissionRow; object: StoredObject } | null> {
  const db = dbArg ?? (await getDb());
  const storage = storageArg ?? (await getPrivateStorage());

  const submission = await db.get<PaymentSubmissionRow>(
    "SELECT * FROM payment_submissions WHERE id = ?",
    [input.submissionId]
  );
  if (!submission) return null;

  let authorized = false;
  if (input.admin && input.admin.permissions.includes("payments:verify")) {
    authorized = true;
  } else if (input.customerId) {
    const owned = await db.get<{ id: string }>(
      "SELECT id FROM orders WHERE id = ? AND customer_id = ?",
      [submission.order_id, input.customerId]
    );
    if (owned) {
      authorized = true;
    }
  }

  if (!authorized && input.guestOrderRef && input.guestToken) {
    const guestOrder = await getGuestOrderByRefAndToken(
      input.guestOrderRef,
      input.guestToken,
      db
    );
    if (guestOrder && guestOrder.id === submission.order_id) {
      authorized = true;
    }
  }

  if (!authorized) return null;

  const object = await storage.get(submission.storage_key);
  if (!object) return null;

  return { submission, object };
}

/**
 * Manual admin payment verification after confirming actual bank receipt.
 * Only this authorized action may set `orders.payment_status = 'paid'`.
 * On first transition to `paid`, reserved ready-to-ship stock is permanently consumed.
 */
export async function reviewPaymentSubmissionAdmin(
  adminId: string,
  input: {
    submissionId: string;
    decision: "approved" | "needs_review" | "rejected";
    reviewNote: string;
  },
  dbArg?: DbAdapter
): Promise<{ orderId: string; newPaymentStatus: OrderRow["payment_status"] }> {
  const db = dbArg ?? (await getDb());
  const now = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    const sub = await tx.get<PaymentSubmissionRow>(
      "SELECT * FROM payment_submissions WHERE id = ?",
      [input.submissionId]
    );
    if (!sub) throw new Error("Payment submission not found");

    const order = await tx.get<OrderRow>("SELECT * FROM orders WHERE id = ?", [sub.order_id]);
    if (!order) throw new Error("Order not found");
    if (order.payment_status === "paid" || order.payment_status === "refunded") {
      throw new Error("Payment status is already finalized (Paid/Refunded) and cannot be changed via slip review.");
    }
    if (order.fulfilment_status === "cancelled") {
      throw new Error("Cannot review payment for a cancelled order.");
    }

    const nextPaymentStatus: OrderRow["payment_status"] =
      input.decision === "approved"
        ? "paid"
        : input.decision === "needs_review"
          ? "needs_review"
          : "rejected";

    if (nextPaymentStatus === "paid") {
      // Atomically claim the `paid` transition FIRST (prevents concurrent double-consumption on D1)
      const claimPaid = await tx.run(
        `UPDATE orders
         SET payment_status = 'paid',
             reservation_expires_at = NULL,
             updated_at = ?
         WHERE id = ?
           AND payment_status NOT IN ('paid', 'refunded')
           AND fulfilment_status != 'cancelled'`,
        [now, order.id]
      );
      if (claimPaid.changes !== 1) {
        throw new Error("Order payment was already finalized or cancelled concurrently.");
      }

      const items = await tx.all<OrderItemRow>(
        "SELECT * FROM order_items WHERE order_id = ?",
        [order.id]
      );
      const consumed: Array<{ variantId: string; qty: number }> = [];
      try {
        for (const item of items) {
          if (item.fulfilment_type === "ready_to_ship") {
            const consume = await tx.run(
              `UPDATE product_variants
               SET ready_stock_qty = ready_stock_qty - ?,
                   reserved_qty = reserved_qty - ?,
                   updated_at = ?
               WHERE id = ? AND ready_stock_qty >= ? AND reserved_qty >= ?`,
              [item.quantity, item.quantity, now, item.variant_id, item.quantity, item.quantity]
            );
            if (consume.changes !== 1) {
              throw new Error(`Stock reservation state mismatch for SKU ${item.sku}`);
            }
            consumed.push({ variantId: item.variant_id, qty: item.quantity });
          }
        }
      } catch (err) {
        // Explicit compensation rollback for D1 (no interactive SQL ROLLBACK)
        for (const c of consumed) {
          await tx.run(
            `UPDATE product_variants
             SET ready_stock_qty = ready_stock_qty + ?,
                 reserved_qty = reserved_qty + ?,
                 updated_at = ?
             WHERE id = ?`,
            [c.qty, c.qty, now, c.variantId]
          );
        }
        await tx.run(
          `UPDATE orders
           SET payment_status = ?, reservation_expires_at = ?, updated_at = ?
           WHERE id = ?`,
          [order.payment_status, order.reservation_expires_at, now, order.id]
        );
        throw err;
      }
    } else {
      const claimOther = await tx.run(
        `UPDATE orders
         SET payment_status = ?, updated_at = ?
         WHERE id = ?
           AND payment_status NOT IN ('paid', 'refunded')
           AND fulfilment_status != 'cancelled'`,
        [nextPaymentStatus, now, order.id]
      );
      if (claimOther.changes !== 1) {
        throw new Error("Order payment was already finalized or cancelled concurrently.");
      }
    }

    await tx.run(
      `UPDATE payment_submissions
       SET review_status = ?, reviewed_by_admin_id = ?, reviewed_at = ?, review_note = ?
       WHERE id = ?`,
      [input.decision, adminId, now, input.reviewNote, sub.id]
    );

    const actionCode =
      nextPaymentStatus === "paid"
        ? "PAYMENT_VERIFIED_PAID"
        : nextPaymentStatus === "needs_review"
          ? "PAYMENT_MARKED_NEEDS_REVIEW"
          : "PAYMENT_REJECTED";

    await recordAuditLog(
      {
        actorType: "admin",
        actorId: adminId,
        action: actionCode,
        entityType: "order",
        entityId: order.id,
        beforeJson: JSON.stringify({ payment_status: order.payment_status }),
        afterJson: JSON.stringify({
          payment_status: nextPaymentStatus,
          submission_id: sub.id,
          review_note: input.reviewNote,
        }),
      },
      tx
    );

    return { orderId: order.id, newPaymentStatus: nextPaymentStatus };
  });
}

export async function updateOrderFulfilmentAdmin(
  adminId: string,
  orderId: string,
  newStatus: OrderRow["fulfilment_status"],
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  const now = new Date().toISOString();

  await db.withTransaction(async (tx) => {
    const order = await tx.get<OrderRow>("SELECT * FROM orders WHERE id = ?", [orderId]);
    if (!order) throw new Error("Order not found");
    if (order.fulfilment_status === newStatus) return;

    // Strict fulfilment state machine (prevents un-cancelling or shipping unpaid orders)
    if (order.fulfilment_status === "cancelled") {
      throw new Error("Cancelled orders cannot be reopened.");
    }
    if (order.fulfilment_status === "completed") {
      throw new Error("Completed orders cannot change fulfilment status.");
    }
    if (
      newStatus !== "cancelled" &&
      newStatus !== "unfulfilled" &&
      order.payment_status !== "paid"
    ) {
      throw new Error("Order must be verified as Paid before processing or shipping.");
    }

    if (newStatus === "cancelled") {
      // Atomically claim cancellation matching BOTH current fulfilment and payment status
      // to prevent concurrent Mark Paid + Cancel from double-decrementing reserved_qty on D1
      const claimCancel = await tx.run(
        `UPDATE orders
         SET fulfilment_status = 'cancelled', updated_at = ?
         WHERE id = ? AND fulfilment_status = ? AND payment_status = ?`,
        [now, orderId, order.fulfilment_status, order.payment_status]
      );
      if (claimCancel.changes !== 1) {
        throw new Error("Order status changed concurrently. Please refresh and try again.");
      }

      // If cancelling an unpaid order, release reserved stock / pre-order allocation cleanly
      if (order.payment_status !== "paid") {
        const items = await tx.all<OrderItemRow>(
          "SELECT * FROM order_items WHERE order_id = ?",
          [order.id]
        );
        for (const item of items) {
          if (item.fulfilment_type === "ready_to_ship") {
            await tx.run(
              "UPDATE product_variants SET reserved_qty = MAX(0, reserved_qty - ?), updated_at = ? WHERE id = ?",
              [item.quantity, now, item.variant_id]
            );
          } else if (item.fulfilment_type === "pre_order") {
            await tx.run(
              "UPDATE product_variants SET preorder_ordered_qty = MAX(0, preorder_ordered_qty - ?), updated_at = ? WHERE id = ?",
              [item.quantity, now, item.variant_id]
            );
          }
        }
      }
    } else {
      await tx.run(
        "UPDATE orders SET fulfilment_status = ?, updated_at = ? WHERE id = ? AND fulfilment_status = ?",
        [newStatus, now, orderId, order.fulfilment_status]
      );
    }

    await recordAuditLog(
      {
        actorType: "admin",
        actorId: adminId,
        action: "FULFILMENT_STATUS_UPDATED",
        entityType: "order",
        entityId: orderId,
        beforeJson: JSON.stringify({ fulfilment_status: order.fulfilment_status }),
        afterJson: JSON.stringify({ fulfilment_status: newStatus }),
      },
      tx
    );
  });
}

export async function addOrderShipmentAdmin(
  adminId: string,
  input: {
    orderId: string;
    carrierName: string;
    trackingNumber: string;
    notes: string;
    markAsShipped: boolean;
  },
  dbArg?: DbAdapter
): Promise<ShipmentRow> {
  const db = dbArg ?? (await getDb());
  const now = new Date().toISOString();
  const shipmentId = `shp-${generateRandomHex(8)}`;

  await db.withTransaction(async (tx) => {
    const order = await tx.get<OrderRow>("SELECT * FROM orders WHERE id = ?", [input.orderId]);
    if (!order) throw new Error("Order not found");
    if (order.fulfilment_status === "cancelled") {
      throw new Error("Cannot record shipment for a cancelled order.");
    }
    if (order.payment_status !== "paid") {
      throw new Error("Order must be verified as Paid before recording shipment tracking.");
    }

    await tx.run(
      `INSERT INTO shipments (id, order_id, carrier_name, tracking_number, shipped_at, notes, created_by_admin_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        shipmentId,
        input.orderId,
        input.carrierName,
        input.trackingNumber,
        now,
        input.notes,
        adminId,
        now,
      ]
    );

    if (input.markAsShipped && order.fulfilment_status !== "completed") {
      await tx.run(
        "UPDATE orders SET fulfilment_status = 'shipped', updated_at = ? WHERE id = ? AND fulfilment_status != 'cancelled'",
        [now, input.orderId]
      );
    }

    await recordAuditLog(
      {
        actorType: "admin",
        actorId: adminId,
        action: "SHIPMENT_RECORDED",
        entityType: "order",
        entityId: input.orderId,
        beforeJson: JSON.stringify({ fulfilment_status: order.fulfilment_status }),
        afterJson: JSON.stringify({
          shipment_id: shipmentId,
          carrier_name: input.carrierName,
          tracking_number: input.trackingNumber,
          fulfilment_status: input.markAsShipped ? "shipped" : order.fulfilment_status,
        }),
      },
      tx
    );
  });

  return (await db.get<ShipmentRow>("SELECT * FROM shipments WHERE id = ?", [shipmentId]))!;
}

export async function getOrderPaymentsAndShipments(
  orderId: string,
  dbArg?: DbAdapter
): Promise<{ submissions: PaymentSubmissionRow[]; shipments: ShipmentRow[] }> {
  const db = dbArg ?? (await getDb());
  const [submissions, shipments] = await Promise.all([
    db.all<PaymentSubmissionRow>(
      "SELECT * FROM payment_submissions WHERE order_id = ? ORDER BY created_at DESC",
      [orderId]
    ),
    db.all<ShipmentRow>(
      "SELECT * FROM shipments WHERE order_id = ? ORDER BY created_at DESC",
      [orderId]
    ),
  ]);
  return { submissions, shipments };
}

export async function getOrderFullDetailForAdmin(
  orderId: string,
  dbArg?: DbAdapter
): Promise<AdminOrderFullDetail | null> {
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db);
  const order = await db.get<OrderRow>("SELECT * FROM orders WHERE id = ?", [orderId]);
  if (!order) return null;

  const [items, extras, auditLogs] = await Promise.all([
    db.all<OrderItemRow>("SELECT * FROM order_items WHERE order_id = ?", [orderId]),
    getOrderPaymentsAndShipments(orderId, db),
    db.all<AuditLogRow>(
      "SELECT * FROM audit_logs WHERE entity_type = 'order' AND entity_id = ? ORDER BY created_at DESC",
      [orderId]
    ),
  ]);

  return {
    order,
    items,
    submissions: extras.submissions,
    shipments: extras.shipments,
    auditLogs,
  };
}
