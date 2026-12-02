import { describe, expect, it } from "vitest";
import { formatThb, parseThbToSatang, satangToThbString } from "@/lib/money";
import { BRAND_SLOGAN, getDictionary, switchLocalePath } from "@/lib/i18n";
import { applyMigrationsAndBaseRoles, createMemoryDbForTest } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";
import {
  archiveProductAdmin,
  createProductAdmin,
  createVariantAdmin,
  getPublicProductBySlug,
  listPublicProducts,
  listRecentAuditLogs,
} from "@/lib/db/catalogue";
import {
  authenticateAdmin,
  createInitialOwnerAdmin,
  hashPassword,
  requireAdminPermission,
  verifyPassword,
} from "@/lib/auth/admin-auth";
import { variantFormSchema } from "@/lib/validation/catalogue";

describe("Phase 2 — Money (Integer Satang) Utilities", () => {
  it("parses and formats THB accurately without float precision drift", () => {
    expect(parseThbToSatang("1290")).toBe(129000);
    expect(parseThbToSatang("1,290.50")).toBe(129050);
    expect(parseThbToSatang("19.99")).toBe(1999);
    expect(formatThb(129000)).toBe("THB 1,290");
    expect(formatThb(129050)).toBe("THB 1,290.50");
    expect(satangToThbString(129050)).toBe("1290.50");
    expect(() => parseThbToSatang("-100")).toThrow();
    expect(() => parseThbToSatang("0")).toThrow();
    expect(() => parseThbToSatang("12.345")).toThrow();
  });
});

describe("Phase 2 — Bilingual TH/EN i18n & Brand Identity", () => {
  it("switches locale paths cleanly and preserves official SOWESS BKK slogan", () => {
    expect(BRAND_SLOGAN).toBe("Sow the thought. Wear the truth.");
    expect(switchLocalePath("/th/shop", "en")).toBe("/en/shop");
    expect(switchLocalePath("/en/products/sample-tee", "th")).toBe("/th/products/sample-tee");
    expect(getDictionary("th").availability.preOrder).toBe("พรีออเดอร์");
    expect(getDictionary("en").availability.preOrder).toBe("PRE-ORDER");
  });
});

describe("Phase 2 — Validation Rules", () => {
  it("requires bilingual ETA when pre-order is enabled", () => {
    const invalid = variantFormSchema.safeParse({
      sku: "SWS-PRE-01",
      color_th: "ดำ",
      color_en: "Black",
      size: "L",
      price_thb: "1590",
      ready_stock_qty: 0,
      preorder_enabled: true,
      preorder_cap_qty: 10,
      preorder_eta_th: "",
      preorder_eta_en: "",
    });
    expect(invalid.success).toBe(false);

    const valid = variantFormSchema.safeParse({
      sku: "SWS-PRE-01",
      color_th: "ดำ",
      color_en: "Black",
      size: "L",
      price_thb: "1590",
      ready_stock_qty: 0,
      preorder_enabled: true,
      preorder_cap_qty: 10,
      preorder_eta_th: "จัดส่งภายใน 14 วัน",
      preorder_eta_en: "Ships within 14 days",
    });
    expect(valid.success).toBe(true);
  });
});

describe("Phase 2 — Catalogue, Variants, Soft-Archive & Admin RBAC", () => {
  it("enforces admin setup lock, PBKDF2 hashing, server-side RBAC, and audit logging", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);

    const hash = await hashPassword("SowessStrongPass123!");
    expect(await verifyPassword("SowessStrongPass123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPass123!", hash)).toBe(false);

    // Unauthenticated call must fail server-side
    await expect(requireAdminPermission("products:write", null, db)).rejects.toThrow(
      "UNAUTHORIZED"
    );

    // Initialize owner admin once; second attempt must fail
    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );
    await expect(
      createInitialOwnerAdmin(
        { email: "attacker@sowess.local", displayName: "Bad", password: "SowessStrongPass123!" },
        db
      )
    ).rejects.toThrow("already been initialized");

    const auth = await authenticateAdmin("owner@sowess.local", "SowessStrongPass123!", db);
    expect(auth).not.toBeNull();
    const principal = await requireAdminPermission("products:write", auth!.sessionToken, db);
    expect(principal.id).toBe(owner.id);
    expect(principal.roleCode).toBe("owner");
  });

  it("seeds synthetic catalogue, filters availability/search, and hides archived products from public", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    const seedRes = await seedSyntheticCatalogue(db);
    expect(seedRes.insertedProducts).toBe(6);

    const allPublic = await listPublicProducts({}, db);
    expect(allPublic.length).toBe(6);
    // Ensure plain-object prototypes for React Server Component -> Client Component serialization
    expect(Object.getPrototypeOf(allPublic[0])).toBe(Object.prototype);
    expect(Object.getPrototypeOf(allPublic[0]!.variants[0])).toBe(Object.prototype);

    const preorderOnly = await listPublicProducts({ availability: "pre_order" }, db);
    expect(preorderOnly.length).toBe(2); // hoodie + mixed cargo trouser

    const skuSearch = await listPublicProducts({ search: "SYN-CAP-GRY-OS" }, db);
    expect(skuSearch.length).toBe(1);
    expect(skuSearch[0]?.slug).toBe("sample-structured-canvas-cap");

    // Admin creates a product + variant, then archives it -> hidden from storefront, logged in audit_logs
    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );
    const newId = await createProductAdmin(
      owner.id,
      {
        slug: "test-archive-tee",
        title_th: "เสื้อทดสอบ",
        title_en: "Test Archive Tee",
        description_th: "รายละเอียดทดสอบ",
        description_en: "Test description",
        category_slug: "tops",
        collection_slug: "drop-01",
        size_guide_th: "",
        size_guide_en: "",
        seo_title_th: "",
        seo_title_en: "",
        seo_desc_th: "",
        seo_desc_en: "",
        status: "active",
      },
      db
    );
    await createVariantAdmin(
      owner.id,
      newId,
      {
        sku: "TEST-ARC-BLK-L",
        color_th: "ดำ",
        color_en: "Black",
        size: "L",
        price_satang: 149000,
        compare_at_satang: null,
        ready_stock_qty: 10,
        preorder_enabled: 0,
        preorder_cap_qty: null,
        preorder_eta_th: "",
        preorder_eta_en: "",
        preorder_terms_th: "",
        preorder_terms_en: "",
        is_active: 1,
      },
      db
    );

    expect(await getPublicProductBySlug("test-archive-tee", db)).not.toBeNull();

    await archiveProductAdmin(owner.id, newId, db);
    expect(await getPublicProductBySlug("test-archive-tee", db)).toBeNull();

    const logs = await listRecentAuditLogs(10, db);
    const actions = logs.map((l) => l.action);
    expect(actions).toContain("PRODUCT_CREATED");
    expect(actions).toContain("VARIANT_CREATED");
    expect(actions).toContain("PRODUCT_ARCHIVED");
  });
});
