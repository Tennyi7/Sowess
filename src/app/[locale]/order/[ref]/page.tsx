import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { CopyTextButton } from "@/components/CopyTextButton";
import { PaymentSlipUploadForm } from "@/components/PaymentSlipUploadForm";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import { BRAND_SLOGAN, getDictionary, isLocale } from "@/lib/i18n";
import { getGuestOrderByRefAndToken } from "@/lib/db/orders";
import {
  getOrderPaymentsAndShipments,
  getPaymentInstructionsConfig,
} from "@/lib/db/payments";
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
  const isTh = locale === "th";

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

  const [paymentConfig, extras] = await Promise.all([
    getPaymentInstructionsConfig(),
    getOrderPaymentsAndShipments(order.id),
  ]);

  const host = hdrs.get("host") || "localhost:3000";
  const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  const safeToken = token ?? "";
  const privateLink = `${proto}://${host}/${locale}/order/${order.order_ref}?token=${encodeURIComponent(safeToken)}`;

  const isExpiredCancelled =
    order.fulfilment_status === "cancelled" && order.payment_status === "awaiting_payment";
  const canSubmitSlip =
    order.fulfilment_status !== "cancelled" &&
    order.payment_status !== "paid" &&
    order.payment_status !== "refunded";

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
          <p
            className={`mt-2 font-display text-lg font-semibold uppercase ${
              order.payment_status === "paid"
                ? "text-[#244D36]"
                : order.payment_status === "rejected"
                  ? "text-[#8F2D2D]"
                  : "text-[#111111]"
            }`}
          >
            {dict.order.paymentStatuses[order.payment_status] ?? order.payment_status}
          </p>
          {order.reservation_expires_at &&
            order.payment_status === "awaiting_payment" &&
            order.fulfilment_status !== "cancelled" && (
              <p className="mt-2 font-mono-archival text-[11px] text-[#595959]">
                {dict.order.reservationUntilLabel}:{" "}
                {formatBangkokDateTime(order.reservation_expires_at)}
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

      {/* Carrier & Tracking Numbers (Shown whenever admin records shipment) */}
      {extras.shipments.length > 0 && (
        <div className="mt-6 border border-[#111111] bg-white p-6 space-y-3">
          <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase">
            {isTh ? "ข้อมูลการจัดส่งและเลขพัสดุ" : "SHIPPING & TRACKING"}
          </h2>
          <div className="divide-y divide-[#E2E1DD]">
            {extras.shipments.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="text-xs space-y-0.5">
                  <p className="font-medium text-sm text-[#111111]">{s.carrier_name}</p>
                  <p className="font-mono-archival text-xs text-[#111111]">{s.tracking_number}</p>
                  {s.notes && <p className="text-[#595959]">{s.notes}</p>}
                </div>
                <CopyTextButton
                  value={s.tracking_number}
                  label={isTh ? "คัดลอกเลขพัสดุ" : "COPY TRACKING"}
                  copiedLabel={dict.order.copied}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment Instructions (Owner-Supplied Only) + Private Slip Upload */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bank / QR Panel */}
        <div className="lg:col-span-6 border border-[#E2E1DD] bg-white p-6 space-y-4">
          <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
            {dict.order.paymentNextStepHeading}
          </h2>

          {paymentConfig.enabled ? (
            <div className="space-y-4 text-xs">
              {paymentConfig.qrStorageKey && (
                <div className="border border-[#E2E1DD] bg-[#F7F6F3] p-4 flex justify-center">
                  <img
                    src="/api/payment-qr"
                    alt="SOWESS BKK Payment QR"
                    className="max-h-64 w-auto object-contain"
                  />
                </div>
              )}
              <div className="space-y-2 border border-[#E2E1DD] bg-[#F7F6F3] p-4">
                {paymentConfig.bankName && (
                  <p>
                    <span className="text-[#595959]">{isTh ? "ธนาคาร: " : "Bank: "}</span>
                    <strong className="text-[#111111]">{paymentConfig.bankName}</strong>
                  </p>
                )}
                {paymentConfig.accountName && (
                  <p>
                    <span className="text-[#595959]">{isTh ? "ชื่อบัญชี: " : "Account Name: "}</span>
                    <strong className="text-[#111111]">{paymentConfig.accountName}</strong>
                  </p>
                )}
                {paymentConfig.accountNumber && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p>
                      <span className="text-[#595959]">{isTh ? "เลขบัญชี: " : "Account No.: "}</span>
                      <strong className="font-mono-archival text-sm text-[#111111]">
                        {paymentConfig.accountNumber}
                      </strong>
                    </p>
                    <CopyTextButton
                      value={paymentConfig.accountNumber}
                      label={isTh ? "คัดลอกเลขบัญชี" : "COPY"}
                      copiedLabel={dict.order.copied}
                    />
                  </div>
                )}
                {paymentConfig.promptPayId && (
                  <p>
                    <span className="text-[#595959]">PromptPay: </span>
                    <strong className="font-mono-archival text-[#111111]">
                      {paymentConfig.promptPayId}
                    </strong>
                  </p>
                )}
                <p className="border-t border-[#E2E1DD] pt-2 text-sm">
                  <span className="text-[#595959]">{isTh ? "ยอดโอนสุทธิ: " : "Exact Amount: "}</span>
                  <strong className="tabular-price text-[#111111]">
                    {formatThb(order.grand_total_satang)}
                  </strong>
                </p>
              </div>
              {(isTh ? paymentConfig.instructionsTh : paymentConfig.instructionsEn) && (
                <p className="leading-relaxed text-[#595959] whitespace-pre-line">
                  {isTh ? paymentConfig.instructionsTh : paymentConfig.instructionsEn}
                </p>
              )}
            </div>
          ) : (
            <div className="border border-[#111111] bg-[#F7F6F3] p-4 text-xs leading-relaxed text-[#111111]">
              {isTh
                ? "ข้อมูลบัญชีธนาคารและ PromptPay QR จริงของ SOWESS BKK ยังไม่ได้เปิดแสดงผล (เจ้าของร้านสามารถตั้งค่าและเปิดใช้งานได้ในหน้า Admin Settings เมื่อพร้อมรับชำระเงินจริง)"
                : "Official SOWESS BKK bank account details and PromptPay QR are currently disabled for staging safety. The owner can configure and enable them in Admin Settings when ready."}
            </div>
          )}
        </div>

        {/* Private Slip Upload + Submission History */}
        <div className="lg:col-span-6 border border-[#E2E1DD] bg-white p-6 space-y-5">
          <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
            {isTh ? "อัปโหลดหลักฐานการโอนเงิน (ส่วนตัว)" : "UPLOAD PAYMENT EVIDENCE (PRIVATE)"}
          </h2>

          {canSubmitSlip ? (
            <PaymentSlipUploadForm
              orderRef={order.order_ref}
              guestToken={safeToken}
              locale={locale}
            />
          ) : (
            <p className="text-xs text-[#595959]">
              {order.payment_status === "paid"
                ? isTh
                  ? "คำสั่งซื้อนี้ได้รับการยืนยันการชำระเงินเรียบร้อยแล้ว"
                  : "Payment for this order has been verified and marked Paid."
                : isTh
                  ? "คำสั่งซื้อนี้ไม่สามารถส่งสลิปเพิ่มเติมได้"
                  : "This order is closed for further payment slip uploads."}
            </p>
          )}

          {extras.submissions.length > 0 && (
            <div className="space-y-3 border-t border-[#E2E1DD] pt-4">
              <p className="font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959]">
                {isTh ? "ประวัติการส่งสลิป" : "SUBMITTED SLIPS"} ({extras.submissions.length})
              </p>
              {extras.submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center gap-3 border border-[#E2E1DD] bg-[#F7F6F3] p-3 text-xs"
                >
                  <img
                    src={`/api/slips/${encodeURIComponent(sub.id)}?ref=${encodeURIComponent(order.order_ref)}&token=${encodeURIComponent(safeToken)}`}
                    alt="Uploaded slip thumbnail"
                    className="h-14 w-14 shrink-0 border border-[#E2E1DD] object-cover bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono-archival text-[10px] uppercase font-semibold">
                      {sub.review_status}
                    </p>
                    <p className="font-mono-archival text-[10px] text-[#595959] truncate">
                      {formatBangkokDateTime(sub.created_at)}
                    </p>
                    {sub.review_note && (
                      <p className="mt-1 text-[11px] text-[#111111]">{sub.review_note}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Immutable Items Snapshot + Shipping Details */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 border border-[#E2E1DD] bg-white p-6">
          <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
            {dict.order.itemsHeading}
          </h2>
          <div className="divide-y divide-[#E2E1DD]">
            {order.items.map((item) => {
              const eta = isTh ? item.preorder_eta_snapshot_th : item.preorder_eta_snapshot_en;
              return (
                <div key={item.id} className="flex justify-between gap-4 py-4 text-xs">
                  <div>
                    <p className="font-medium text-sm text-[#111111]">
                      {isTh ? item.product_title_th : item.product_title_en}
                    </p>
                    <p className="mt-0.5 text-[#595959]">
                      {isTh ? item.variant_label_th : item.variant_label_en} •{" "}
                      <span className="font-mono-archival">{item.sku}</span> × {item.quantity}
                    </p>
                    <p className="mt-1 font-mono-archival text-[10px] uppercase text-[#595959]">
                      {item.fulfilment_type === "ready_to_ship"
                        ? dict.availability.readyToShip
                        : eta
                          ? `${dict.availability.preOrder} — ${eta}`
                          : dict.availability.preOrder}
                    </p>
                  </div>
                  <p className="tabular-price text-sm font-medium shrink-0">
                    {formatThb(item.line_total_satang)}
                  </p>
                </div>
              );
            })}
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
