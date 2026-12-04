import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminFulfilmentForms,
  AdminPaymentReviewBox,
} from "@/components/AdminOrderReviewControls";
import {
  formatAdminFulfilmentStatus,
  formatAdminPaymentStatus,
  getAdminLocale,
  tAdmin,
} from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import { getOrderFullDetailForAdmin } from "@/lib/db/payments";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const locale = await getAdminLocale();

  if (!admin.permissions.includes("orders:read")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          {tAdmin(
            locale,
            "403 ไม่มีสิทธิ์เข้าถึง — ต้องมีสิทธิ์ orders:read",
            "403 Forbidden — Missing orders:read permission."
          )}
        </div>
      </AdminShell>
    );
  }

  const canVerifyPayments = admin.permissions.includes("payments:verify");
  const canUpdateFulfilment = admin.permissions.includes("fulfilment:update");

  const { id } = await params;
  const detail = await getOrderFullDetailForAdmin(id);
  if (!detail) notFound();

  const { order, items, submissions, shipments, auditLogs } = detail;

  return (
    <AdminShell>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <p className="font-mono-archival text-[10px] tracking-[0.14em] uppercase text-[#595959]">
              {tAdmin(locale, "ตรวจสอบคำสั่งซื้อและการจัดส่ง", "ORDER REVIEW & FULFILMENT")}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {order.order_ref}
            </h1>
            <div className="mt-2 flex flex-wrap gap-2 font-mono-archival text-[10px]">
              <span className="border border-[#111111] bg-white px-2 py-0.5">
                {tAdmin(locale, "ชำระเงิน: ", "Payment: ")}
                {formatAdminPaymentStatus(locale, order.payment_status)}
              </span>
              <span className="border border-[#111111] bg-white px-2 py-0.5">
                {tAdmin(locale, "จัดส่ง: ", "Fulfilment: ")}
                {formatAdminFulfilmentStatus(locale, order.fulfilment_status)}
              </span>
              <span
                className={`px-2 py-0.5 ${
                  order.customer_id
                    ? "bg-[#0A0A0A] text-white"
                    : "border border-[#E2E1DD] bg-[#F7F6F3] text-[#595959]"
                }`}
              >
                {order.customer_id
                  ? tAdmin(locale, "ออเดอร์สมาชิก", "MEMBER ORDER")
                  : tAdmin(locale, "ออเดอร์ GUEST", "GUEST ORDER")}
              </span>
              {order.is_mixed_cart === 1 && (
                <span className="bg-[#141414] px-2 py-0.5 text-white">
                  {tAdmin(locale, "ตะกร้าผสม (ส่งพร้อมกัน)", "MIXED CART (SHIP TOGETHER)")}
                </span>
              )}
            </div>
          </div>
          <Link
            href="/admin/orders"
            className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
          >
            &larr; {tAdmin(locale, "กลับไปรายการคำสั่งซื้อ", "Back to Orders")}
          </Link>
        </div>

        {/* Split-View: Left Order/Fulfilment/Audit | Right Private Payment Slips */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-[#E2E1DD] bg-white p-5 space-y-2 text-xs">
              <h2 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.08em] border-b border-[#E2E1DD] pb-2">
                {tAdmin(locale, "ข้อมูลลูกค้าและที่อยู่จัดส่ง", "Customer & Shipping Address")}
              </h2>
              <p className="text-sm font-medium text-[#111111]">{order.customer_name}</p>
              <p className="text-[#595959]">
                {order.customer_phone} {order.customer_email ? `• ${order.customer_email}` : ""}
              </p>
              <p className="leading-relaxed">
                {order.shipping_address_line}, {order.subdistrict}, {order.district},{" "}
                {order.province} {order.postal_code}
              </p>
              {order.delivery_note && (
                <p className="text-[#595959]">
                  {tAdmin(locale, "หมายเหตุจัดส่ง: ", "Delivery: ")}
                  {order.delivery_note}
                </p>
              )}
              {order.order_note && (
                <p className="text-[#595959]">
                  {tAdmin(locale, "หมายเหตุออเดอร์: ", "Note: ")}
                  {order.order_note}
                </p>
              )}
            </div>

            <div className="border border-[#E2E1DD] bg-white p-5">
              <h2 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.08em] border-b border-[#E2E1DD] pb-2">
                {tAdmin(locale, "รายการสินค้า (บันทึก Snapshot)", "Order Items (Snapshot)")}
              </h2>
              <div className="divide-y divide-[#F2F1ED]">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 py-3 text-xs">
                    <div>
                      <p className="font-medium">
                        {locale === "th" ? item.product_title_th : item.product_title_en}
                      </p>
                      <p className="text-[#595959]">
                        {item.sku} • {locale === "th" ? item.variant_label_th : item.variant_label_en} ×{" "}
                        {item.quantity} ({item.fulfilment_type})
                      </p>
                    </div>
                    <p className="tabular-price font-medium">{formatThb(item.line_total_satang)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1 border-t border-[#E2E1DD] pt-3 text-xs">
                <div className="flex justify-between text-[#595959]">
                  <span>{tAdmin(locale, "ยอดรวมสินค้า", "Subtotal")}</span>
                  <span className="tabular-price">{formatThb(order.subtotal_satang)}</span>
                </div>
                <div className="flex justify-between text-[#595959]">
                  <span>{tAdmin(locale, "ค่าจัดส่ง", "Shipping")}</span>
                  <span className="tabular-price">{formatThb(order.shipping_satang)}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm pt-1">
                  <span>{tAdmin(locale, "ยอดรวมสุทธิ", "Grand Total")}</span>
                  <span className="tabular-price">{formatThb(order.grand_total_satang)}</span>
                </div>
              </div>
            </div>

            {canUpdateFulfilment && <AdminFulfilmentForms order={order} locale={locale} />}

            {shipments.length > 0 && (
              <div className="border border-[#E2E1DD] bg-white p-5 space-y-2 text-xs">
                <h3 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.08em]">
                  {tAdmin(locale, "ประวัติการจัดส่ง", "Recorded Shipments")} ({shipments.length})
                </h3>
                {shipments.map((s) => (
                  <div key={s.id} className="border-t border-[#F2F1ED] pt-2">
                    <p className="font-medium">
                      {s.carrier_name} — <span className="font-mono-archival">{s.tracking_number}</span>
                    </p>
                    <p className="font-mono-archival text-[10px] text-[#595959]">
                      {formatBangkokDateTime(s.shipped_at)} {s.notes ? `• ${s.notes}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {(admin.permissions.includes("admins:manage") || canVerifyPayments) && (
              <div className="border border-[#E2E1DD] bg-white p-5 space-y-2 text-xs">
                <h3 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.08em]">
                  {tAdmin(locale, "ประวัติการดำเนินการ (Audit Timeline)", "Audit Timeline (Read-Only)")}
                </h3>
                {auditLogs.length === 0 ? (
                  <p className="text-[#595959]">
                    {tAdmin(locale, "ยังไม่มีประวัติการดำเนินการ", "No audit events recorded.")}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#F2F1ED]">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="py-2 font-mono-archival text-[11px]">
                        <span className="text-[#595959]">{formatBangkokDateTime(log.created_at)}</span> —{" "}
                        <strong className="text-[#111111]">{log.action}</strong> ({log.actor_type}:{" "}
                        {log.actor_id})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* RIGHT (5 cols): Private Payment Evidence Review (Strictly payments:verify only) */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-mono-archival text-xs font-semibold uppercase tracking-[0.1em]">
              {tAdmin(locale, "หลักฐานการชำระเงินส่วนตัว", "Private Payment Evidence")} ({submissions.length})
            </h2>
            {!canVerifyPayments ? (
              <div className="border border-[#E2E1DD] bg-white p-6 text-xs text-[#595959]">
                {tAdmin(
                  locale,
                  "จำกัดสิทธิ์การดูสลิปโอนเงินส่วนตัวเฉพาะผู้จัดการร้านและเจ้าของร้าน (payments:verify) เพื่อคุ้มครองข้อมูลส่วนบุคคลของลูกค้า",
                  "Private customer bank slips are restricted to Store Manager and Owner roles (payments:verify) for customer data privacy."
                )}
              </div>
            ) : submissions.length === 0 ? (
              <div className="border border-[#E2E1DD] bg-white p-6 text-xs text-[#595959]">
                {tAdmin(
                  locale,
                  "ลูกค้ายังไม่ได้อัปโหลดสลิปโอนเงิน ห้ามเปลี่ยนสถานะเป็นชำระเงินแล้ว (Paid) โดยไม่ตรวจสอบยอดเงินเข้าบัญชีธนาคารจริง",
                  "No payment slip uploaded by the customer yet. Payment status cannot be marked Paid without verifying actual bank transfer receipt."
                )}
              </div>
            ) : (
              submissions.map((sub) => (
                <AdminPaymentReviewBox
                  key={sub.id}
                  submission={sub}
                  orderPaymentStatus={order.payment_status}
                  orderFulfilmentStatus={order.fulfilment_status}
                  canVerifyPayments={canVerifyPayments}
                  locale={locale}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
