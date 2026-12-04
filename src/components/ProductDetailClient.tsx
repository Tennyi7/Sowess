"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Ruler, X } from "lucide-react";
import { formatThb } from "@/lib/money";
import { useCart } from "@/components/CartContext";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { ProductVariantRow, ProductWithDetails } from "@/lib/db/catalogue";

interface ProductDetailClientProps {
  product: ProductWithDetails;
  locale: Locale;
}

function variantReadyQty(v: ProductVariantRow): number {
  return Math.max(0, v.ready_stock_qty - v.reserved_qty);
}

function variantPreorderOpen(v: ProductVariantRow): boolean {
  if (v.is_active !== 1 || v.preorder_enabled !== 1) return false;
  if (v.preorder_cap_qty === null) return true;
  return v.preorder_cap_qty - v.preorder_ordered_qty > 0;
}

export function ProductDetailClient({ product, locale }: ProductDetailClientProps) {
  const dict = getDictionary(locale);
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const activeVariants = useMemo(
    () => product.variants.filter((v) => v.is_active === 1),
    [product.variants]
  );

  const initialVariant =
    activeVariants.find((v) => variantReadyQty(v) > 0 || variantPreorderOpen(v)) ??
    activeVariants[0] ??
    null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    initialVariant?.id ?? null
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<"details" | "shipping" | "preorder" | null>(
    "details"
  );

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? initialVariant;

  const colors = useMemo(() => {
    const seen = new Map<string, { colorEn: string; colorTh: string }>();
    for (const v of activeVariants) {
      if (!seen.has(v.color_en)) {
        seen.set(v.color_en, { colorEn: v.color_en, colorTh: v.color_th });
      }
    }
    return Array.from(seen.values());
  }, [activeVariants]);

  const variantsForColor = useMemo(() => {
    if (!selectedVariant) return activeVariants;
    return activeVariants.filter((v) => v.color_en === selectedVariant.color_en);
  }, [activeVariants, selectedVariant]);

  const title = locale === "th" ? product.title_th : product.title_en;
  const description = locale === "th" ? product.description_th : product.description_en;
  const sizeGuide = locale === "th" ? product.size_guide_th : product.size_guide_en;

  const readyQty = selectedVariant ? variantReadyQty(selectedVariant) : 0;
  const preorderOpen = selectedVariant ? variantPreorderOpen(selectedVariant) : false;
  const isSoldOut = product.status === "sold_out" || (readyQty === 0 && !preorderOpen);

  const validImages = product.images.filter((img) => Boolean(img.storage_key?.trim()));
  const images =
    validImages.length > 0
      ? validImages
      : [
          {
            id: "fallback",
            product_id: product.id,
            variant_id: null,
            storage_key: "/placeholders/studio-front-dark.svg",
            alt_th: title,
            alt_en: title,
            sort_order: 0,
            created_at: "",
          },
        ];
  const currentImage = images[activeImageIdx] ?? images[0];

  function handleSelectColor(colorEn: string) {
    const matching = activeVariants.filter((v) => v.color_en === colorEn);
    const sameSize = selectedVariant
      ? matching.find((v) => v.size === selectedVariant.size)
      : undefined;
    const next = sameSize ?? matching[0];
    if (next) setSelectedVariantId(next.id);
  }

  useEffect(() => {
    if (!sizeGuideOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSizeGuideOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sizeGuideOpen]);

  const selectedPreorderEta = selectedVariant
    ? (locale === "th" ? selectedVariant.preorder_eta_th : selectedVariant.preorder_eta_en).trim()
    : "";

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8 sm:py-12 lg:px-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-2 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]"
      >
        <Link href={`/${locale}`} className="hover:text-[#111111]">
          {dict.pdp.home}
        </Link>
        <span>/</span>
        <Link href={`/${locale}/shop`} className="hover:text-[#111111]">
          {dict.pdp.shop}
        </Link>
        <span>/</span>
        <span className="text-[#111111]">{title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left: Editorial Gallery (60% / 7 cols on Desktop) */}
        <div className="lg:col-span-7">
          {/* Mobile Main Image + Thumbnails */}
          <div className="lg:hidden">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECEBE8]">
              <img
                src={currentImage.storage_key}
                alt={locale === "th" ? currentImage.alt_th : currentImage.alt_en}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-3 right-3 bg-[#0A0A0A]/80 px-2.5 py-1 font-mono-archival text-[10px] tracking-[0.12em] text-white">
                {activeImageIdx + 1} / {images.length}
              </span>
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`h-20 w-16 shrink-0 overflow-hidden border ${
                      i === activeImageIdx ? "border-[#111111]" : "border-[#E2E1DD] opacity-70"
                    }`}
                  >
                    <img
                      src={img.storage_key}
                      alt={locale === "th" ? img.alt_th : img.alt_en}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop Vertical Stacked Editorial Gallery */}
          <div className="hidden lg:flex lg:flex-col lg:gap-5">
            {images.map((img) => (
              <div key={img.id} className="aspect-[3/4] w-full overflow-hidden bg-[#ECEBE8]">
                <img
                  src={img.storage_key}
                  alt={locale === "th" ? img.alt_th : img.alt_en}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sticky Purchase Panel (40% / 5 cols on Desktop) */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-6">
            {/* Availability Tag + Title + SKU + Price */}
            <div className="border-b border-[#E2E1DD] pb-6">
              <div className="flex items-center gap-2">
                {isSoldOut ? (
                  <span className="bg-[#ECEBE8] px-2.5 py-1 font-mono-archival text-[10px] font-medium tracking-[0.14em] uppercase text-[#595959]">
                    {dict.availability.soldOut}
                  </span>
                ) : readyQty > 0 ? (
                  <span className="inline-flex items-center gap-1.5 border border-[#111111] px-2.5 py-1 font-mono-archival text-[10px] font-medium tracking-[0.14em] uppercase text-[#111111]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
                    {dict.availability.readyToShip}
                  </span>
                ) : (
                  <span className="bg-[#141414] px-2.5 py-1 font-mono-archival text-[10px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA]">
                    {dict.availability.preOrder}
                  </span>
                )}
                {product.is_synthetic === 1 && (
                  <span className="border border-[#E2E1DD] bg-[#F7F6F3] px-2 py-1 font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                    SYNTHETIC SAMPLE
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-2xl sm:text-[28px] font-semibold leading-tight text-[#111111]">
                {title}
              </h1>

              <div className="mt-3 flex items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-2.5">
                  <p className="tabular-price text-lg sm:text-xl font-medium text-[#111111]">
                    {selectedVariant ? formatThb(selectedVariant.price_satang) : "—"}
                  </p>
                  {selectedVariant?.compare_at_satang &&
                    selectedVariant.compare_at_satang > selectedVariant.price_satang && (
                      <p className="tabular-price text-sm text-[#8C8C8C] line-through">
                        {formatThb(selectedVariant.compare_at_satang)}
                      </p>
                    )}
                </div>
                {selectedVariant && (
                  <p className="font-mono-archival text-[11px] tracking-[0.1em] text-[#595959]">
                    {dict.pdp.sku}: {selectedVariant.sku}
                  </p>
                )}
              </div>
            </div>

            {/* Color Selector */}
            {colors.length > 0 && (
              <div>
                <p className="font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#595959]">
                  {dict.pdp.color}:{" "}
                  <span className="text-[#111111]">
                    {selectedVariant
                      ? locale === "th"
                        ? selectedVariant.color_th
                        : selectedVariant.color_en
                      : "—"}
                  </span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {colors.map((c) => {
                    const active = selectedVariant?.color_en === c.colorEn;
                    return (
                      <button
                        key={c.colorEn}
                        type="button"
                        onClick={() => handleSelectColor(c.colorEn)}
                        className={`min-h-[44px] border px-4 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#111111] bg-[#0A0A0A] text-[#FAFAFA]"
                            : "border-[#E2E1DD] bg-white text-[#111111] hover:border-[#111111]"
                        }`}
                      >
                        {locale === "th" ? c.colorTh : c.colorEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector + Size Guide Trigger */}
            {variantsForColor.length > 0 && (
              <div>
                <div className="flex items-center justify-between">
                  <p className="font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#595959]">
                    {dict.pdp.size}:{" "}
                    <span className="text-[#111111]">{selectedVariant?.size ?? "—"}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#111111] underline underline-offset-4 hover:text-[#595959]"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    {dict.pdp.sizeGuide}
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {variantsForColor.map((v) => {
                    const active = selectedVariant?.id === v.id;
                    const available =
                      product.status !== "sold_out" &&
                      (variantReadyQty(v) > 0 || variantPreorderOpen(v));
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={!available && product.status === "sold_out"}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`min-h-[44px] border px-2 font-mono-archival text-xs tracking-[0.06em] uppercase transition-colors ${
                          active && available
                            ? "border-[#111111] bg-[#0A0A0A] text-[#FAFAFA]"
                            : available
                              ? "border-[#E2E1DD] bg-white text-[#111111] hover:border-[#111111]"
                              : "border-[#E2E1DD] bg-[#F7F6F3] text-[#8C8C8C] line-through"
                        }`}
                      >
                        {v.size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ready-to-Ship vs. Pre-Order Clarity Notice Box */}
            {selectedVariant && !isSoldOut && (
              <div
                className={`border p-4 text-xs leading-relaxed ${
                  readyQty > 0
                    ? "border-[#E2E1DD] bg-[#F7F6F3] text-[#111111]"
                    : "border-[#141414] bg-[#141414] text-[#FAFAFA]"
                }`}
              >
                {readyQty > 0 ? (
                  <>
                    <p className="font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase">
                      {dict.pdp.readyNoticeTitle} ({readyQty})
                    </p>
                    <p className="mt-1.5 text-[#595959]">{dict.pdp.readyNoticeBody}</p>
                  </>
                ) : (
                  <>
                    <p className="font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase">
                      {dict.pdp.preOrderNoticeTitle}
                    </p>
                    {selectedPreorderEta && (
                      <p className="mt-1.5 text-[#FAFAFA]/90">
                        <span className="text-[#A3A3A3]">{dict.pdp.preOrderEtaLabel}: </span>
                        {selectedPreorderEta}
                      </p>
                    )}
                    {selectedVariant.preorder_cap_qty !== null && (
                      <p className="mt-1 font-mono-archival text-[11px] text-[#A3A3A3]">
                        {dict.pdp.preOrderCapLabel}:{" "}
                        {Math.max(0, selectedVariant.preorder_cap_qty - selectedVariant.preorder_ordered_qty)}{" "}
                        / {selectedVariant.preorder_cap_qty}
                      </p>
                    )}
                    <p className="mt-2 border-t border-white/15 pt-2 text-[11px] text-[#A3A3A3]">
                      {dict.pdp.mixedCartRule}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Real Phase 3 Add to Bag CTA */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isSoldOut || !selectedVariant}
                onClick={() => {
                  if (!selectedVariant || isSoldOut) return;
                  addItem(selectedVariant.id, 1);
                  setJustAdded(true);
                  setTimeout(() => setJustAdded(false), 1600);
                }}
                className={`w-full min-h-[52px] px-6 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase transition-colors ${
                  isSoldOut || !selectedVariant
                    ? "bg-[#ECEBE8] text-[#6E6E6E] cursor-not-allowed"
                    : "bg-[#0A0A0A] text-[#FAFAFA] hover:bg-[#222222]"
                }`}
              >
                {isSoldOut
                  ? dict.pdp.soldOutBtn
                  : justAdded
                    ? dict.cart.addedToBag
                    : dict.cart.addToBag}
              </button>
              {!isSoldOut && (
                <p className="text-[11px] leading-relaxed text-[#595959]">
                  {dict.pdp.reservationRule} {dict.pdp.mixedCartRule}
                </p>
              )}
            </div>

            {/* Accordions */}
            <div className="divide-y divide-[#E2E1DD] border-y border-[#E2E1DD]">
              {/* Details */}
              <div>
                <button
                  type="button"
                  aria-expanded={openAccordion === "details"}
                  onClick={() =>
                    setOpenAccordion((cur) => (cur === "details" ? null : "details"))
                  }
                  className="flex w-full items-center justify-between py-4 text-left font-mono-archival text-[11px] font-medium tracking-[0.12em] uppercase text-[#111111]"
                >
                  {dict.pdp.detailsHeading}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      openAccordion === "details" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openAccordion === "details" && (
                  <p className="pb-4 text-sm leading-relaxed text-[#595959]">{description}</p>
                )}
              </div>

              {/* Shipping & Reservation Rules */}
              <div>
                <button
                  type="button"
                  aria-expanded={openAccordion === "shipping"}
                  onClick={() =>
                    setOpenAccordion((cur) => (cur === "shipping" ? null : "shipping"))
                  }
                  className="flex w-full items-center justify-between py-4 text-left font-mono-archival text-[11px] font-medium tracking-[0.12em] uppercase text-[#111111]"
                >
                  {dict.pdp.shippingHeading}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      openAccordion === "shipping" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openAccordion === "shipping" && (
                  <p className="pb-4 text-sm leading-relaxed text-[#595959]">
                    {dict.pdp.shippingBody}
                  </p>
                )}
              </div>

              {/* Pre-order Terms (when applicable) */}
              {selectedVariant?.preorder_enabled === 1 && (
                <div>
                  <button
                    type="button"
                    aria-expanded={openAccordion === "preorder"}
                    onClick={() =>
                      setOpenAccordion((cur) => (cur === "preorder" ? null : "preorder"))
                    }
                    className="flex w-full items-center justify-between py-4 text-left font-mono-archival text-[11px] font-medium tracking-[0.12em] uppercase text-[#111111]"
                  >
                    {dict.pdp.preOrderTermsHeading}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        openAccordion === "preorder" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openAccordion === "preorder" && (
                    <p className="pb-4 text-sm leading-relaxed text-[#595959]">
                      {(locale === "th"
                        ? selectedVariant.preorder_terms_th
                        : selectedVariant.preorder_terms_en) || dict.pdp.mixedCartRule}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Drawer */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setSizeGuideOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.pdp.sizeGuideTitle}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white p-6 sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#E2E1DD] pb-4">
              <h2 className="font-display text-lg font-semibold uppercase tracking-[0.04em] text-[#111111]">
                {dict.pdp.sizeGuideTitle}
              </h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label={dict.nav.close}
                className="inline-flex h-11 w-11 items-center justify-center -mr-2 text-[#111111]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 text-sm leading-relaxed text-[#595959] whitespace-pre-line">
              {sizeGuide || dict.pdp.sizeGuideEmpty}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
