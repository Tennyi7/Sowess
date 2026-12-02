import React from "react";
import { notFound } from "next/navigation";
import { ShopCatalogueView } from "@/components/ShopCatalogueView";
import { getDictionary, isLocale } from "@/lib/i18n";
import { listPublicProducts } from "@/lib/db/catalogue";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; category?: string; availability?: string; sort?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const sp = await searchParams;
  const q = sp.q ?? "";
  const category = sp.category ?? "all";
  const availability =
    sp.availability === "ready_to_ship" || sp.availability === "pre_order"
      ? sp.availability
      : "all";
  const sort =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";

  const dict = getDictionary(locale);
  const products = await listPublicProducts({
    search: q,
    category,
    availability,
    sort,
  });

  return (
    <ShopCatalogueView
      locale={locale}
      heading={dict.shop.title}
      basePath={`/${locale}/shop`}
      products={products}
      activeSearch={q}
      activeCategory={category}
      activeAvailability={availability}
      activeSort={sort}
    />
  );
}
