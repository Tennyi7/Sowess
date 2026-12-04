import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applyMigrationsAndBaseRoles, createMemoryDbForTest, queryInChunks } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";
import {
  authenticateAdmin,
  changeOwnAdminPassword,
  createInitialOwnerAdmin,
  createStaffAdminUser,
  getAdminFromSessionToken,
  resetStaffAdminPassword,
  timingSafeEqualString,
  updateAdminUserDisplayName,
} from "@/lib/auth/admin-auth";
import {
  formatAdminAvailability,
  formatAdminFulfilmentStatus,
  formatAdminPaymentStatus,
  formatAdminProductStatus,
  localizeAdminError,
  normalizeAdminLocale,
} from "@/lib/admin-i18n";
import {
  formatBangkokDateTime,
  getBangkokRangeUtcBounds,
} from "@/lib/bangkok-time";
import {
  deleteProductPermanentlyAdmin,
  getAdminProductById,
  getProductOrderCounts,
  listEnrichedAuditLogs,
  updateProductAdmin,
  updateVariantStockAndPriceAdmin,
} from "@/lib/db/catalogue";
import {
  getStorefrontSettingsConfig,
  saveStorefrontSettingsAdmin,
} from "@/lib/db/storefront-settings";
import {
  createGuestOrderAtomic,
  getAdminOrderKpiSummary,
  listAdminOrders,
  listAdminOrdersPage,
  releaseExpiredReservations,
} from "@/lib/db/orders";
import {
  addOrderShipmentAdmin,
  getAuthorizedPaymentSlipObject,
  reviewPaymentSubmissionAdmin,
  submitGuestPaymentSlip,
  updateOrderFulfilmentAdmin,
} from "@/lib/db/payments";
import {
  createMemoryPrivateStorageForTest,
  createUnconfiguredStorageForTest,
} from "@/lib/storage/private-storage";
import { variantFormSchema } from "@/lib/validation/catalogue";
import { guestCheckoutSchema } from "@/lib/validation/checkout";
import {
  isStagingBannerEnabled,
  isSyntheticOrdersEnabled,
} from "@/lib/runtime-config";
import {
  buildD1SchemaAndRolesSql,
  buildD1SyntheticSeedSql,
} from "@/lib/db/d1-sql-export";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);

describe("Pre-Deployment Hardening — RBAC Page Guards, Graceful Workers Storage, Validation & Env Flags", () => {
  it("handles unconfigured Cloudflare Workers private storage gracefully without crashing (Option A, 0 THB)", async () => {
    const db = await createMemoryDbForTest();
    const unconfiguredStorage = createUnconfiguredStorageForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const created = await createGuestOrderAtomic(
      {
        idempotencyKey: "unconfigured_storage_order_01",
        locale: "th",
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "Preview Tester",
        customer_phone: "0812345678",
        customer_email: "",
        shipping_address_line: "100 Sukhumvit",
        subdistrict: "Khlong Toei",
        district: "Khlong Toei",
        province: "Bangkok",
        postal_code: "10110",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Submitting slip returns clean STORAGE_UNCONFIGURED result rather than throwing unhandled 500
    const res = await submitGuestPaymentSlip(
      {
        orderRef: created.orderRef,
        guestToken: created.guestToken!,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
      },
      db,
      unconfiguredStorage
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("STORAGE_UNCONFIGURED");
    }

    // Order remains safely in awaiting_payment
    const orderRow = await db.get<{ payment_status: string }>(
      "SELECT payment_status FROM orders WHERE id = ?",
      [created.order.id]
    );
    expect(orderRow?.payment_status).toBe("awaiting_payment");
    expect(await unconfiguredStorage.get("slips/any/test.png")).toBeNull();
  });

  it("enforces explicit RBAC permission checks on every sensitive Admin page", () => {
    const pageGuards: Array<{ relPath: string; requiredChecks: string[] }> = [
      {
        relPath: "src/app/admin/page.tsx",
        requiredChecks: ['"orders:read"', '"products:write"', '"admins:manage"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/orders/page.tsx",
        requiredChecks: ['"orders:read"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/orders/[id]/page.tsx",
        requiredChecks: ['"orders:read"', '"payments:verify"', '"fulfilment:update"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/products/page.tsx",
        requiredChecks: ['"products:write"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/products/new/page.tsx",
        requiredChecks: ['"products:write"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/products/[id]/page.tsx",
        requiredChecks: ['"products:write"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/settings/page.tsx",
        requiredChecks: ['"settings:payment_write"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/users/page.tsx",
        requiredChecks: ['"admins:manage"', "hasAnyAdminUser"],
      },
      {
        relPath: "src/app/admin/customers/page.tsx",
        requiredChecks: ['"admins:manage"', "hasAnyAdminUser"],
      },
    ];

    for (const entry of pageGuards) {
      const src = fs.readFileSync(path.resolve(process.cwd(), entry.relPath), "utf8");
      for (const check of entry.requiredChecks) {
        expect(src, `${entry.relPath} must enforce ${check}`).toContain(check);
      }
    }
  });

  it("prevents lowering preorder_cap_qty below already-ordered pre-order quantity", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);
    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "OwnerStrongPass123!" },
      db
    );

    // Place a pre-order for 2 units on syn-prod-02-var-0 (pre-order hoodie)
    const ord = await createGuestOrderAtomic(
      {
        idempotencyKey: "preorder_cap_guard_01",
        locale: "en",
        items: [{ variantId: "syn-prod-02-var-0", quantity: 2 }],
        customer_name: "Preorder Buyer",
        customer_phone: "0812345678",
        customer_email: "",
        shipping_address_line: "10 Silom",
        subdistrict: "Silom",
        district: "Bang Rak",
        province: "Bangkok",
        postal_code: "10500",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(ord.ok).toBe(true);

    // Attempting to lower preorder_cap_qty to 1 (< 2 already ordered) MUST throw
    await expect(
      updateVariantStockAndPriceAdmin(
        owner.id,
        "syn-prod-02-var-0",
        {
          price_satang: 249000,
          ready_stock_qty: 0,
          preorder_enabled: 1,
          preorder_cap_qty: 1,
          preorder_eta_th: "14 วัน",
          preorder_eta_en: "14 days",
          is_active: 1,
        },
        db
      )
    ).rejects.toThrow("already-ordered pre-order qty");
  });

  it("controls Staging Banner and is_synthetic_test via environment flags and supports full unlimited order listing", async () => {
    const prevBanner = process.env.SHOW_STAGING_BANNER;
    const prevSynth = process.env.IS_SYNTHETIC_ORDERS;

    try {
      delete process.env.SHOW_STAGING_BANNER;
      delete process.env.IS_SYNTHETIC_ORDERS;
      expect(isStagingBannerEnabled()).toBe(true);
      expect(isSyntheticOrdersEnabled()).toBe(true);

      process.env.SHOW_STAGING_BANNER = "false";
      process.env.IS_SYNTHETIC_ORDERS = "false";
      expect(isStagingBannerEnabled()).toBe(false);
      expect(isSyntheticOrdersEnabled()).toBe(false);

      const db = await createMemoryDbForTest();
      await applyMigrationsAndBaseRoles(db);
      await seedSyntheticCatalogue(db);

      const liveOrder = await createGuestOrderAtomic(
        {
          idempotencyKey: "live_mode_flag_order_01",
          locale: "th",
          items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
          customer_name: "Live Flag Test",
          customer_phone: "0812345678",
          customer_email: "",
          shipping_address_line: "10 Sukhumvit",
          subdistrict: "Khlong Toei",
          district: "Khlong Toei",
          province: "Bangkok",
          postal_code: "10110",
          delivery_note: "",
          order_note: "",
        },
        db
      );
      expect(liveOrder.ok).toBe(true);
      if (!liveOrder.ok) return;
      expect(liveOrder.order.is_synthetic_test).toBe(0);

      const allOrders = await listAdminOrders(db, null);
      expect(allOrders.length).toBe(1);
    } finally {
      if (prevBanner === undefined) delete process.env.SHOW_STAGING_BANNER;
      else process.env.SHOW_STAGING_BANNER = prevBanner;
      if (prevSynth === undefined) delete process.env.IS_SYNTHETIC_ORDERS;
      else process.env.IS_SYNTHETIC_ORDERS = prevSynth;
    }
  });

  it("configures metadataBase in RootLayout and removes unsafe-eval from production CSP", () => {
    const layoutSrc = fs.readFileSync(path.resolve(process.cwd(), "src/app/layout.tsx"), "utf8");
    expect(layoutSrc).toContain("metadataBase:");

    const nextCfgSrc = fs.readFileSync(path.resolve(process.cwd(), "next.config.ts"), "utf8");
    expect(nextCfgSrc).toContain("isProd");
    expect(nextCfgSrc).toContain(`"script-src 'self' 'unsafe-inline'"`);
  });

  it("generates idempotent Cloudflare D1 schema + synthetic seed SQL with 0 FK violations", async () => {
    const schemaSql = await buildD1SchemaAndRolesSql();
    const seedSql = await buildD1SyntheticSeedSql();

    const freshDb = await createMemoryDbForTest();
    await freshDb.exec(schemaSql);
    await freshDb.exec(seedSql);
    // Running seed a second time MUST remain idempotent (INSERT OR IGNORE)
    await freshDb.exec(seedSql);

    const roleCnt = await freshDb.get<{ c: number }>("SELECT COUNT(*) as c FROM roles");
    const prodCnt = await freshDb.get<{ c: number }>("SELECT COUNT(*) as c FROM products");
    const varCnt = await freshDb.get<{ c: number }>("SELECT COUNT(*) as c FROM product_variants");
    const fkErrors = await freshDb.all("PRAGMA foreign_key_check");

    expect(roleCnt?.c).toBe(4);
    expect(prodCnt?.c).toBe(6);
    expect(varCnt?.c).toBeGreaterThanOrEqual(10);
    expect(fkErrors.length).toBe(0);
  });

  it("defaults admin UI locale to Thai and supports Admin password change + Owner staff password reset with session revocation", async () => {
    expect(normalizeAdminLocale(undefined)).toBe("th");
    expect(normalizeAdminLocale(null)).toBe("th");
    expect(normalizeAdminLocale("th")).toBe("th");
    expect(normalizeAdminLocale("en")).toBe("en");

    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "OwnerInitPass123!" },
      db
    );
    const ownerSes1 = await authenticateAdmin("owner@sowess.local", "OwnerInitPass123!", db);
    const ownerSes2 = await authenticateAdmin("owner@sowess.local", "OwnerInitPass123!", db);
    expect(ownerSes1 && ownerSes2).toBeTruthy();

    // Wrong current password rejected
    const bad = await changeOwnAdminPassword(
      owner.id,
      "WrongOldPass123!",
      "OwnerNewPass456!",
      ownerSes1!.sessionToken,
      db
    );
    expect(bad.ok).toBe(false);

    // Valid self password change keeps current session and revokes other sessions
    const ok = await changeOwnAdminPassword(
      owner.id,
      "OwnerInitPass123!",
      "OwnerNewPass456!",
      ownerSes1!.sessionToken,
      db
    );
    expect(ok.ok).toBe(true);
    expect(await getAdminFromSessionToken(ownerSes1!.sessionToken, db)).not.toBeNull();
    expect(await getAdminFromSessionToken(ownerSes2!.sessionToken, db)).toBeNull();
    expect(await authenticateAdmin("owner@sowess.local", "OwnerNewPass456!", db)).not.toBeNull();

    // Owner resets staff admin password -> revokes staff sessions & logs audit event
    const staff = await createStaffAdminUser(
      owner.id,
      {
        email: "staff@sowess.local",
        displayName: "Staff",
        roleCode: "order_fulfilment",
        password: "StaffInitPass123!",
      },
      db
    );
    const staffSes = await authenticateAdmin("staff@sowess.local", "StaffInitPass123!", db);
    expect(staffSes).not.toBeNull();

    await resetStaffAdminPassword(owner.id, staff.id, "StaffResetPass789!", db);
    expect(await getAdminFromSessionToken(staffSes!.sessionToken, db)).toBeNull();
    expect(await authenticateAdmin("staff@sowess.local", "StaffInitPass123!", db)).toBeNull();
    expect(await authenticateAdmin("staff@sowess.local", "StaffResetPass789!", db)).not.toBeNull();
  });

  it("supports Owner display-name updates (self + staff), enriched Audit Logs with actor names, and exact Thailand (UTC+7) filter bounds", async () => {
    // 1. Verify Thailand UTC+7 date range bounds and timestamp formatting
    const dayBounds = getBangkokRangeUtcBounds({ range: "day", day: "2026-12-03" });
    expect(dayBounds.startUtcIso).toBe("2026-12-02T17:00:00.000Z");
    expect(dayBounds.endUtcIso).toBe("2026-12-03T17:00:00.000Z");

    const monthBounds = getBangkokRangeUtcBounds({ range: "month", month: "2026-12" });
    expect(monthBounds.startUtcIso).toBe("2026-11-30T17:00:00.000Z");
    expect(monthBounds.endUtcIso).toBe("2026-12-31T17:00:00.000Z");

    const yearBounds = getBangkokRangeUtcBounds({ range: "year", year: "2026" });
    expect(yearBounds.startUtcIso).toBe("2025-12-31T17:00:00.000Z");
    expect(yearBounds.endUtcIso).toBe("2026-12-31T17:00:00.000Z");

    expect(formatBangkokDateTime("2026-12-03T15:17:49.559Z")).toBe(
      "2026-12-03 22:17:49 (ICT)"
    );

    // 2. Owner renames self + staff, rejects < 2 chars, and enriches audit logs with display name
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Initial Owner", password: "OwnerInitPass123!" },
      db
    );
    const staff = await createStaffAdminUser(
      owner.id,
      {
        email: "fulfil@sowess.local",
        displayName: "Fulfilment A",
        roleCode: "order_fulfilment",
        password: "StaffInitPass123!",
      },
      db
    );

    await expect(updateAdminUserDisplayName(owner.id, owner.id, "X", db)).rejects.toThrow(
      "between 2 and 100"
    );

    await updateAdminUserDisplayName(owner.id, owner.id, "Ten Owner", db);
    await updateAdminUserDisplayName(owner.id, staff.id, "Somchai Fulfilment", db);

    const logs = await listEnrichedAuditLogs({ limit: 20 }, db);
    const renameLogs = logs.filter((l) => l.action === "ADMIN_NAME_UPDATED");
    expect(renameLogs.length).toBe(2);

    const ownerRenameLog = renameLogs.find((l) => l.entity_id === owner.id);
    const staffRenameLog = renameLogs.find((l) => l.entity_id === staff.id);
    expect(ownerRenameLog?.actor_display_name).toBe("Ten Owner");
    expect(ownerRenameLog?.actor_role_code).toBe("owner");
    expect(ownerRenameLog?.before_json).toContain("Initial Owner");
    expect(ownerRenameLog?.after_json).toContain("Ten Owner");

    expect(staffRenameLog?.actor_display_name).toBe("Ten Owner");
    expect(staffRenameLog?.actor_role_code).toBe("owner");
    expect(staffRenameLog?.before_json).toContain("Fulfilment A");
    expect(staffRenameLog?.after_json).toContain("Somchai Fulfilment");

    // 3. Date-range filtering in listEnrichedAuditLogs excludes logs outside range
    const emptyPast = await listEnrichedAuditLogs(
      {
        limit: 20,
        startUtcIso: "2020-01-01T00:00:00.000Z",
        endUtcIso: "2020-01-02T00:00:00.000Z",
      },
      db
    );
    expect(emptyPast.length).toBe(0);
  });

  it("enforces D1 100-param safe chunking, idx_orders_customer in D1 SQL, payment/fulfilment state machine, RBAC slip isolation, and SEO preservation", async () => {
    // 1. D1 SQL export contains idx_orders_customer and queryInChunks handles >100 IDs safely
    const schemaSql = await buildD1SchemaAndRolesSql();
    expect(schemaSql).toContain("CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id)");

    const db = await createMemoryDbForTest();
    const storage = createMemoryPrivateStorageForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const manyIds = Array.from({ length: 125 }, (_, i) => (i === 0 ? "syn-prod-01" : `missing-${i}`));
    const chunkedRows = await queryInChunks<{ id: string }>(
      db,
      manyIds,
      (ph) => `SELECT id FROM products WHERE id IN (${ph})`
    );
    expect(chunkedRows.map((r) => r.id)).toEqual(["syn-prod-01"]);

    // 2. Owner bootstrap sentinel blocks duplicate init & RBAC blocks order_fulfilment from viewing bank slips
    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "OwnerStrongPass123!" },
      db
    );
    await expect(
      createInitialOwnerAdmin(
        { email: "second@sowess.local", displayName: "Attacker", password: "OwnerStrongPass123!" },
        db
      )
    ).rejects.toThrow("already been initialized");

    await createStaffAdminUser(
      owner.id,
      {
        email: "pack@sowess.local",
        displayName: "Packing Staff",
        roleCode: "order_fulfilment",
        password: "StaffStrongPass123!",
      },
      db
    );
    const packAuth = await authenticateAdmin("pack@sowess.local", "StaffStrongPass123!", db);
    const ownerAuth = await authenticateAdmin("owner@sowess.local", "OwnerStrongPass123!", db);

    const ord = await createGuestOrderAtomic(
      {
        idempotencyKey: "audit_state_machine_01",
        locale: "th",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 1 }],
        customer_name: "State Machine Test",
        customer_phone: "02123456", // 8-digit phone allowed identically to saved addresses
        customer_email: "",
        shipping_address_line: "100 Rama 4",
        subdistrict: "Khlong Toei",
        district: "Khlong Toei",
        province: "Bangkok",
        postal_code: "10110",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(ord.ok).toBe(true);
    if (!ord.ok) return;

    // Unpaid order cannot be marked shipped or have tracking recorded
    await expect(
      updateOrderFulfilmentAdmin(owner.id, ord.order.id, "shipped", db)
    ).rejects.toThrow("verified as Paid");
    await expect(
      addOrderShipmentAdmin(
        owner.id,
        {
          orderId: ord.order.id,
          carrierName: "EMS",
          trackingNumber: "EF000111222TH",
          notes: "",
          markAsShipped: true,
        },
        db
      )
    ).rejects.toThrow("verified as Paid");

    const slip = await submitGuestPaymentSlip(
      {
        orderRef: ord.orderRef,
        guestToken: ord.guestToken!,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
      },
      db,
      storage
    );
    expect(slip.ok).toBe(true);
    if (!slip.ok) return;

    // order_fulfilment MUST NOT access private customer payment slips; Owner CAN
    expect(
      await getAuthorizedPaymentSlipObject(
        { submissionId: slip.submission.id, admin: packAuth!.admin },
        db,
        storage
      )
    ).toBeNull();
    expect(
      await getAuthorizedPaymentSlipObject(
        { submissionId: slip.submission.id, admin: ownerAuth!.admin },
        db,
        storage
      )
    ).not.toBeNull();

    // Approve -> Paid; attempting to downgrade Paid back to Rejected MUST fail
    await reviewPaymentSubmissionAdmin(
      owner.id,
      { submissionId: slip.submission.id, decision: "approved", reviewNote: "OK" },
      db
    );
    await expect(
      reviewPaymentSubmissionAdmin(
        owner.id,
        { submissionId: slip.submission.id, decision: "rejected", reviewNote: "Downgrade attempt" },
        db
      )
    ).rejects.toThrow("already finalized");

    // Rejected unpaid order releases stock automatically after expiry; cancelled order cannot be reopened
    const ord2 = await createGuestOrderAtomic(
      {
        idempotencyKey: "audit_rejected_expire_02",
        locale: "th",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 1 }],
        customer_name: "Rejected Slip Test",
        customer_phone: "0812345678",
        customer_email: "",
        shipping_address_line: "100 Rama 4",
        subdistrict: "Khlong Toei",
        district: "Khlong Toei",
        province: "Bangkok",
        postal_code: "10110",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(ord2.ok).toBe(true);
    if (!ord2.ok) return;
    const slip2 = await submitGuestPaymentSlip(
      {
        orderRef: ord2.orderRef,
        guestToken: ord2.guestToken!,
        fileBytes: VALID_PNG,
        declaredMime: "image/png",
      },
      db,
      storage
    );
    expect(slip2.ok).toBe(true);
    if (!slip2.ok) return;
    await reviewPaymentSubmissionAdmin(
      owner.id,
      { submissionId: slip2.submission.id, decision: "rejected", reviewNote: "Blurry" },
      db
    );
    const expiry = await releaseExpiredReservations(db, new Date(Date.now() + 3 * 3600 * 1000));
    expect(expiry.releasedOrders).toBe(1);
    await expect(
      updateOrderFulfilmentAdmin(owner.id, ord2.order.id, "unfulfilled", db)
    ).rejects.toThrow("cannot be reopened");

    // 3. SEO preservation on product edit + compare_at_satang price raise + SKU auto-uppercase + 8-digit phone
    await db.run(
      "UPDATE products SET seo_title_th = 'SEO เดิม', seo_title_en = 'Keep SEO' WHERE id = 'syn-prod-01'"
    );
    const prodBefore = (await db.get<{
      slug: string;
      title_th: string;
      title_en: string;
      description_th: string;
      description_en: string;
      category_slug: string;
      collection_slug: string;
      size_guide_th: string;
      size_guide_en: string;
      status: "active";
    }>("SELECT * FROM products WHERE id = 'syn-prod-01'"))!;
    await updateProductAdmin(owner.id, "syn-prod-01", { ...prodBefore }, db);
    const prodAfter = await db.get<{ seo_title_th: string; seo_title_en: string }>(
      "SELECT seo_title_th, seo_title_en FROM products WHERE id = 'syn-prod-01'"
    );
    expect(prodAfter?.seo_title_th).toBe("SEO เดิม");
    expect(prodAfter?.seo_title_en).toBe("Keep SEO");

    await db.run(
      "UPDATE product_variants SET compare_at_satang = 150000 WHERE id = 'syn-prod-01-var-1'"
    );
    await expect(
      updateVariantStockAndPriceAdmin(
        owner.id,
        "syn-prod-01-var-1",
        {
          price_satang: 200000, // higher than old compare_at_satang -> auto-clears compare_at_satang
          ready_stock_qty: 4,
          preorder_enabled: 0,
          preorder_cap_qty: null,
          preorder_eta_th: "",
          preorder_eta_en: "",
          is_active: 1,
        },
        db
      )
    ).resolves.toBeUndefined();

    const parsedSku = variantFormSchema.safeParse({
      sku: "sws-boxy-m",
      color_th: "ดำ",
      color_en: "Black",
      size: "M",
      price_thb: "1290",
      ready_stock_qty: 0,
      preorder_enabled: false,
      preorder_cap_qty: "",
    });
    expect(parsedSku.success).toBe(true);
    if (parsedSku.success) expect(parsedSku.data.sku).toBe("SWS-BOXY-M");

    const phoneOk = guestCheckoutSchema.safeParse({
      idempotencyKey: "phone_8_digits_check",
      locale: "th",
      items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
      customer_name: "Test User",
      customer_phone: "02123456",
      customer_email: "",
      shipping_address_line: "100 Rama 4",
      subdistrict: "A",
      district: "B",
      province: "Bangkok",
      postal_code: "10110",
      accepted_policies: true,
    });
    expect(phoneOk.success).toBe(true);
  });

  it("supports constant-time secret compare, Thai Admin status/error localization, SQL KPI aggregation, and paginated order search", async () => {
    // 1. Constant-time secret equality
    expect(await timingSafeEqualString("sowess-secret-123", "sowess-secret-123")).toBe(true);
    expect(await timingSafeEqualString("sowess-secret-123", "sowess-secret-124")).toBe(false);
    expect(await timingSafeEqualString("short", "longer-secret")).toBe(false);

    // 2. Thai/EN Admin status badges & localized errors
    expect(formatAdminPaymentStatus("th", "payment_review")).toBe("รอตรวจสลิป");
    expect(formatAdminFulfilmentStatus("th", "unfulfilled")).toBe("ยังไม่จัดส่ง");
    expect(formatAdminProductStatus("th", "active")).toContain("เปิดขาย");
    expect(formatAdminAvailability("th", "ready_to_ship")).toBe("พร้อมส่ง");
    expect(
      localizeAdminError("th", "Order must be verified as Paid before processing or shipping.")
    ).toContain("Paid");

    // 3. SQL KPI summary & paginated/filtered order listing
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const o1 = await createGuestOrderAtomic(
      {
        idempotencyKey: "kpi_page_order_01",
        locale: "th",
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "Alpha Customer",
        customer_phone: "0811111111",
        customer_email: "",
        shipping_address_line: "1 Sukhumvit",
        subdistrict: "A",
        district: "B",
        province: "Bangkok",
        postal_code: "10110",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    const o2 = await createGuestOrderAtomic(
      {
        idempotencyKey: "kpi_page_order_02",
        locale: "en",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 1 }],
        customer_name: "Beta Customer",
        customer_phone: "0822222222",
        customer_email: "",
        shipping_address_line: "2 Silom",
        subdistrict: "A",
        district: "B",
        province: "Bangkok",
        postal_code: "10500",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(o1.ok && o2.ok).toBe(true);
    if (!o1.ok || !o2.ok) return;

    const kpiAll = await getAdminOrderKpiSummary({}, db);
    expect(kpiAll.allOrdersCount).toBe(2);
    expect(kpiAll.periodOrdersCount).toBe(2);
    expect(kpiAll.grossOrderSatang).toBe(
      o1.order.grand_total_satang + o2.order.grand_total_satang
    );

    const kpiPast = await getAdminOrderKpiSummary(
      { startUtcIso: "2020-01-01T00:00:00.000Z", endUtcIso: "2020-01-02T00:00:00.000Z" },
      db
    );
    expect(kpiPast.allOrdersCount).toBe(2);
    expect(kpiPast.periodOrdersCount).toBe(0);
    expect(kpiPast.grossOrderSatang).toBe(0);

    const page1 = await listAdminOrdersPage({ page: 1, pageSize: 1 }, db);
    expect(page1.totalCount).toBe(2);
    expect(page1.totalPages).toBe(2);
    expect(page1.orders.length).toBe(1);

    const searchBeta = await listAdminOrdersPage({ search: "Beta" }, db);
    expect(searchBeta.totalCount).toBe(1);
    expect(searchBeta.orders[0]?.customer_name).toBe("Beta Customer");
  });

  it("allows permanently deleting products with zero orders while strictly blocking deletion of products with order history", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "OwnerStrongPass123!" },
      db
    );

    // Place an order containing syn-prod-01
    const ordered = await createGuestOrderAtomic(
      {
        idempotencyKey: "perm_delete_guard_01",
        locale: "th",
        items: [{ variantId: "syn-prod-01-var-0", quantity: 1 }],
        customer_name: "Order Guard Tester",
        customer_phone: "0812345678",
        customer_email: "",
        shipping_address_line: "100 Rama 9",
        subdistrict: "Huai Khwang",
        district: "Huai Khwang",
        province: "Bangkok",
        postal_code: "10310",
        delivery_note: "",
        order_note: "",
      },
      db
    );
    expect(ordered.ok).toBe(true);

    // Order counts correctly distinguish ordered vs unordered products
    const counts = await getProductOrderCounts(["syn-prod-01", "syn-prod-05"], db);
    expect(counts["syn-prod-01"]).toBe(1);
    expect(counts["syn-prod-05"] ?? 0).toBe(0);

    // Product with order history MUST NOT be permanently deleted
    await expect(deleteProductPermanentlyAdmin(owner.id, "syn-prod-01", db)).rejects.toThrow(
      "has order history"
    );
    expect(await getAdminProductById("syn-prod-01", db)).not.toBeNull();

    // Product with zero orders CAN be permanently deleted along with variants/images & audit log
    const delRes = await deleteProductPermanentlyAdmin(owner.id, "syn-prod-05", db);
    expect(delRes.deletedSlug).toBe("sample-structured-canvas-cap");
    expect(delRes.variantCount).toBeGreaterThan(0);
    expect(await getAdminProductById("syn-prod-05", db)).toBeNull();

    const logs = await listEnrichedAuditLogs({ limit: 10 }, db);
    const deleteLog = logs.find((l) => l.action === "PRODUCT_DELETED" && l.entity_id === "syn-prod-05");
    expect(deleteLog).toBeDefined();
    expect(deleteLog?.before_json).toContain("sample-structured-canvas-cap");
  });

  it("validates and saves homepage Hero Banner and social links safely while rejecting XSS URLs, Open Redirects, and SVG/spoofed images", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "OwnerStrongPass123!" },
      db
    );

    // Valid minimal 1x1 PNG bytes encoded as base64
    const validPngBytes = Uint8Array.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
      0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90,
      0x77, 0x53, 0xde,
    ]);
    const validPngDataUrl = `data:image/png;base64,${Buffer.from(validPngBytes).toString("base64")}`;

    // Reject javascript: XSS social link
    await expect(
      saveStorefrontSettingsAdmin(owner.id, { instagramUrl: "javascript:alert(1)" }, db)
    ).rejects.toThrow("must start with https://");

    // Reject insecure http:// social link
    await expect(
      saveStorefrontSettingsAdmin(owner.id, { lineUrl: "http://line.me/test" }, db)
    ).rejects.toThrow("must start with https://");

    // Reject Open Redirect CTA path
    await expect(
      saveStorefrontSettingsAdmin(owner.id, { heroPrimaryCtaHref: "//evil.example.com" }, db)
    ).rejects.toThrow("CTA link must start with a single /");

    // Reject SVG XSS payload in Hero Image
    await expect(
      saveStorefrontSettingsAdmin(
        owner.id,
        { heroImageUrl: "data:image/svg+xml;base64,PHN2Zy8+" },
        db
      )
    ).rejects.toThrow("Hero image must be a valid");

    // Reject spoofed PNG magic bytes
    await expect(
      saveStorefrontSettingsAdmin(
        owner.id,
        { heroImageUrl: `data:image/png;base64,${Buffer.from("NOT_A_PNG").toString("base64")}` },
        db
      )
    ).rejects.toThrow("Hero image must be a valid");

    // Save valid Hero Banner + Social links
    const saved = await saveStorefrontSettingsAdmin(
      owner.id,
      {
        heroEyebrowTh: "DROP 02 — BANGKOK",
        heroTitleTh: "SOWESS ARCHIVE",
        heroSubtitleTh: "คอลเลกชันใหม่ล่าสุดจากกรุงเทพฯ",
        heroPrimaryCtaHref: "/collections/drop-02",
        heroSecondaryCtaHref: "/shop",
        heroImageUrl: validPngDataUrl,
        heroOverlayOpacity: 99, // clamped safely to 85
        instagramHandle: "@sowess.bkk",
        instagramUrl: "https://www.instagram.com/sowess.bkk/",
        lineHandle: "@sowess.bkk",
        lineUrl: "https://line.me/R/ti/p/@sowess.bkk",
        contactEmail: "hello@sowessbkk.com",
      },
      db
    );
    expect(saved.heroOverlayOpacity).toBe(85);
    expect(saved.heroImageUrl).toBe(validPngDataUrl);

    const loaded = await getStorefrontSettingsConfig(db);
    expect(loaded.heroTitleTh).toBe("SOWESS ARCHIVE");
    expect(loaded.lineUrl).toBe("https://line.me/R/ti/p/@sowess.bkk");
    expect(loaded.contactEmail).toBe("hello@sowessbkk.com");

    // Audit log records metadata only (never bloats D1 with raw base64 image payload)
    const logs = await listEnrichedAuditLogs({ limit: 5 }, db);
    const sfLog = logs.find((l) => l.action === "STOREFRONT_SETTINGS_UPDATED");
    expect(sfLog).toBeDefined();
    expect(sfLog?.after_json).toContain('"hasHeroImage":true');
    expect(sfLog?.after_json).not.toContain("data:image/png;base64");
  });
});
