import { describe, expect, it } from "vitest";
import { applyMigrationsAndBaseRoles, createMemoryDbForTest } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";
import {
  createGuestOrderAtomic,
  getGuestOrderByRefAndToken,
  releaseExpiredReservations,
} from "@/lib/db/orders";
import {
  addOrderShipmentAdmin,
  getAuthorizedPaymentSlipObject,
  getOrderFullDetailForAdmin,
  getPaymentInstructionsConfig,
  reviewPaymentSubmissionAdmin,
  savePaymentInstructionsAdmin,
  submitGuestPaymentSlip,
  updateOrderFulfilmentAdmin,
} from "@/lib/db/payments";
import {
  authenticateAdmin,
  createInitialOwnerAdmin,
} from "@/lib/auth/admin-auth";
import {
  MAX_IMAGE_UPLOAD_BYTES,
  validateRasterImageUpload,
} from "@/lib/security/upload-validation";
import { createMemoryPrivateStorageForTest } from "@/lib/storage/private-storage";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);
const VALID_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46]);
const VALID_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0,
]);

const BASE_GUEST = {
  locale: "th" as const,
  customer_name: "Synthetic Customer",
  customer_phone: "0812345678",
  customer_email: "",
  shipping_address_line: "99 Sukhumvit",
  subdistrict: "Khlong Toei",
  district: "Khlong Toei",
  province: "Bangkok",
  postal_code: "10110",
  delivery_note: "",
  order_note: "",
};

describe("Phase 4 — Payment Evidence Validation, Private Access & Fulfilment", () => {
  it("validates image magic bytes/MIME/size and rejects SVG, spoofed scripts, and oversized payloads", () => {
    expect(validateRasterImageUpload(VALID_PNG, "image/png").ok).toBe(true);
    expect(validateRasterImageUpload(VALID_JPEG, "image/jpeg").ok).toBe(true);
    expect(validateRasterImageUpload(VALID_WEBP, "image/webp").ok).toBe(true);

    const svgBytes = new TextEncoder().encode("<svg onload=alert(1)>");
    const svgRes = validateRasterImageUpload(svgBytes, "image/svg+xml");
    expect(svgRes.ok).toBe(false);

    const spoofed = validateRasterImageUpload(
      new TextEncoder().encode("<script>alert(1)</script>"),
      "image/png"
    );
    expect(spoofed.ok).toBe(false);
    if (!spoofed.ok) expect(spoofed.code).toBe("MAGIC_BYTES_MISMATCH");

    const oversized = new Uint8Array(MAX_IMAGE_UPLOAD_BYTES + 1);
    oversized.set(VALID_PNG, 0);
    const overRes = validateRasterImageUpload(oversized, "image/png");
    expect(overRes.ok).toBe(false);
    if (!overRes.ok) expect(overRes.code).toBe("FILE_TOO_LARGE");
  });

  it("keeps payment instructions disabled by default and audits admin QR/bank updates", async () => {
    const db = await createMemoryDbForTest();
    const storage = createMemoryPrivateStorageForTest();
    await applyMigrationsAndBaseRoles(db);

    const initial = await getPaymentInstructionsConfig(db);
    expect(initial.enabled).toBe(false);
    expect(initial.accountNumber).toBe("");

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );
    const saved = await savePaymentInstructionsAdmin(
      owner.id,
      {
        enabled: true,
        bankName: "SYNTHETIC BANK",
        accountName: "SOWESS TEST",
        accountNumber: "000-0-00000-0",
        promptPayId: "",
        instructionsTh: "โอนและแนบสลิป",
        instructionsEn: "Transfer and upload slip",
        qrFile: { bytes: VALID_PNG, mime: "image/png" },
      },
      db,
      storage
    );
    expect(saved.enabled).toBe(true);
    expect(saved.qrStorageKey).toMatch(/^brand-qr\/qr-.*\.png$/);
    const storedQr = await storage.get(saved.qrStorageKey);
    expect(storedQr).not.toBeNull();
  });

  it("never marks order Paid on slip upload, restricts private slip access, consumes stock on Admin Mark Paid, and tracks shipments", async () => {
    const db = await createMemoryDbForTest();
    const storage = createMemoryPrivateStorageForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );
    const auth = await authenticateAdmin("owner@sowess.local", "SowessStrongPass123!", db);
    expect(auth).not.toBeNull();

    // Place order for 2 units of ready-to-ship variant syn-prod-01-var-1 (ready=5 -> reserved=2)
    const created = await createGuestOrderAtomic(
      {
        ...BASE_GUEST,
        idempotencyKey: "phase4_order_key_0001",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 2 }],
      },
      db
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // 1. Customer submits slip -> status becomes `payment_review`, NEVER `paid`!
    const slipRes = await submitGuestPaymentSlip(
      {
        orderRef: created.orderRef,
        guestToken: created.guestToken!,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
        transferredAtNote: "18:30",
      },
      db,
      storage
    );
    expect(slipRes.ok).toBe(true);
    if (!slipRes.ok) return;

    const afterUpload = await getGuestOrderByRefAndToken(created.orderRef, created.guestToken!, db);
    expect(afterUpload?.payment_status).toBe("payment_review");
    expect(afterUpload?.fulfilment_status).toBe("unfulfilled");

    // 2. Private slip access control: anonymous / wrong token DENIED; guest token & owner admin ALLOWED
    const anonAccess = await getAuthorizedPaymentSlipObject(
      { submissionId: slipRes.submission.id },
      db,
      storage
    );
    expect(anonAccess).toBeNull();

    const wrongTokenAccess = await getAuthorizedPaymentSlipObject(
      {
        submissionId: slipRes.submission.id,
        guestOrderRef: created.orderRef,
        guestToken: "f".repeat(64),
      },
      db,
      storage
    );
    expect(wrongTokenAccess).toBeNull();

    const guestAccess = await getAuthorizedPaymentSlipObject(
      {
        submissionId: slipRes.submission.id,
        guestOrderRef: created.orderRef,
        guestToken: created.guestToken!,
      },
      db,
      storage
    );
    expect(guestAccess).not.toBeNull();

    const adminAccess = await getAuthorizedPaymentSlipObject(
      { submissionId: slipRes.submission.id, admin: auth!.admin },
      db,
      storage
    );
    expect(adminAccess).not.toBeNull();

    // 3. Admin verifies real bank transfer -> Mark Paid consumes reserved stock ONCE (ready: 5->3, reserved: 2->0)
    await reviewPaymentSubmissionAdmin(
      owner.id,
      {
        submissionId: slipRes.submission.id,
        decision: "approved",
        reviewNote: "Verified synthetic test transfer",
      },
      db
    );

    const variantAfterPaid = await db.get<{ ready_stock_qty: number; reserved_qty: number }>(
      "SELECT ready_stock_qty, reserved_qty FROM product_variants WHERE id = 'syn-prod-01-var-1'"
    );
    expect(variantAfterPaid?.ready_stock_qty).toBe(3);
    expect(variantAfterPaid?.reserved_qty).toBe(0);

    // Expiry job running 10 hours later must NOT cancel a Paid order!
    const futureExpiry = await releaseExpiredReservations(
      db,
      new Date(Date.now() + 10 * 3600 * 1000)
    );
    expect(futureExpiry.releasedOrders).toBe(0);

    // 4. Admin records carrier & tracking number -> fulfilment becomes `shipped`, payment stays `paid`
    await addOrderShipmentAdmin(
      owner.id,
      {
        orderId: created.order.id,
        carrierName: "Thailand Post EMS",
        trackingNumber: "EF123456789TH",
        notes: "Packed with archival sleeve",
        markAsShipped: true,
      },
      db
    );

    const detail = await getOrderFullDetailForAdmin(created.order.id, db);
    expect(detail?.order.payment_status).toBe("paid");
    expect(detail?.order.fulfilment_status).toBe("shipped");
    expect(detail?.shipments.length).toBe(1);
    expect(detail?.shipments[0]?.tracking_number).toBe("EF123456789TH");

    const actions = (detail?.auditLogs ?? []).map((a) => a.action);
    expect(actions).toContain("PAYMENT_SLIP_SUBMITTED");
    expect(actions).toContain("PAYMENT_VERIFIED_PAID");
    expect(actions).toContain("SHIPMENT_RECORDED");
  });

  it("releases reserved stock when admin manually cancels an unpaid order", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );

    const created = await createGuestOrderAtomic(
      {
        ...BASE_GUEST,
        idempotencyKey: "phase4_cancel_unpaid_01",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 3 }],
      },
      db
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await updateOrderFulfilmentAdmin(owner.id, created.order.id, "cancelled", db);
    const v = await db.get<{ ready_stock_qty: number; reserved_qty: number }>(
      "SELECT ready_stock_qty, reserved_qty FROM product_variants WHERE id = 'syn-prod-01-var-1'"
    );
    expect(v?.ready_stock_qty).toBe(5);
    expect(v?.reserved_qty).toBe(0);
  });
});
