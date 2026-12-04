"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, X } from "lucide-react";
import { formatThb } from "@/lib/money";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { ServerCartQuote } from "@/lib/db/orders";

export interface LocalCartItem {
  variantId: string;
  quantity: number;
}

interface CartContextValue {
  items: LocalCartItem[];
  hydrated: boolean;
  totalCount: number;
  drawerOpen: boolean;
  quote: ServerCartQuote | null;
  loadingQuote: boolean;
  quoteError: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (variantId: string, quantity?: number) => void;
  updateQty: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  refreshQuote: () => Promise<void>;
}

const STORAGE_KEY = "sowess_bkk_cart_v1";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<LocalCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quote, setQuote] = useState<ServerCartQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalCartItem[];
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(
              (x) =>
                typeof x?.variantId === "string" &&
                typeof x?.quantity === "number" &&
                x.quantity >= 1
            )
          );
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items, hydrated]);

  const refreshQuote = useCallback(async () => {
    if (items.length === 0) {
      setQuote(null);
      setQuoteError(false);
      return;
    }
    setLoadingQuote(true);
    setQuoteError(false);
    try {
      const res = await fetch("/api/cart/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      if (res.ok) {
        const data = (await res.json()) as ServerCartQuote;
        setQuote(data);
        setQuoteError(false);
      } else {
        setQuoteError(true);
      }
    } catch {
      setQuoteError(true);
    } finally {
      setLoadingQuote(false);
    }
  }, [items]);

  useEffect(() => {
    if (!hydrated) return;
    void refreshQuote();
  }, [items, hydrated, refreshQuote]);

  const addItem = useCallback((variantId: string, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variantId);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variantId
            ? { ...i, quantity: Math.min(20, i.quantity + quantity) }
            : i
        );
      }
      return [...prev, { variantId, quantity: Math.min(20, Math.max(1, quantity)) }];
    });
    setDrawerOpen(true);
  }, []);

  const updateQty = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
    } else {
      setItems((prev) =>
        prev.map((i) =>
          i.variantId === variantId ? { ...i, quantity: Math.min(20, quantity) } : i
        )
      );
    }
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setQuote(null);
  }, []);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        hydrated,
        totalCount,
        drawerOpen,
        quote,
        loadingQuote,
        quoteError,
        openDrawer,
        closeDrawer,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        refreshQuote,
      }}
    >
      {children}
      <SlideOverCartDrawer locale={locale} />
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

function SlideOverCartDrawer({ locale }: { locale: Locale }) {
  const {
    items,
    totalCount,
    drawerOpen,
    quote,
    loadingQuote,
    quoteError,
    closeDrawer,
    updateQty,
    removeItem,
    refreshQuote,
  } = useCart();
  const dict = getDictionary(locale);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/45"
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.cart.title}
        className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-white text-[#111111]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E1DD] px-6 py-4">
          <h2 className="font-display text-base font-semibold tracking-[0.06em] uppercase">
            {dict.cart.title} ({totalCount})
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={dict.nav.close}
            className="inline-flex h-11 w-11 items-center justify-center -mr-2 text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mixed Cart Notice (D-04) */}
        {quote?.isMixedCart && (
          <div className="border-b border-[#E2E1DD] border-l-2 border-l-[#111111] bg-[#F7F6F3] px-6 py-3 text-xs">
            <p className="font-mono-archival text-[10px] font-semibold tracking-[0.12em] uppercase text-[#111111]">
              {dict.cart.mixedNoticeTitle}
            </p>
            <p className="mt-1 leading-relaxed text-[#595959]">{dict.cart.mixedNoticeBody}</p>
          </div>
        )}

        {/* Items Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-base font-medium uppercase tracking-[0.04em]">
                {dict.cart.emptyTitle}
              </p>
              <p className="mt-2 text-xs text-[#595959]">{dict.cart.emptySub}</p>
              <Link
                href={`/${locale}/shop`}
                onClick={closeDrawer}
                className="mt-6 inline-flex h-11 items-center bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA]"
              >
                {dict.cart.continueShopping}
              </Link>
            </div>
          ) : quoteError ? (
            <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-4 text-center text-xs text-[#8F2D2D] space-y-3">
              <p>
                {locale === "th"
                  ? "ไม่สามารถโหลดราคาและสต็อกล่าสุดจากเซิร์ฟเวอร์ได้"
                  : "Unable to load live server prices & stock."}
              </p>
              <button
                type="button"
                onClick={() => void refreshQuote()}
                className="h-8 border border-[#8F2D2D] bg-white px-3 font-mono-archival text-[10px] uppercase hover:bg-[#8F2D2D] hover:text-white"
              >
                {locale === "th" ? "ลองใหม่" : "Retry"}
              </button>
            </div>
          ) : loadingQuote && !quote ? (
            <p className="py-12 text-center font-mono-archival text-xs uppercase text-[#595959]">
              {locale === "th" ? "กำลังตรวจสอบราคาและสต็อก..." : "Loading server quote..."}
            </p>
          ) : (
            <div className="divide-y divide-[#E2E1DD]">
              {(quote?.lines ?? []).map((line) => (
                <div key={line.variantId} className="flex gap-4 py-4 first:pt-0">
                  <div className="h-24 w-[72px] shrink-0 overflow-hidden bg-[#ECEBE8]">
                    <img
                      src={line.imageSrc}
                      alt={locale === "th" ? line.productTitleTh : line.productTitleEn}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={line.productSlug ? `/${locale}/products/${line.productSlug}` : `/${locale}/shop`}
                          onClick={closeDrawer}
                          className="text-xs font-medium leading-snug text-[#111111] hover:underline"
                        >
                          {locale === "th" ? line.productTitleTh : line.productTitleEn}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(line.variantId)}
                          className="font-mono-archival text-[10px] uppercase text-[#8C8C8C] hover:text-[#111111]"
                        >
                          {dict.cart.remove}
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#595959]">
                        {locale === "th" ? line.variantLabelTh : line.variantLabelEn}
                      </p>
                      <div className="mt-1">
                        {line.fulfilmentType === "ready_to_ship" && (
                          <span className="inline-flex items-center gap-1 font-mono-archival text-[10px] uppercase text-[#111111]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
                            {dict.availability.readyToShip}
                          </span>
                        )}
                        {line.fulfilmentType === "pre_order" && (
                          <span className="inline-block bg-[#141414] px-1.5 py-0.5 font-mono-archival text-[9px] uppercase tracking-[0.1em] text-[#FAFAFA]">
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

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E2E1DD]">
                        <button
                          type="button"
                          onClick={() => updateQty(line.variantId, line.quantity - 1)}
                          aria-label={locale === "th" ? "ลดจำนวนสินค้า" : "Decrease quantity"}
                          className="inline-flex h-8 w-8 items-center justify-center hover:bg-[#F7F6F3]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-mono-archival text-xs">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(line.variantId, line.quantity + 1)}
                          aria-label={locale === "th" ? "เพิ่มจำนวนสินค้า" : "Increase quantity"}
                          className="inline-flex h-8 w-8 items-center justify-center hover:bg-[#F7F6F3]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="tabular-price text-xs font-medium">
                        {line.lineTotalSatang > 0 ? formatThb(line.lineTotalSatang) : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-[#E2E1DD] bg-[#F7F6F3] px-6 py-5 space-y-3">
            {quote?.hasUnavailable && (
              <p role="alert" className="text-[11px] text-[#8F2D2D]">
                {dict.cart.unavailableWarning}
              </p>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#595959]">{dict.cart.subtotal}</span>
              <span className="tabular-price font-medium">
                {quote ? formatThb(quote.subtotalSatang) : "—"}
              </span>
            </div>
            <p className="text-[11px] text-[#595959]">{dict.cart.reservationNote}</p>

            <div className="space-y-2 pt-1">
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
                  onClick={closeDrawer}
                  className="flex h-12 w-full items-center justify-center bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] transition-colors hover:bg-[#222222]"
                >
                  {dict.cart.proceedCheckout}
                </Link>
              )}
              <Link
                href={`/${locale}/cart`}
                onClick={closeDrawer}
                className="flex h-10 w-full items-center justify-center border border-[#111111] bg-white font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
              >
                {dict.cart.viewBag}
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
