import React from "react";
import { notFound } from "next/navigation";
import { ShopCatalogueView } from "@/components/ShopCatalogueView";
import { getDictionary, isLocale } from "@/lib/i18n";
import { listPublicProducts } from "@/lib/db/catalogue";

export const dynamic = "force-dynamic";

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ q?: string; category?: string; availability?: string; sort?: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const sp = await searchParams;

  const headingMap: Record<string, string> = {
    "ready-to-ship": dict.nav.readyToShip,
    "pre-order": dict.nav.preOrder,
    "new-arrivals": dict.nav.newArrivals,
    "drop-01": "DROP 01",
  };
  const heading = headingMap[slug] ?? slug.replace(/-/g, " ").toUpperCase();

  const q = sp.q ?? "";
  const category = sp.category ?? "all";
  const availability =
    sp.availability === "ready_to_ship" || sp.availability === "pre_order"
      ? sp.availability
      : slug === "ready-to-ship"
        ? "ready_to_ship"
        : slug === "pre-order"
          ? "pre_order"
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
      products={products}
      activeSearch={q}
      activeCategory={category}
      activeAvailability={availability}
      activeSort={sort}
    />
  );
}
