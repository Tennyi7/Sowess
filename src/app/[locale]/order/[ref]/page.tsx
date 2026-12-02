import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { CopyTextButton } from "@/components/CopyTextButton";
import { BRAND_SLOGAN, getDictionary, isLocale } from "@/lib/i18n";
import { getGuestOrderByRefAndToken } from "@/lib/db/orders";
import { formatThb } from "@/lib/money";
import { consumeRateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export default async function GuestOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; ref: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale, ref } = await params;
  if (!isLocale(locale)) notFound();
  const { token } = await searchParams;
  const dict = getDictionary(locale);

  const hdrs = await headers();
  const ip =
    hdrs.get("cf-connecting-ip") ||
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  const rate = consumeRateLimit(`lookup:${ip}:${ref.toUpperCase()}`, 30, 15 * 60 * 1000);

  const order = rate.allowed ? await getGuestOrderByRefAndToken(ref, token) : null;

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#8F2D2D]">
          {rate.allowed ? "404 / ACCESS DENIED" : "429 / RATE LIMITED"}
        </p>
        <h1 className="mt-3 font-display text-2xl font-semibold uppercase">
          {dict.order.notFoundTitle}
        </h1>
        <p className="mt-3 text-sm text-[#595959]">{dict.order.notFoundBody}</p>
        <Link
          href={`/${locale}/track-order`}
          className="mt-8 inline-flex h-11 items-center bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA]"
        >
          {dict.cart.trackOrder}
        </Link>
      </div>
    );
  }

  const host = hdrs.get("host") || "localhost:3000";
  const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  const privateLink = `${proto}://${host}/${locale}/order/${order.order_ref}?token=${encodeURIComponent(token ?? "")}`;

  const isExpiredCancelled =
    order.fulfilment_status === "cancelled" && order.payment_status === "awaiting_payment";

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-8 sm:py-14">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E1DD] pb-6">
        <div>
          <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
            {dict.order.orderRefLabel}: {order.order_ref}
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em]">
            {dict.order.confirmedTitle}
          </h1>
          <p className="mt-1 text-xs text-[#595959]">{dict.order.keepLinkWarning}</p>
        </div>
        <CopyTextButton
          value={privateLink}
          label={dict.order.copyLink}
          copiedLabel={dict.order.copied}
        />
      </div>

      {/* Expired Banner */}
      {isExpiredCancelled && (
        <div
          role="alert"
          className="mt-6 border border-[#8F2D2D] bg-[#F9F2F2] p-4 text-xs leading-relaxed text-[#8F2D2D]"
        >
          {dict.order.expiredBanner}
        </div>
      )}

      {/* Separate Payment & Fulfilment Status Strip (ADR-003) */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="border border-[#E2E1DD] bg-[#F7F6F3] p-5">
          <p className="font-mono-archival text-[10px] tracking-[0.14em] uppercase text-[#595959]">
            {dict.order.paymentStatusLabel}
          </p>
          <p className="mt-2 font-display text-lg font-semibold uppercase">
            {dict.order.paymentStatuses[order.payment_status] ?? order.payment_status}
          </p>
          {order.reservation_expires_at && order.payment_status === "awaiting_payment" && (
            <p className="mt-2 font-mono-archival text-[11px] text-[#595959]">
              {dict.order.reservationUntilLabel}: {order.reservation_expires_at}
            </p>
          )}
        </div>

        <div className="border border-[#E2E1DD] bg-[#F7F6F3] p-5">
          <p className="font-mono-archival text-[10px] tracking-[0.14em] uppercase text-[#595959]">
            {dict.order.fulfilmentStatusLabel}
          </p>
          <p className="mt-2 font-display text-lg font-semibold uppercase">
            {dict.order.fulfilmentStatuses[order.fulfilment_status] ?? order.fulfilment_status}
          </p>
          {order.is_mixed_cart === 1 && (
            <p className="mt-2 text-xs text-[#595959]">{dict.cart.mixedNoticeBody}</p>
          )}
        </div>
      </div>

      {/* Payment Next Step (Honest Phase 4 Placeholder — zero invented bank/QR info) */}
      <div className="mt-6 border border-[#111111] bg-white p-6">
        <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase">
          {dict.order.paymentNextStepHeading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#595959]">
          {dict.order.paymentPhase4Placeholder}
        </p>
      </div>

      {/* Immutable Items Snapshot + Shipping Details */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 border border-[#E2E1DD] bg-white p-6">
          <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
            {dict.order.itemsHeading}
          </h2>
          <div className="divide-y divide-[#E2E1DD]">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-4 py-4 text-xs">
                <div>
                  <p className="font-medium text-sm text-[#111111]">
                    {locale === "th" ? item.product_title_th : item.product_title_en}
                  </p>
                  <p className="mt-0.5 text-[#595959]">
                    {locale === "th" ? item.variant_label_th : item.variant_label_en} •{" "}
                    <span className="font-mono-archival">{item.sku}</span> × {item.quantity}
                  </p>
                  <p className="mt-1 font-mono-archival text-[10px] uppercase text-[#595959]">
                    {item.fulfilment_type === "ready_to_ship"
                      ? dict.availability.readyToShip
                      : `${dict.availability.preOrder} — ${
                          locale === "th"
                            ? item.preorder_eta_snapshot_th
                            : item.preorder_eta_snapshot_en
                        }`}
                  </p>
                </div>
                <p className="tabular-price text-sm font-medium shrink-0">
                  {formatThb(item.line_total_satang)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-[#E2E1DD] pt-4 text-sm">
            <div className="flex justify-between text-[#595959]">
              <span>{dict.cart.subtotal}</span>
              <span className="tabular-price">{formatThb(order.subtotal_satang)}</span>
            </div>
            <div className="flex justify-between text-[#595959]">
              <span>{dict.cart.shipping}</span>
              <span className="tabular-price">{formatThb(order.shipping_satang)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E2E1DD] pt-2 text-base font-semibold">
              <span>{dict.cart.grandTotal}</span>
              <span className="tabular-price">{formatThb(order.grand_total_satang)}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 border border-[#E2E1DD] bg-[#F7F6F3] p-6 space-y-3 text-xs">
          <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
            {dict.order.shippingToHeading}
          </h2>
          <p className="text-sm font-medium text-[#111111]">{order.customer_name}</p>
          <p className="text-[#595959]">{order.customer_phone}</p>
          {order.customer_email && <p className="text-[#595959]">{order.customer_email}</p>}
          <p className="leading-relaxed text-[#111111]">
            {order.shipping_address_line}
            <br />
            {order.subdistrict}, {order.district}
            <br />
            {order.province} {order.postal_code}
          </p>
          {order.delivery_note && (
            <p className="pt-2 text-[#595959]">Delivery note: {order.delivery_note}</p>
          )}
          {order.order_note && <p className="text-[#595959]">Order note: {order.order_note}</p>}

          <p className="pt-6 border-t border-[#E2E1DD] font-mono-archival text-[10px] tracking-[0.12em] text-[#595959]">
            SOWESS BKK — &ldquo;{BRAND_SLOGAN}&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
}
