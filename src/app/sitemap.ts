import type { MetadataRoute } from "next";
import { listPublicProducts } from "@/lib/db/catalogue";
import { getPublicSiteOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getPublicSiteOrigin();
  const staticPaths = [
    "/th",
    "/en",
    "/th/shop",
    "/en/shop",
    "/th/collections/ready-to-ship",
    "/en/collections/ready-to-ship",
    "/th/collections/pre-order",
    "/en/collections/pre-order",
    "/th/collections/drop-01",
    "/en/collections/drop-01",
    "/th/policies/privacy",
    "/en/policies/privacy",
    "/th/policies/terms",
    "/en/policies/terms",
    "/th/policies/shipping",
    "/en/policies/shipping",
    "/th/policies/preorder",
    "/en/policies/preorder",
    "/th/policies/returns",
    "/en/policies/returns",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${origin}${p}`,
    changeFrequency: "weekly",
    priority: p === "/th" || p === "/en" ? 1.0 : 0.7,
  }));

  try {
    const products = await listPublicProducts({});
    for (const product of products) {
      for (const locale of ["th", "en"] as const) {
        entries.push({
          url: `${origin}/${locale}/products/${product.slug}`,
          lastModified: new Date(product.updated_at),
          changeFrequency: "daily",
          priority: 0.8,
        });
      }
    }
  } catch {
    // Keep static sitemap resilient even if DB is uninitialized during build
  }

  return entries;
}
