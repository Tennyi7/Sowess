import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ProductCard } from "@/components/ProductCard";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getPublicProductBySlug, listPublicProducts } from "@/lib/db/catalogue";
import { normalizePageTitle } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const product = await getPublicProductBySlug(slug);
  if (!product) return {};

  const rawTitle =
    (locale === "th" ? product.seo_title_th : product.seo_title_en) ||
    (locale === "th" ? product.title_th : product.title_en);
  const title = normalizePageTitle(rawTitle);
  const description =
    (locale === "th" ? product.seo_desc_th : product.seo_desc_en) ||
    (locale === "th" ? product.description_th : product.description_en);
  const ogImg = product.images[0]?.storage_key ?? "/brand/sowess-logo-official.jpg";

  return {
    title,
    description,
    openGraph: {
      title: `${title} | SOWESS BKK`,
      description,
      images: [{ url: ogImg }],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const product = await getPublicProductBySlug(slug);
  if (!product) notFound();

  const dict = getDictionary(locale);
  const allProducts = await listPublicProducts({});
  const related = allProducts.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div>
      <ProductDetailClient product={product} locale={locale} />

      {related.length > 0 && (
        <section className="border-t border-[#E2E1DD] bg-[#F7F6F3] py-14 sm:py-20">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
            <h2 className="font-display text-lg sm:text-xl font-semibold tracking-[0.04em] uppercase text-[#111111]">
              {dict.pdp.relatedHeading}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} locale={locale} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
