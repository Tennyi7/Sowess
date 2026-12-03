import type { MetadataRoute } from "next";
import { getPublicSiteOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const origin = getPublicSiteOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/th", "/en", "/th/shop", "/en/shop", "/th/products/", "/en/products/"],
        disallow: [
          "/admin",
          "/api/",
          "/th/cart",
          "/en/cart",
          "/th/track-order",
          "/en/track-order",
          "/th/order/",
          "/en/order/",
          "/th/checkout",
          "/en/checkout",
          "/th/account",
          "/en/account",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
