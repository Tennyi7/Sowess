import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminFulfilmentForms,
  AdminPaymentReviewBox,
} from "@/components/AdminOrderReviewControls";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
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
  if (!admin.permissions.includes("orders:read")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          403 Forbidden — Missing <code>orders:read</code> permission.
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
              ORDER REVIEW &amp; FULFILMENT
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {order.order_ref}
            </h1>
            <div className="mt-2 flex flex-wrap gap-2 font-mono-archival text-[10px] uppercase">
              <span className="border border-[#111111] bg-white px-2 py-0.5">
                Payment: {order.payment_status}
              </span>
              <span className="border border-[#111111] bg-white px-2 py-0.5">
                Fulfilment: {order.fulfilment_status}
              </span>
              <span
                className={`px-2 py-0.5 ${
                  order.customer_id
                    ? "bg-[#0A0A0A] text-white"
                    : "border border-[#E2E1DD] bg-[#F7F6F3] text-[#595959]"
                }`}
              >
                {order.customer_id ? "MEMBER ORDER" : "GUEST ORDER"}
              </span>
              {order.is_mixed_cart === 1 && (
                <span className="bg-[#141414] px-2 py-0.5 text-white">
                  MIXED CART (SHIP TOGETHER)
                </span>
              )}
            </div>
          </div>
          <Link
            href="/admin/orders"
            className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
          >
            &larr; Back to Orders
          </Link>
        </div>

        {/* Split-View: Left Order/Fulfilment/Audit | Right Private Payment Slips */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Customer & Address */}
            <div className="border border-[#E2E1DD] bg-white p-5 space-y-2 text-xs">
              <h2 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.1em] border-b border-[#E2E1DD] pb-2">
                Customer &amp; Shipping Address
              </h2>
              <p className="text-sm font-medium text-[#111111]">{order.customer_name}</p>
              <p className="text-[#595959]">
                {order.customer_phone} {order.customer_email ? `• ${order.customer_email}` : ""}
              </p>
              <p className="leading-relaxed">
                {order.shipping_address_line}, {order.subdistrict}, {order.district},{" "}
                {order.province} {order.postal_code}
              </p>
              {order.delivery_note && <p className="text-[#595959]">Delivery: {order.delivery_note}</p>}
              {order.order_note && <p className="text-[#595959]">Note: {order.order_note}</p>}
            </div>

            {/* Immutable Items Snapshot */}
            <div className="border border-[#E2E1DD] bg-white p-5">
              <h2 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.1em] border-b border-[#E2E1DD] pb-2">
                Order Items (Snapshot)
              </h2>
              <div className="divide-y divide-[#F2F1ED]">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 py-3 text-xs">
                    <div>
                      <p className="font-medium">{item.product_title_en}</p>
                      <p className="text-[#595959]">
                        {item.sku} • {item.variant_label_en} × {item.quantity} ({item.fulfilment_type})
                      </p>
                    </div>
                    <p className="tabular-price font-medium">{formatThb(item.line_total_satang)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1 border-t border-[#E2E1DD] pt-3 text-xs">
                <div className="flex justify-between text-[#595959]">
                  <span>Subtotal</span>
                  <span className="tabular-price">{formatThb(order.subtotal_satang)}</span>
                </div>
                <div className="flex justify-between text-[#595959]">
                  <span>Shipping</span>
                  <span className="tabular-price">{formatThb(order.shipping_satang)}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm pt-1">
                  <span>Grand Total</span>
                  <span className="tabular-price">{formatThb(order.grand_total_satang)}</span>
                </div>
              </div>
            </div>

            {/* Fulfilment & Tracking Forms */}
            {canUpdateFulfilment && <AdminFulfilmentForms order={order} />}

            {/* Recorded Shipments */}
            {shipments.length > 0 && (
              <div className="border border-[#E2E1DD] bg-white p-5 space-y-2 text-xs">
                <h3 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.1em]">
                  Recorded Shipments ({shipments.length})
                </h3>
                {shipments.map((s) => (
                  <div key={s.id} className="border-t border-[#F2F1ED] pt-2">
                    <p className="font-medium">
                      {s.carrier_name} — <span className="font-mono-archival">{s.tracking_number}</span>
                    </p>
                    <p className="font-mono-archival text-[10px] text-[#595959]">
                      {s.shipped_at} {s.notes ? `• ${s.notes}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Audit Timeline */}
            <div className="border border-[#E2E1DD] bg-white p-5 space-y-2 text-xs">
              <h3 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.1em]">
                Audit Timeline (Read-Only)
              </h3>
              {auditLogs.length === 0 ? (
                <p className="text-[#595959]">No audit events recorded.</p>
              ) : (
                <ul className="divide-y divide-[#F2F1ED]">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="py-2 font-mono-archival text-[11px]">
                      <span className="text-[#595959]">{log.created_at}</span> —{" "}
                      <strong className="text-[#111111]">{log.action}</strong> ({log.actor_type}:{" "}
                      {log.actor_id})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* RIGHT (5 cols): Private Payment Evidence Review */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-mono-archival text-xs font-semibold uppercase tracking-[0.12em]">
              Private Payment Evidence ({submissions.length})
            </h2>
            {submissions.length === 0 ? (
              <div className="border border-[#E2E1DD] bg-white p-6 text-xs text-[#595959]">
                No payment slip uploaded by the customer yet. Payment status cannot be marked Paid
                without verifying actual bank transfer receipt.
              </div>
            ) : (
              submissions.map((sub) => (
                <AdminPaymentReviewBox
                  key={sub.id}
                  submission={sub}
                  orderPaymentStatus={order.payment_status}
                  canVerifyPayments={canVerifyPayments}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
