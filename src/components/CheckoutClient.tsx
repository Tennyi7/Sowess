"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartContext";
import { formatThb } from "@/lib/money";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { CustomerAddressRow } from "@/lib/db/customers";

function generateIdempotencyKey(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return `sw_${Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

interface CheckoutCustomerPrefill {
  email: string;
  fullName: string;
  phone: string;
}

export function CheckoutClient({
  locale,
  signedInCustomer = null,
  savedAddresses = [],
}: {
  locale: Locale;
  signedInCustomer?: CheckoutCustomerPrefill | null;
  savedAddresses?: CustomerAddressRow[];
}) {
  const { items, hydrated, quote, quoteError, clearCart, refreshQuote } = useCart();
  const dict = getDictionary(locale);
  const router = useRouter();

  const defaultAddr = savedAddresses.find((a) => a.is_default === 1) ?? savedAddresses[0] ?? null;

  // Stable idempotency key per checkout session prevents duplicate orders on double-click/retry
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_name: defaultAddr?.recipient_name ?? signedInCustomer?.fullName ?? "",
    customer_phone: defaultAddr?.phone ?? signedInCustomer?.phone ?? "",
    customer_email: signedInCustomer?.email ?? "",
    shipping_address_line: defaultAddr?.address_line ?? "",
    subdistrict: defaultAddr?.subdistrict ?? "",
    district: defaultAddr?.district ?? "",
    province: defaultAddr?.province ?? "",
    postal_code: defaultAddr?.postal_code ?? "",
    delivery_note: "",
    order_note: "",
    accepted_policies: false,
  });

  function applySavedAddress(addr: CustomerAddressRow) {
    setForm((f) => ({
      ...f,
      customer_name: addr.recipient_name,
      customer_phone: addr.phone,
      shipping_address_line: addr.address_line,
      subdistrict: addr.subdistrict,
      district: addr.district,
      province: addr.province,
      postal_code: addr.postal_code,
    }));
  }

  const canSubmit = useMemo(
    () => items.length > 0 && Boolean(quote) && !quote?.hasUnavailable && !quoteError && !submitting,
    [items.length, quote, quoteError, submitting]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          locale,
          items,
          ...form,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        orderRef?: string;
        guestToken?: string | null;
      };

      if (!res.ok) {
        setError(
          data.error ??
            (locale === "th"
              ? "ไม่สามารถสร้างคำสั่งซื้อได้ กรุณาตรวจสอบข้อมูลแล้วลองใหม่"
              : "Unable to complete checkout.")
        );
        // Generate a fresh key only when stock conflict/validation fails so user can adjust and retry
        setIdempotencyKey(generateIdempotencyKey());
        await refreshQuote();
        return;
      }

      clearCart();
      const targetUrl = signedInCustomer && data.orderRef
        ? `/${locale}/account/orders/${encodeURIComponent(data.orderRef)}`
        : data.guestToken
          ? `/${locale}/order/${data.orderRef}?token=${encodeURIComponent(data.guestToken)}`
          : `/${locale}/track-order`;
      router.push(targetUrl);
    } catch {
      setError(
        locale === "th"
          ? "เกิดข้อผิดพลาดเครือข่ายระหว่างส่งคำสั่งซื้อ สามารถกดลองใหม่ได้อย่างปลอดภัยโดยไม่สร้างออเดอร์ซ้ำ"
          : "Network error while submitting order. Retrying safely preserves idempotency."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-mono-archival text-xs uppercase text-[#595959]">
          {locale === "th" ? "กำลังโหลดข้อมูลการสั่งซื้อ..." : "Loading checkout..."}
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold uppercase">{dict.cart.emptyTitle}</h1>
        <p className="mt-2 text-sm text-[#595959]">{dict.cart.emptySub}</p>
        <Link
          href={`/${locale}/shop`}
          className="mt-6 inline-flex h-12 items-center bg-[#0A0A0A] px-7 font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#FAFAFA]"
        >
          {dict.cart.continueShopping}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E1DD] pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em]">
          {dict.checkout.title}
        </h1>
        <Link
          href={`/${locale}/cart`}
          className="font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#595959] hover:text-[#111111]"
        >
          &larr; {dict.checkout.backToBag}
        </Link>
      </div>

      {/* Member / Guest Status Strip */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-[#E2E1DD] bg-[#F7F6F3] px-4 py-3 text-xs">
        {signedInCustomer ? (
          <>
            <p className="text-[#111111]">
              {dict.account.checkoutSignedInBanner(signedInCustomer.email)}
            </p>
            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-archival text-[10px] uppercase text-[#595959]">
                  {dict.account.checkoutUseSavedAddress}:
                </span>
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="border border-[#111111] bg-white px-2.5 py-1 font-mono-archival text-[10px] uppercase text-[#111111] hover:bg-[#0A0A0A] hover:text-white transition-colors"
                  >
                    {addr.label}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <p className="text-[#595959]">{dict.account.checkoutGuestBanner}</p>
            <Link
              href={`/${locale}/account/login?next=${encodeURIComponent(`/${locale}/checkout`)}`}
              className="font-mono-archival text-[11px] uppercase tracking-[0.1em] text-[#111111] underline underline-offset-4 hover:text-[#595959]"
            >
              {dict.account.checkoutSignInOptional}
            </Link>
          </>
        )}
      </div>

      {/* Zero texture on Checkout Form — maximum clarity */}
      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Guest Form (7 cols) */}
        <div className="lg:col-span-7 space-y-8">
          {error && (
            <div
              role="alert"
              className="border border-[#8F2D2D] bg-[#F9F2F2] p-4 text-xs leading-relaxed text-[#8F2D2D]"
            >
              {error}
            </div>
          )}

          {/* 1. Contact */}
          <section className="space-y-4">
            <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase text-[#111111]">
              {dict.checkout.contactHeading}
            </h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="checkout-name" className="block text-xs text-[#595959]">
                  {dict.checkout.fullName}
                </label>
                <input
                  id="checkout-name"
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                  className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-phone" className="block text-xs text-[#595959]">
                    {dict.checkout.phone}
                  </label>
                  <input
                    id="checkout-phone"
                    required
                    type="tel"
                    value={form.customer_phone}
                    onChange={(e) => setForm((f) => ({ ...f, customer_phone: e.target.value }))}
                    placeholder="08X-XXX-XXXX"
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-email" className="block text-xs text-[#595959]">
                    {dict.checkout.emailOptional}
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={form.customer_email}
                    onChange={(e) => setForm((f) => ({ ...f, customer_email: e.target.value }))}
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Thai Shipping Address */}
          <section className="space-y-4 border-t border-[#E2E1DD] pt-8">
            <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase text-[#111111]">
              {dict.checkout.addressHeading}
            </h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="checkout-address" className="block text-xs text-[#595959]">
                  {dict.checkout.addressLine}
                </label>
                <input
                  id="checkout-address"
                  required
                  value={form.shipping_address_line}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, shipping_address_line: e.target.value }))
                  }
                  className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-subdistrict" className="block text-xs text-[#595959]">
                    {dict.checkout.subdistrict}
                  </label>
                  <input
                    id="checkout-subdistrict"
                    required
                    value={form.subdistrict}
                    onChange={(e) => setForm((f) => ({ ...f, subdistrict: e.target.value }))}
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-district" className="block text-xs text-[#595959]">
                    {dict.checkout.district}
                  </label>
                  <input
                    id="checkout-district"
                    required
                    value={form.district}
                    onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-province" className="block text-xs text-[#595959]">
                    {dict.checkout.province}
                  </label>
                  <input
                    id="checkout-province"
                    required
                    value={form.province}
                    onChange={(e) => setForm((f) => ({ ...f, province: e.target.value }))}
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-postal" className="block text-xs text-[#595959]">
                    {dict.checkout.postalCode}
                  </label>
                  <input
                    id="checkout-postal"
                    required
                    maxLength={5}
                    pattern="[0-9]{5}"
                    value={form.postal_code}
                    onChange={(e) => setForm((f) => ({ ...f, postal_code: e.target.value }))}
                    placeholder="10110"
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm font-mono-archival focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-delivery-note" className="block text-xs text-[#595959]">
                    {dict.checkout.deliveryNote}
                  </label>
                  <input
                    id="checkout-delivery-note"
                    value={form.delivery_note}
                    onChange={(e) => setForm((f) => ({ ...f, delivery_note: e.target.value }))}
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-order-note" className="block text-xs text-[#595959]">
                    {dict.checkout.orderNote}
                  </label>
                  <input
                    id="checkout-order-note"
                    value={form.order_note}
                    onChange={(e) => setForm((f) => ({ ...f, order_note: e.target.value }))}
                    className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3. Payment Method & Consent */}
          <section className="space-y-4 border-t border-[#E2E1DD] pt-8">
            <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase text-[#111111]">
              {dict.checkout.paymentHeading}
            </h2>
            <div className="border border-[#111111] bg-[#F7F6F3] p-4">
              <p className="text-sm font-medium text-[#111111]">
                {dict.checkout.paymentMethodTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#595959]">
                {dict.checkout.paymentMethodDesc}
              </p>
            </div>

            <label className="flex items-start gap-3 text-xs leading-relaxed text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={form.accepted_policies}
                onChange={(e) => setForm((f) => ({ ...f, accepted_policies: e.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-[#0A0A0A]"
              />
              <span>{dict.checkout.acceptPolicies}</span>
            </label>

            <button
              type="submit"
              disabled={!canSubmit}
              className="h-13 w-full bg-[#0A0A0A] font-mono-archival text-xs font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C] transition-colors"
            >
              {submitting ? dict.checkout.submitting : dict.checkout.confirmOrder}
            </button>
          </section>
        </div>

        {/* Right: Server-Validated Order Summary (5 cols) */}
        <div className="lg:col-span-5">
          <div className="border border-[#E2E1DD] bg-[#F7F6F3] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
              {dict.checkout.summaryHeading}
            </h2>

            {quoteError && (
              <div
                role="alert"
                className="border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D] flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {locale === "th"
                    ? "ไม่สามารถโหลดราคาและสต็อกล่าสุดจากเซิร์ฟเวอร์ได้ กรุณากดลองใหม่"
                    : "Unable to validate live server prices & stock. Please retry."}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshQuote()}
                  className="h-8 border border-[#8F2D2D] bg-white px-3 font-mono-archival text-[10px] uppercase hover:bg-[#8F2D2D] hover:text-white"
                >
                  {locale === "th" ? "ลองใหม่" : "Retry"}
                </button>
              </div>
            )}

            <div className="divide-y divide-[#E2E1DD]">
              {(quote?.lines ?? []).map((line) => (
                <div key={line.variantId} className="flex justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-medium text-[#111111]">
                      {locale === "th" ? line.productTitleTh : line.productTitleEn} ×{" "}
                      {line.quantity}
                    </p>
                    <p className="text-[#595959]">
                      {locale === "th" ? line.variantLabelTh : line.variantLabelEn}
                    </p>
                    <p className="mt-0.5 font-mono-archival text-[10px] uppercase text-[#595959]">
                      {line.fulfilmentType === "ready_to_ship"
                        ? dict.availability.readyToShip
                        : line.fulfilmentType === "pre_order"
                          ? dict.availability.preOrder
                          : dict.availability.soldOut}
                    </p>
                  </div>
                  <p className="tabular-price font-medium shrink-0">
                    {line.lineTotalSatang > 0 ? formatThb(line.lineTotalSatang) : "—"}
                  </p>
                </div>
              ))}
            </div>

            {quote?.isMixedCart && (
              <div className="border-l-2 border-[#111111] bg-white p-3 text-xs">
                <p className="font-mono-archival text-[10px] font-semibold uppercase">
                  {dict.cart.mixedNoticeTitle}
                </p>
                <p className="mt-1 text-[#595959]">{dict.cart.mixedNoticeBody}</p>
              </div>
            )}

            <div className="space-y-2 border-t border-[#E2E1DD] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#595959]">{dict.cart.subtotal}</span>
                <span className="tabular-price">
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
              <div className="flex justify-between border-t border-[#E2E1DD] pt-3 text-base font-semibold">
                <span>{dict.cart.grandTotal}</span>
                <span className="tabular-price">
                  {quote ? formatThb(quote.grandTotalSatang) : "—"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[#E2E1DD] pt-4 text-[11px] leading-relaxed text-[#595959]">
              <p>• {dict.checkout.serverTotalsNote}</p>
              <p>• {dict.cart.reservationNote}</p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
