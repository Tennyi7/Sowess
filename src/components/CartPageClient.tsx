"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatThb } from "@/lib/money";
import { getDictionary, type Locale } from "@/lib/i18n";

export function CartPageClient({ locale }: { locale: Locale }) {
  const { items, hydrated, quote, loadingQuote, quoteError, updateQty, removeItem, refreshQuote } =
    useCart();
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="border-b border-[#E2E1DD] pb-5">
        <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-[0.02em] uppercase">
          {dict.cart.title}
        </h1>
      </div>

      {!hydrated ? (
        <div className="mt-10 border border-[#E2E1DD] bg-[#F7F6F3] py-16 text-center px-4">
          <p className="font-mono-archival text-xs uppercase text-[#595959]">
            {locale === "th" ? "กำลังโหลดตะกร้าสินค้า..." : "Loading bag..."}
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 border border-[#E2E1DD] bg-[#F7F6F3] py-20 text-center px-4">
          <p className="font-display text-lg font-medium uppercase">{dict.cart.emptyTitle}</p>
          <p className="mt-2 text-sm text-[#595959]">{dict.cart.emptySub}</p>
          <Link
            href={`/${locale}/shop`}
            className="mt-6 inline-flex h-12 items-center bg-[#0A0A0A] px-7 font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#FAFAFA]"
          >
            {dict.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {quote?.isMixedCart && (
              <div className="border border-[#111111] bg-[#F7F6F3] p-4 text-xs">
                <p className="font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase">
                  {dict.cart.mixedNoticeTitle}
                </p>
                <p className="mt-1 text-[#595959]">{dict.cart.mixedNoticeBody}</p>
              </div>
            )}

            {quoteError ? (
              <div
                role="alert"
                className="border border-[#8F2D2D] bg-[#F9F2F2] p-4 text-xs text-[#8F2D2D] flex flex-wrap items-center justify-between gap-3"
              >
                <span>
                  {locale === "th"
                    ? "ไม่สามารถโหลดราคาและสต็อกล่าสุดจากเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง"
                    : "Unable to load live prices and stock from the server. Please retry."}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshQuote()}
                  className="h-8 border border-[#8F2D2D] bg-white px-3 font-mono-archival text-[10px] uppercase hover:bg-[#8F2D2D] hover:text-white"
                >
                  {locale === "th" ? "ลองใหม่" : "Retry"}
                </button>
              </div>
            ) : loadingQuote && !quote ? (
              <p className="py-10 font-mono-archival text-xs uppercase text-[#595959]">
                {locale === "th"
                  ? "กำลังตรวจสอบราคาและสต็อกล่าสุด..."
                  : "Validating server prices & stock..."}
              </p>
            ) : (
              <div className="divide-y divide-[#E2E1DD] border-y border-[#E2E1DD]">
                {(quote?.lines ?? []).map((line) => (
                  <div key={line.variantId} className="flex gap-5 py-6">
                    <div className="h-32 w-24 shrink-0 overflow-hidden bg-[#ECEBE8]">
                      <img
                        src={line.imageSrc}
                        alt={locale === "th" ? line.productTitleTh : line.productTitleEn}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link
                            href={
                              line.productSlug
                                ? `/${locale}/products/${line.productSlug}`
                                : `/${locale}/shop`
                            }
                            className="text-sm font-medium hover:underline"
                          >
                            {locale === "th" ? line.productTitleTh : line.productTitleEn}
                          </Link>
                          <p className="mt-1 text-xs text-[#595959]">
                            {locale === "th" ? line.variantLabelTh : line.variantLabelEn} •{" "}
                            <span className="font-mono-archival">{line.sku}</span>
                          </p>
                          <div className="mt-2">
                            {line.fulfilmentType === "ready_to_ship" && (
                              <span className="inline-flex items-center gap-1.5 border border-[#111111] px-2 py-0.5 font-mono-archival text-[10px] uppercase">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
                                {dict.availability.readyToShip}
                              </span>
                            )}
                            {line.fulfilmentType === "pre_order" && (
                              <span className="inline-block bg-[#141414] px-2 py-0.5 font-mono-archival text-[10px] uppercase text-[#FAFAFA]">
                                {dict.availability.preOrder}
                              </span>
                            )}
                            {line.fulfilmentType === "unavailable" && (
                              <span className="font-mono-archival text-[10px] uppercase text-[#8F2D2D]">
                                {dict.availability.soldOut}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="tabular-price text-sm font-medium">
                          {line.lineTotalSatang > 0 ? formatThb(line.lineTotalSatang) : "—"}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#E2E1DD]">
                          <button
                            type="button"
                            onClick={() => updateQty(line.variantId, line.quantity - 1)}
                            aria-label={locale === "th" ? "ลดจำนวนสินค้า" : "Decrease quantity"}
                            className="inline-flex h-9 w-9 items-center justify-center hover:bg-[#F7F6F3]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-10 text-center font-mono-archival text-xs">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(line.variantId, line.quantity + 1)}
                            aria-label={locale === "th" ? "เพิ่มจำนวนสินค้า" : "Increase quantity"}
                            className="inline-flex h-9 w-9 items-center justify-center hover:bg-[#F7F6F3]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(line.variantId)}
                          className="font-mono-archival text-[11px] uppercase text-[#595959] underline underline-offset-4 hover:text-[#111111]"
                        >
                          {dict.cart.remove}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Summary Box */}
          <div className="lg:col-span-4">
            <div className="border border-[#E2E1DD] bg-[#F7F6F3] p-6 space-y-4">
              <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
                {dict.checkout.summaryHeading}
              </h2>

              <div className="space-y-2 border-y border-[#E2E1DD] py-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#595959]">{dict.cart.subtotal}</span>
                  <span className="tabular-price font-medium">
                    {quote ? formatThb(quote.subtotalSatang) : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#595959]">{dict.cart.shipping}</span>
                  <span className="tabular-price text-xs text-[#595959]">
                    {quote
                      ? quote.shippingConfigured
                        ? formatThb(quote.shippingSatang)
                        : dict.cart.shippingTbd
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E2E1DD] text-base font-semibold">
                  <span>{dict.cart.grandTotal}</span>
                  <span className="tabular-price">
                    {quote ? formatThb(quote.grandTotalSatang) : "—"}
                  </span>
                </div>
              </div>

              {quote?.hasUnavailable && (
                <p role="alert" className="text-xs text-[#8F2D2D]">
                  {dict.cart.unavailableWarning}
                </p>
              )}

              <p className="text-xs leading-relaxed text-[#595959]">{dict.cart.reservationNote}</p>

              {quote?.hasUnavailable || quoteError || !quote ? (
                <button
                  type="button"
                  disabled
                  className="flex h-12 w-full cursor-not-allowed items-center justify-center bg-[#ECEBE8] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#8C8C8C]"
                >
                  {dict.cart.proceedCheckout}
                </button>
              ) : (
                <Link
                  href={`/${locale}/checkout`}
                  className="flex h-12 w-full items-center justify-center bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
                >
                  {dict.cart.proceedCheckout}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
