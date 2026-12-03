import React from "react";
import Link from "next/link";
import { formatThb } from "@/lib/money";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { ProductWithDetails } from "@/lib/db/catalogue";

interface ProductCardProps {
  product: ProductWithDetails;
  locale: Locale;
}

export function ProductCard({ product, locale }: ProductCardProps) {
  const dict = getDictionary(locale);
  const title = locale === "th" ? product.title_th : product.title_en;
  const primaryImg = product.images[0];
  const secondaryImg = product.images[1];

  const primarySrc =
    primaryImg?.storage_key?.trim() || "/placeholders/studio-front-dark.svg";
  const primaryAlt =
    (locale === "th" ? primaryImg?.alt_th : primaryImg?.alt_en) ?? title;

  const secondarySrc = secondaryImg?.storage_key?.trim() || "";
  const secondaryAlt =
    (locale === "th" ? secondaryImg?.alt_th : secondaryImg?.alt_en) ?? title;

  const priceText =
    product.minPriceSatang === 0
      ? "—"
      : product.minPriceSatang === product.maxPriceSatang
        ? formatThb(product.minPriceSatang)
        : `${formatThb(product.minPriceSatang)} – ${formatThb(product.maxPriceSatang)}`;

  return (
    <Link
      href={`/${locale}/products/${product.slug}`}
      className="group block focus:outline-none"
    >
      {/* 3:4 Editorial Image Container — zero texture overlay per Controlled Rawness */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECEBE8]">
        <img
          src={primarySrc}
          alt={primaryAlt}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            secondarySrc ? "group-hover:opacity-0" : "group-hover:scale-[1.02] transition-transform"
          }`}
        />
        {secondarySrc && (
          <img
            src={secondarySrc}
            alt={secondaryAlt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />
        )}

        {/* Restrained Monochrome Availability Tag */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.availability === "pre_order" && (
            <span className="bg-[#141414] px-2 py-1 font-mono-archival text-[10px] font-medium tracking-[0.12em] uppercase text-[#FAFAFA]">
              {dict.availability.preOrder}
            </span>
          )}
          {product.availability === "mixed" && (
            <span className="bg-[#141414] px-2 py-1 font-mono-archival text-[10px] font-medium tracking-[0.12em] uppercase text-[#FAFAFA]">
              {dict.availability.mixedAvailability}
            </span>
          )}
          {product.availability === "sold_out" && (
            <span className="bg-[#ECEBE8] px-2 py-1 font-mono-archival text-[10px] font-medium tracking-[0.12em] uppercase text-[#595959]">
              {dict.availability.soldOut}
            </span>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="mt-3 space-y-1">
        <h3 className="text-[13px] sm:text-sm font-medium leading-snug text-[#111111] group-hover:underline underline-offset-4">
          {title}
        </h3>
        <div className="flex items-center justify-between gap-2">
          <p className="tabular-price text-[13px] sm:text-sm text-[#111111]">{priceText}</p>
          {product.availability === "ready_to_ship" && (
            <span className="inline-flex items-center gap-1 font-mono-archival text-[10px] tracking-[0.08em] uppercase text-[#595959]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" aria-hidden="true" />
              {dict.availability.readyToShip}
            </span>
          )}
        </div>
        {(product.availability === "pre_order" || product.availability === "mixed") &&
          (locale === "th" ? product.primaryPreorderEtaTh : product.primaryPreorderEtaEn) && (
            <p className="text-[11px] text-[#595959] line-clamp-1">
              {locale === "th" ? product.primaryPreorderEtaTh : product.primaryPreorderEtaEn}
            </p>
          )}
      </div>
    </Link>
  );
}
