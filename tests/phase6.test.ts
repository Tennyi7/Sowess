import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normalizePageTitle } from "@/lib/seo";
import { DEFAULT_STOREFRONT_SETTINGS } from "@/lib/db/storefront-settings";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

describe("Phase 6 — Official Brand Assets, SEO & Launch Readiness", () => {
  it("stores valid unaltered official SOWESS logo JPEG in public/brand", () => {
    const logoPath = path.resolve(process.cwd(), "public/brand/sowess-logo-official.jpg");
    expect(fs.existsSync(logoPath)).toBe(true);
    const bytes = fs.readFileSync(logoPath);
    expect(bytes.byteLength).toBeGreaterThan(10_000);
    // JPEG magic bytes FF D8 FF
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1]).toBe(0xd8);
    expect(bytes[2]).toBe(0xff);
  });

  it("prevents duplicate | SOWESS BKK suffix in page titles", () => {
    expect(normalizePageTitle("Washed Tee | SOWESS BKK")).toBe("Washed Tee");
    expect(normalizePageTitle("Washed Tee")).toBe("Washed Tee");
    expect(normalizePageTitle("เสื้อยืด | sowess bkk  ")).toBe("เสื้อยืด");
  });

  it("disallows admin, api, checkout, and private guest order routes in robots.txt", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const disallow = rules.flatMap((r) =>
      Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []
    );
    expect(disallow).toContain("/admin");
    expect(disallow).toContain("/api/");
    expect(disallow).toContain("/th/order/");
    expect(disallow).toContain("/en/order/");
  });

  it("generates bilingual TH/EN entries in sitemap.xml", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/th"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/th/shop"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en/policies/privacy"))).toBe(true);
  });

  it("links official SOWESS BKK Instagram profile in StoreFooter defaults", () => {
    expect(DEFAULT_STOREFRONT_SETTINGS.instagramUrl).toBe("https://www.instagram.com/sowess.bkk/");
    expect(DEFAULT_STOREFRONT_SETTINGS.instagramHandle).toBe("@sowess.bkk");
    const footerSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/StoreFooter.tsx"),
      "utf8"
    );
    expect(footerSrc).toContain("DEFAULT_STOREFRONT_SETTINGS");
  });
});
