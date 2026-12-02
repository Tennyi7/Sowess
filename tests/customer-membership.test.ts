import { describe, expect, it } from "vitest";
import { applyMigrationsAndBaseRoles, createMemoryDbForTest } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";
import { createInitialOwnerAdmin } from "@/lib/auth/admin-auth";
import {
  authenticateCustomer,
  changeCustomerPassword,
  consumeCustomerPasswordResetToken,
  createCustomerPasswordResetLinkAdmin,
  deleteCustomerAccountPdpa,
  getCustomerFromSessionToken,
  registerCustomer,
  requireCustomerSession,
} from "@/lib/auth/customer-auth";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  getCustomerOrderByRef,
  getCustomerProfile,
  listCustomerAddresses,
  listCustomerOrders,
  setDefaultCustomerAddress,
  updateCustomerAddress,
  updateCustomerProfile,
} from "@/lib/db/customers";
import { createGuestOrderAtomic, getGuestOrderByRefAndToken } from "@/lib/db/orders";
import { getAuthorizedPaymentSlipObject, submitGuestPaymentSlip } from "@/lib/db/payments";
import { createMemoryPrivateStorageForTest } from "@/lib/storage/private-storage";
import { exportDatabaseSnapshot, restoreDatabaseSnapshot } from "@/lib/db/backup";
import robots from "@/app/robots";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);

describe("Customer Membership — Auth, Isolation, Option A Reset, PDPA & Guest Preservation", () => {
  it("registers customers with PBKDF2-SHA256 hash (never plaintext), prevents duplicate email, and authenticates sessions", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const rawPass = "MemberPass2026!";
    const reg = await registerCustomer(
      { email: "Alice@Example.com", fullName: "Alice Sowess", phone: "0812345678", password: rawPass },
      db
    );
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    // Verify stored password hash is PBKDF2-SHA256 and never plaintext
    const row = await db.get<{ email: string; password_hash: string }>(
      "SELECT email, password_hash FROM customers WHERE id = ?",
      [reg.customer.id]
    );
    expect(row?.email).toBe("alice@example.com");
    expect(row?.password_hash.startsWith("pbkdf2_sha256$")).toBe(true);
    expect(row?.password_hash).not.toContain(rawPass);

    // Duplicate email rejected cleanly
    const dup = await registerCustomer(
      { email: "alice@example.com", fullName: "Duplicate", password: rawPass },
      db
    );
    expect(dup.ok).toBe(false);

    // Valid session resolves customer; invalid/null rejected
    const resolved = await requireCustomerSession(reg.sessionToken, db);
    expect(resolved.id).toBe(reg.customer.id);
    await expect(requireCustomerSession(null, db)).rejects.toThrow("UNAUTHORIZED_CUSTOMER");

    // Wrong password rejected; correct password authenticates
    expect(await authenticateCustomer("alice@example.com", "WrongPass999!", db)).toBeNull();
    const auth = await authenticateCustomer("alice@example.com", rawPass, db);
    expect(auth?.customer.id).toBe(reg.customer.id);
  });

  it("enforces strict Customer-to-Customer Data Isolation across addresses, orders, and private payment slips", async () => {
    const db = await createMemoryDbForTest();
    const storage = createMemoryPrivateStorageForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const regA = await registerCustomer(
      { email: "cust-a@example.com", fullName: "Customer A", password: "StrongPassA123!" },
      db
    );
    const regB = await registerCustomer(
      { email: "cust-b@example.com", fullName: "Customer B", password: "StrongPassB123!" },
      db
    );
    expect(regA.ok && regB.ok).toBe(true);
    if (!regA.ok || !regB.ok) return;

    // Customer A creates a saved Thai shipping address
    const addrA = await createCustomerAddress(
      regA.customer.id,
      {
        label: "Home",
        recipient_name: "Customer A",
        phone: "0811111111",
        address_line: "101 Sukhumvit",
        subdistrict: "Khlong Toei",
        district: "Khlong Toei",
        province: "Bangkok",
        postal_code: "10110",
        is_default: true,
      },
      db
    );
    expect(addrA.is_default).toBe(1);

    // Customer B CANNOT update, set default, or delete Customer A's address
    const crossUpdate = await updateCustomerAddress(
      regB.customer.id,
      addrA.id,
      {
        label: "Hijacked",
        recipient_name: "Hacker",
        phone: "0899999999",
        address_line: "999 Evil Rd",
        subdistrict: "A",
        district: "B",
        province: "Bangkok",
        postal_code: "10110",
        is_default: true,
      },
      db
    );
    expect(crossUpdate).toBeNull();
    expect(await setDefaultCustomerAddress(regB.customer.id, addrA.id, db)).toBe(false);
    expect(await deleteCustomerAddress(regB.customer.id, addrA.id, db)).toBe(false);
    expect((await listCustomerAddresses(regA.customer.id, db)).length).toBe(1);
    expect((await listCustomerAddresses(regB.customer.id, db)).length).toBe(0);

    // Customer A places an order while logged in
    const orderA = await createGuestOrderAtomic(
      {
        idempotencyKey: "member_order_a_001",
        locale: "th",
        customer_id: regA.customer.id,
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "Customer A",
        customer_phone: "0811111111",
        customer_email: "cust-a@example.com",
        shipping_address_line: "101 Sukhumvit",
        subdistrict: "Khlong Toei",
        district: "Khlong Toei",
        province: "Bangkok",
        postal_code: "10110",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(orderA.ok).toBe(true);
    if (!orderA.ok) return;

    // Customer A sees their order; Customer B sees 0 orders and CANNOT fetch Order A
    expect((await listCustomerOrders(regA.customer.id, db)).length).toBe(1);
    expect((await listCustomerOrders(regB.customer.id, db)).length).toBe(0);
    expect(await getCustomerOrderByRef(regA.customer.id, orderA.orderRef, db)).not.toBeNull();
    expect(await getCustomerOrderByRef(regB.customer.id, orderA.orderRef, db)).toBeNull();

    // Customer B CANNOT upload a payment slip onto Customer A's order
    const crossUpload = await submitGuestPaymentSlip(
      {
        orderRef: orderA.orderRef,
        customerId: regB.customer.id,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
      },
      db,
      storage
    );
    expect(crossUpload.ok).toBe(false);
    if (!crossUpload.ok) {
      expect(crossUpload.code).toBe("UNAUTHORIZED_ORDER");
    }

    // Customer A CAN upload a slip using authenticated session (no guestToken required)
    const ownUpload = await submitGuestPaymentSlip(
      {
        orderRef: orderA.orderRef,
        customerId: regA.customer.id,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
      },
      db,
      storage
    );
    expect(ownUpload.ok).toBe(true);
    if (!ownUpload.ok) return;

    // Customer A CAN read their own slip; Customer B CANNOT read Customer A's slip
    const slipByA = await getAuthorizedPaymentSlipObject(
      { submissionId: ownUpload.submission.id, customerId: regA.customer.id },
      db,
      storage
    );
    const slipByB = await getAuthorizedPaymentSlipObject(
      { submissionId: ownUpload.submission.id, customerId: regB.customer.id },
      db,
      storage
    );
    expect(slipByA).not.toBeNull();
    expect(slipByB).toBeNull();
  });

  it("preserves Guest Checkout with customer_id = null independently of membership", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const guestOrder = await createGuestOrderAtomic(
      {
        idempotencyKey: "pure_guest_order_001",
        locale: "en",
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "Walk-in Guest",
        customer_phone: "0822222222",
        customer_email: "",
        shipping_address_line: "45 Silom",
        subdistrict: "Silom",
        district: "Bang Rak",
        province: "Bangkok",
        postal_code: "10500",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(guestOrder.ok).toBe(true);
    if (!guestOrder.ok) return;

    expect(guestOrder.order.customer_id ?? null).toBeNull();
    const fetched = await getGuestOrderByRefAndToken(
      guestOrder.orderRef,
      guestOrder.guestToken!,
      db
    );
    expect(fetched?.order_ref).toBe(guestOrder.orderRef);
  });

  it("changes password securely (verifies old password and revokes other active sessions)", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const reg = await registerCustomer(
      { email: "sec@example.com", fullName: "Sec User", password: "InitialPass123!" },
      db
    );
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    const secondLogin = await authenticateCustomer("sec@example.com", "InitialPass123!", db);
    expect(secondLogin).not.toBeNull();

    // Wrong current password rejected
    const bad = await changeCustomerPassword(
      reg.customer.id,
      "WrongOldPass123!",
      "UpdatedPass456!",
      reg.sessionToken,
      db
    );
    expect(bad.ok).toBe(false);

    // Valid password change keeps current session and revokes second device's session
    const ok = await changeCustomerPassword(
      reg.customer.id,
      "InitialPass123!",
      "UpdatedPass456!",
      reg.sessionToken,
      db
    );
    expect(ok.ok).toBe(true);

    expect(await getCustomerFromSessionToken(reg.sessionToken, db)).not.toBeNull();
    expect(await getCustomerFromSessionToken(secondLogin!.sessionToken, db)).toBeNull();
    expect(await authenticateCustomer("sec@example.com", "InitialPass123!", db)).toBeNull();
    expect(await authenticateCustomer("sec@example.com", "UpdatedPass456!", db)).not.toBeNull();
  });

  it("supports Option A 15-minute single-use Owner Admin password reset link and rejects expired/reused tokens", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "OwnerStrongPass123!" },
      db
    );
    const reg = await registerCustomer(
      { email: "forgot@example.com", fullName: "Forgot User", password: "OldPassword123!" },
      db
    );
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    const t0 = new Date("2026-12-02T10:00:00.000Z");
    const issued = await createCustomerPasswordResetLinkAdmin(owner.id, reg.customer.id, db, t0);
    expect(issued.rawToken).toMatch(/^[a-f0-9]{64}$/);

    // Verify expired (> 15 min) is rejected
    const tExpired = new Date("2026-12-02T10:16:00.000Z");
    const expiredRes = await consumeCustomerPasswordResetToken(
      issued.rawToken,
      "NewPassword999!",
      db,
      tExpired
    );
    expect(expiredRes.ok).toBe(false);

    // Valid within 15 min succeeds, updates password, and revokes old session
    const tValid = new Date("2026-12-02T10:05:00.000Z");
    const okRes = await consumeCustomerPasswordResetToken(
      issued.rawToken,
      "NewPassword999!",
      db,
      tValid
    );
    expect(okRes.ok).toBe(true);
    expect(await getCustomerFromSessionToken(reg.sessionToken, db)).toBeNull();
    expect(await authenticateCustomer("forgot@example.com", "NewPassword999!", db)).not.toBeNull();

    // Replay / single-use check: reusing the exact same token MUST fail
    const replayRes = await consumeCustomerPasswordResetToken(
      issued.rawToken,
      "AnotherPass888!",
      db,
      tValid
    );
    expect(replayRes.ok).toBe(false);

    // Verify both issue and completion were recorded in audit_logs
    const audits = await db.all<{ action: string }>(
      "SELECT action FROM audit_logs WHERE entity_type = 'customer' AND entity_id = ?",
      [reg.customer.id]
    );
    const actions = audits.map((a) => a.action);
    expect(actions).toContain("CUSTOMER_PASSWORD_RESET_ISSUED");
    expect(actions).toContain("CUSTOMER_PASSWORD_RESET_COMPLETED");
  });

  it("supports PDPA self-service account erasure and full 17-table backup/restore with 0 FK violations", async () => {
    const sourceDb = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(sourceDb);
    await seedSyntheticCatalogue(sourceDb);

    const reg = await registerCustomer(
      { email: "pdpa@example.com", fullName: "PDPA Member", phone: "0833333333", password: "PdpaStrong123!" },
      sourceDb
    );
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    await updateCustomerProfile(
      reg.customer.id,
      { fullName: "PDPA Member Updated", phone: "0844444444" },
      sourceDb
    );
    expect((await getCustomerProfile(reg.customer.id, sourceDb))?.full_name).toBe(
      "PDPA Member Updated"
    );

    await createCustomerAddress(
      reg.customer.id,
      {
        label: "Office",
        recipient_name: "PDPA Member",
        phone: "0844444444",
        address_line: "88 Sathorn",
        subdistrict: "Yan Nawa",
        district: "Sathon",
        province: "Bangkok",
        postal_code: "10120",
        is_default: true,
      },
      sourceDb
    );

    const order = await createGuestOrderAtomic(
      {
        idempotencyKey: "pdpa_order_001",
        locale: "th",
        customer_id: reg.customer.id,
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "PDPA Member",
        customer_phone: "0844444444",
        customer_email: "pdpa@example.com",
        shipping_address_line: "88 Sathorn",
        subdistrict: "Yan Nawa",
        district: "Sathon",
        province: "Bangkok",
        postal_code: "10120",
        delivery_note: "",
        order_note: "",
      },
      sourceDb
    );
    expect(order.ok).toBe(true);
    if (!order.ok) return;

    // Export & Restore all 17 tables BEFORE deletion to verify customer tables round-trip with 0 FK violations
    const snapshot = await exportDatabaseSnapshot(sourceDb);
    expect(Object.keys(snapshot.tables)).toContain("customers");
    expect(Object.keys(snapshot.tables)).toContain("customer_addresses");
    expect(Object.keys(snapshot.tables)).toContain("customer_sessions");
    expect(Object.keys(snapshot.tables)).toContain("customer_password_resets");

    const restoredDb = await createMemoryDbForTest();
    const restored = await restoreDatabaseSnapshot(restoredDb, snapshot);
    expect(restored.fkViolations).toBe(0);
    expect(
      (await restoredDb.get<{ c: number }>("SELECT COUNT(*) as c FROM customers"))?.c
    ).toBe(1);
    expect(
      (await restoredDb.get<{ c: number }>("SELECT COUNT(*) as c FROM customer_addresses"))?.c
    ).toBe(1);

    // Execute PDPA deletion on sourceDb
    const del = await deleteCustomerAccountPdpa(reg.customer.id, "PdpaStrong123!", sourceDb);
    expect(del.ok).toBe(true);

    // Addresses & sessions wiped; future login blocked; order preserved but unlinked
    expect((await listCustomerAddresses(reg.customer.id, sourceDb)).length).toBe(0);
    expect(await getCustomerFromSessionToken(reg.sessionToken, sourceDb)).toBeNull();
    expect(await authenticateCustomer("pdpa@example.com", "PdpaStrong123!", sourceDb)).toBeNull();

    const unlinkedOrder = await sourceDb.get<{ customer_id: string | null }>(
      "SELECT customer_id FROM orders WHERE id = ?",
      [order.order.id]
    );
    expect(unlinkedOrder?.customer_id).toBeNull();

    // Verify robots.txt blocks member account routes
    const robotsCfg = robots();
    const rules = Array.isArray(robotsCfg.rules) ? robotsCfg.rules : [robotsCfg.rules];
    const disallow = rules.flatMap((r) =>
      Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []
    );
    expect(disallow).toContain("/th/account");
    expect(disallow).toContain("/en/account");
  });
});
