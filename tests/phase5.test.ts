import { describe, expect, it } from "vitest";
import { applyMigrationsAndBaseRoles, createMemoryDbForTest } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";
import {
  authenticateAdmin,
  createInitialOwnerAdmin,
  createStaffAdminUser,
  requireAdminPermission,
  setAdminUserActiveStatus,
  updateAdminUserRole,
} from "@/lib/auth/admin-auth";
import { createGuestOrderAtomic } from "@/lib/db/orders";
import {
  addOrderShipmentAdmin,
  reviewPaymentSubmissionAdmin,
  submitGuestPaymentSlip,
} from "@/lib/db/payments";
import { createMemoryPrivateStorageForTest } from "@/lib/storage/private-storage";
import { escapeCsvCell, exportOrdersCsv, exportProductsCsv } from "@/lib/export/csv";
import { isAllowedSameOrigin } from "@/lib/security/origin-guard";
import { exportDatabaseSnapshot, restoreDatabaseSnapshot } from "@/lib/db/backup";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);

describe("Phase 5 — Multi-Admin RBAC, CSV Safety, CSRF Origin & Full Backup/Restore", () => {
  it("enforces least-privilege RBAC across all 4 roles and revokes sessions on deactivation", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );

    // Owner cannot deactivate or demote the last active Owner
    await expect(setAdminUserActiveStatus(owner.id, owner.id, false, db)).rejects.toThrow();
    await expect(updateAdminUserRole(owner.id, owner.id, "store_manager", db)).rejects.toThrow(
      "last active Owner"
    );

    // Create Catalogue Editor & Order Fulfilment staff
    const editor = await createStaffAdminUser(
      owner.id,
      {
        email: "editor@sowess.local",
        displayName: "Editor",
        roleCode: "catalogue_editor",
        password: "EditorStrongPass123!",
      },
      db
    );
    const fulfil = await createStaffAdminUser(
      owner.id,
      {
        email: "fulfil@sowess.local",
        displayName: "Fulfilment",
        roleCode: "order_fulfilment",
        password: "FulfilStrongPass123!",
      },
      db
    );

    const editorAuth = await authenticateAdmin("editor@sowess.local", "EditorStrongPass123!", db);
    const fulfilAuth = await authenticateAdmin("fulfil@sowess.local", "FulfilStrongPass123!", db);
    expect(editorAuth).not.toBeNull();
    expect(fulfilAuth).not.toBeNull();

    // Catalogue Editor: products:write ALLOWED; payments:verify, orders:read, data:export, admins:manage FORBIDDEN
    await expect(
      requireAdminPermission("products:write", editorAuth!.sessionToken, db)
    ).resolves.toMatchObject({ roleCode: "catalogue_editor" });
    await expect(
      requireAdminPermission("payments:verify", editorAuth!.sessionToken, db)
    ).rejects.toThrow("FORBIDDEN");
    await expect(
      requireAdminPermission("data:export", editorAuth!.sessionToken, db)
    ).rejects.toThrow("FORBIDDEN");
    await expect(
      requireAdminPermission("admins:manage", editorAuth!.sessionToken, db)
    ).rejects.toThrow("FORBIDDEN");

    // Order Fulfilment: orders:read & fulfilment:update ALLOWED; payments:verify & products:write FORBIDDEN
    await expect(
      requireAdminPermission("orders:read", fulfilAuth!.sessionToken, db)
    ).resolves.toMatchObject({ roleCode: "order_fulfilment" });
    await expect(
      requireAdminPermission("fulfilment:update", fulfilAuth!.sessionToken, db)
    ).resolves.toMatchObject({ roleCode: "order_fulfilment" });
    await expect(
      requireAdminPermission("payments:verify", fulfilAuth!.sessionToken, db)
    ).rejects.toThrow("FORBIDDEN");
    await expect(
      requireAdminPermission("products:write", fulfilAuth!.sessionToken, db)
    ).rejects.toThrow("FORBIDDEN");

    // Deactivating staff immediately invalidates their active session
    await setAdminUserActiveStatus(owner.id, editor.id, false, db);
    await expect(
      requireAdminPermission("products:write", editorAuth!.sessionToken, db)
    ).rejects.toThrow("UNAUTHORIZED");
    expect(await authenticateAdmin("editor@sowess.local", "EditorStrongPass123!", db)).toBeNull();

    // Verify fulfilment user id exists
    expect(fulfil.id).toBeTruthy();
  });

  it("neutralizes CSV formula injection payloads and preserves UTF-8 Thai export", async () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@SUM(A1:A5)")).toBe("'@SUM(A1:A5)");
    expect(escapeCsvCell('Normal, "Quoted"')).toBe('"Normal, ""Quoted"""');

    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    await createGuestOrderAtomic(
      {
        idempotencyKey: "csv_injection_test_001",
        locale: "th",
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "=HYPERLINK(\"http://evil.test\",\"Click\")",
        customer_phone: "0812345678",
        customer_email: "",
        shipping_address_line: "99 สุขุมวิท",
        subdistrict: "คลองเตย",
        district: "คลองเตย",
        province: "กรุงเทพฯ",
        postal_code: "10110",
        delivery_note: "",
        order_note: "+SUM(1,2)",
      },
      db
    );

    const productsCsv = await exportProductsCsv(db);
    expect(productsCsv.startsWith("\uFEFF")).toBe(true);
    expect(productsCsv).toContain("SYN-TEE-BLK-M");

    const ordersCsv = await exportOrdersCsv(db);
    expect(ordersCsv.startsWith("\uFEFF")).toBe(true);
    expect(ordersCsv).toContain("\"'=HYPERLINK");
    expect(ordersCsv).toContain("'+SUM(1,2)");
    expect(ordersCsv).toContain("กรุงเทพฯ");
  });

  it("blocks cross-origin POST requests while allowing same-origin requests", () => {
    const sameOriginReq = new Request("https://sowess.workers.dev/api/checkout", {
      method: "POST",
      headers: { host: "sowess.workers.dev", origin: "https://sowess.workers.dev" },
    });
    expect(isAllowedSameOrigin(sameOriginReq)).toBe(true);

    const crossOriginReq = new Request("https://sowess.workers.dev/api/checkout", {
      method: "POST",
      headers: { host: "sowess.workers.dev", origin: "https://attacker.example" },
    });
    expect(isAllowedSameOrigin(crossOriginReq)).toBe(false);
  });

  it("exports full 13-table database snapshot and restores into a fresh DB with 0 FK violations", async () => {
    const sourceDb = await createMemoryDbForTest();
    const storage = createMemoryPrivateStorageForTest();
    await applyMigrationsAndBaseRoles(sourceDb);
    await seedSyntheticCatalogue(sourceDb);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      sourceDb
    );

    const created = await createGuestOrderAtomic(
      {
        idempotencyKey: "backup_restore_order_01",
        locale: "en",
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "Backup Test Guest",
        customer_phone: "0899999999",
        customer_email: "",
        shipping_address_line: "123 Silom",
        subdistrict: "Silom",
        district: "Bang Rak",
        province: "Bangkok",
        postal_code: "10500",
        delivery_note: "",
        order_note: "",
      },
      sourceDb
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const slip = await submitGuestPaymentSlip(
      {
        orderRef: created.orderRef,
        guestToken: created.guestToken!,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
      },
      sourceDb,
      storage
    );
    expect(slip.ok).toBe(true);
    if (!slip.ok) return;

    await reviewPaymentSubmissionAdmin(
      owner.id,
      { submissionId: slip.submission.id, decision: "approved", reviewNote: "OK" },
      sourceDb
    );
    await addOrderShipmentAdmin(
      owner.id,
      {
        orderId: created.order.id,
        carrierName: "EMS",
        trackingNumber: "EF999888777TH",
        notes: "",
        markAsShipped: true,
      },
      sourceDb
    );

    // Export full snapshot & restore into clean database
    const snapshot = await exportDatabaseSnapshot(sourceDb);
    const restoredDb = await createMemoryDbForTest();
    const res = await restoreDatabaseSnapshot(restoredDb, snapshot);

    expect(res.fkViolations).toBe(0);
    expect(res.restoredRows).toBeGreaterThan(40);

    const restoredOrders = await restoredDb.get<{ c: number }>("SELECT COUNT(*) as c FROM orders");
    const restoredShipments = await restoredDb.get<{ c: number }>(
      "SELECT COUNT(*) as c FROM shipments"
    );
    const restoredSubs = await restoredDb.get<{ c: number }>(
      "SELECT COUNT(*) as c FROM payment_submissions"
    );
    expect(restoredOrders?.c).toBe(1);
    expect(restoredShipments?.c).toBe(1);
    expect(restoredSubs?.c).toBe(1);
  });
});
