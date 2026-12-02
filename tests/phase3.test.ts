import { describe, expect, it } from "vitest";
import { applyMigrationsAndBaseRoles, createMemoryDbForTest } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";
import {
  createGuestOrderAtomic,
  getGuestOrderByRefAndToken,
  quoteCartServer,
  releaseExpiredReservations,
  updateShippingFlatRateAdmin,
} from "@/lib/db/orders";
import { createInitialOwnerAdmin } from "@/lib/auth/admin-auth";
import { listRecentAuditLogs, updateProductAdmin } from "@/lib/db/catalogue";
import { consumeRateLimit, resetRateLimiterForTests } from "@/lib/security/rate-limit";

const BASE_GUEST = {
  locale: "th" as const,
  customer_name: "Synthetic Test Customer",
  customer_phone: "0812345678",
  customer_email: "synthetic@example.test",
  shipping_address_line: "99/9 Sukhumvit Rd",
  subdistrict: "Khlong Toei",
  district: "Khlong Toei",
  province: "Bangkok",
  postal_code: "10110",
  delivery_note: "",
  order_note: "",
};

describe("Phase 3 — Server-Side Pricing, Concurrency, Idempotency & Security", () => {
  it("prevents overselling under 20 concurrent checkout attempts for 5 ready-to-ship units", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    // syn-prod-01-var-1 (SYN-TEE-BLK-L) has ready_stock_qty = 5, reserved_qty = 0
    const attempts = Array.from({ length: 20 }, (_, i) =>
      createGuestOrderAtomic(
        {
          ...BASE_GUEST,
          idempotencyKey: `conc_ready_key_${String(i).padStart(4, "0")}`,
          items: [{ variantId: "syn-prod-01-var-1", quantity: 1 }],
        },
        db
      )
    );

    const results = await Promise.all(attempts);
    const created = results.filter((r) => r.ok);
    const failed = results.filter((r) => !r.ok);

    expect(created.length).toBe(5);
    expect(failed.length).toBe(15);

    const row = await db.get<{ ready_stock_qty: number; reserved_qty: number }>(
      "SELECT ready_stock_qty, reserved_qty FROM product_variants WHERE id = 'syn-prod-01-var-1'"
    );
    expect(row?.ready_stock_qty).toBe(5);
    expect(row?.reserved_qty).toBe(5);
  });

  it("enforces pre-order cap under 10 concurrent attempts", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    // Set cap to 3 on pre-order hoodie variant syn-prod-02-var-0
    await db.run("UPDATE product_variants SET preorder_cap_qty = 3 WHERE id = 'syn-prod-02-var-0'");

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        createGuestOrderAtomic(
          {
            ...BASE_GUEST,
            idempotencyKey: `conc_pre_key_${String(i).padStart(4, "0")}`,
            items: [{ variantId: "syn-prod-02-var-0", quantity: 1 }],
          },
          db
        )
      )
    );

    expect(results.filter((r) => r.ok).length).toBe(3);
    expect(results.filter((r) => !r.ok).length).toBe(7);
  });

  it("enforces idempotency on duplicate checkout submission without double-reserving stock", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const first = await createGuestOrderAtomic(
      {
        ...BASE_GUEST,
        idempotencyKey: "idemp_retry_same_key_001",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 2 }],
      },
      db
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.idempotentHit).toBe(false);
    expect(first.guestToken).toBeTruthy();

    const second = await createGuestOrderAtomic(
      {
        ...BASE_GUEST,
        idempotencyKey: "idemp_retry_same_key_001",
        items: [{ variantId: "syn-prod-01-var-1", quantity: 2 }],
      },
      db
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.idempotentHit).toBe(true);
    expect(second.orderRef).toBe(first.orderRef);

    // Reserved qty must still be 2 (not 4!)
    const row = await db.get<{ reserved_qty: number }>(
      "SELECT reserved_qty FROM product_variants WHERE id = 'syn-prod-01-var-1'"
    );
    expect(row?.reserved_qty).toBe(2);
  });

  it("recalculates totals on server, preserves immutable snapshots, and applies D-03 (2h) + D-04 (mixed cart)", async () => {
    const db = await createMemoryDbForTest();
    await applyMigrationsAndBaseRoles(db);
    await seedSyntheticCatalogue(db);

    const owner = await createInitialOwnerAdmin(
      { email: "owner@sowess.local", displayName: "Owner", password: "SowessStrongPass123!" },
      db
    );
    await updateShippingFlatRateAdmin(owner.id, 6000, db); // 60.00 THB flat rate

    // Mixed cart: Ready tee (1290 THB) + Pre-order hoodie (2690 THB) + 60 THB shipping = 4040 THB (404000 satang)
    const quote = await quoteCartServer(
      [
        { variantId: "syn-prod-01-var-0", quantity: 1 },
        { variantId: "syn-prod-02-var-0", quantity: 1 },
      ],
      db
    );
    expect(quote.isMixedCart).toBe(true);
    expect(quote.shippingConfigured).toBe(true);
    expect(quote.grandTotalSatang).toBe(404000);

    const createdAt = new Date("2026-12-02T12:00:00.000Z");
    const created = await createGuestOrderAtomic(
      {
        ...BASE_GUEST,
        idempotencyKey: "mixed_cart_order_key_001",
        items: [
          { variantId: "syn-prod-01-var-0", quantity: 1 },
          { variantId: "syn-prod-02-var-0", quantity: 1 },
        ],
      },
      db,
      createdAt
    );

    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.order.is_mixed_cart).toBe(1);
    expect(created.order.mixed_cart_policy).toBe("ship_together");
    expect(created.order.grand_total_satang).toBe(404000);
    // D-03: 2 hours later = 14:00:00.000Z
    expect(created.order.reservation_expires_at).toBe("2026-12-02T14:00:00.000Z");

    // Mutate catalogue product title AFTER order -> historical order_items snapshot must stay unchanged!
    await updateProductAdmin(
      owner.id,
      "syn-prod-01",
      {
        slug: "sample-washed-heavyweight-tee",
        title_th: "ชื่อใหม่ที่เปลี่ยนทีหลัง",
        title_en: "Renamed Product Title",
        description_th: "รายละเอียดใหม่",
        description_en: "Updated desc",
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

    // Secure guest order lookup: wrong token rejected, valid token returns immutable snapshot
    const wrongLookup = await getGuestOrderByRefAndToken(
      created.orderRef,
      "0".repeat(64),
      db,
      new Date("2026-12-02T12:30:00.000Z")
    );
    expect(wrongLookup).toBeNull();

    const validLookup = await getGuestOrderByRefAndToken(
      created.orderRef,
      created.guestToken!,
      db,
      new Date("2026-12-02T12:30:00.000Z")
    );
    expect(validLookup).not.toBeNull();
    const teeSnapshot = validLookup!.items.find((i) => i.variant_id === "syn-prod-01-var-0");
    expect(teeSnapshot?.product_title_en).toBe("[SAMPLE] Washed Heavyweight Boxy Tee");

    // 2 hours + 1 second later -> reservation expires, stock released, order cancelled & audited
    const expiredAt = new Date("2026-12-02T14:00:01.000Z");
    const rel = await releaseExpiredReservations(db, expiredAt);
    expect(rel.releasedOrders).toBe(1);

    const afterExpiry = await getGuestOrderByRefAndToken(
      created.orderRef,
      created.guestToken!,
      db,
      expiredAt
    );
    expect(afterExpiry?.fulfilment_status).toBe("cancelled");

    const teeVar = await db.get<{ reserved_qty: number }>(
      "SELECT reserved_qty FROM product_variants WHERE id = 'syn-prod-01-var-0'"
    );
    expect(teeVar?.reserved_qty).toBe(0);

    const logs = await listRecentAuditLogs(10, db);
    expect(logs.map((l) => l.action)).toContain("RESERVATION_EXPIRED");
  });

  it("enforces sliding-window rate limit on lookup/checkout keys", () => {
    resetRateLimiterForTests();
    for (let i = 0; i < 3; i++) {
      expect(consumeRateLimit("test:ip", 3, 60_000).allowed).toBe(true);
    }
    const blocked = consumeRateLimit("test:ip", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});
