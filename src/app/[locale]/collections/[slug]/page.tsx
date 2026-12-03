import React from "react";
import { notFound } from "next/navigation";
import { ShopCatalogueView } from "@/components/ShopCatalogueView";
import { getDictionary, isLocale } from "@/lib/i18n";
import { listPublicProducts } from "@/lib/db/catalogue";
import { getDb } from "@/lib/db/adapter";

export const dynamic = "force-dynamic";

const VIRTUAL_SLUGS = new Set(["ready-to-ship", "pre-order", "new-arrivals", "drop-01"]);

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ q?: string; category?: string; availability?: string; sort?: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  if (!VIRTUAL_SLUGS.has(slug)) {
    const db = await getDb();
    const existing = await db.get<{ id: string }>(
      "SELECT id FROM products WHERE collection_slug = ? AND status IN ('active', 'sold_out') LIMIT 1",
      [slug]
    );
    if (!existing) notFound();
  }

  const dict = getDictionary(locale);
  const sp = await searchParams;

  const headingMap: Record<string, string> = {
    "ready-to-ship": dict.nav.readyToShip,
    "pre-order": dict.nav.preOrder,
    "new-arrivals": dict.nav.newArrivals,
    "drop-01": "DROP 01",
  };
  const heading = headingMap[slug] ?? slug.replace(/-/g, " ").toUpperCase();

  const isAvailabilityCollection = slug === "ready-to-ship" || slug === "pre-order";
  const q = sp.q ?? "";
  const category = sp.category ?? "all";
  const availability =
    slug === "ready-to-ship"
      ? "ready_to_ship"
      : slug === "pre-order"
        ? "pre_order"
        : sp.availability === "ready_to_ship" || sp.availability === "pre_order"
          ? sp.availability
          : "all";
  const sort =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";

  const products = await listPublicProducts({
    search: q,
    category,
    collection: slug,
    availability,
    sort,
  });

  return (
    <ShopCatalogueView
      locale={locale}
      heading={heading}
      basePath={`/${locale}/collections/${slug}`}
      isAvailabilityCollection={isAvailabilityCollection}
      products={products}
      activeSearch={q}
      activeCategory={category}
      activeAvailability={availability}
      activeSort={sort}
    />
  );
}
