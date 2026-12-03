import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminChangeOwnPasswordForm } from "@/components/AdminUsersClient";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import {
  computeVariantAvailableReady,
  listAdminProducts,
  listRecentAuditLogs,
} from "@/lib/db/catalogue";
import { listAdminOrders } from "@/lib/db/orders";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const locale = await getAdminLocale();
  const canReadOrders = admin.permissions.includes("orders:read");
  const canWriteProducts = admin.permissions.includes("products:write");
  const canViewAuditLogs = admin.permissions.includes("admins:manage");

  const [products, orders, auditLogs] = await Promise.all([
    canWriteProducts ? listAdminProducts() : Promise.resolve([]),
    canReadOrders ? listAdminOrders() : Promise.resolve([]),
    canViewAuditLogs ? listRecentAuditLogs(10) : Promise.resolve([]),
  ]);

  const pendingPaymentReviews = orders.filter((o) => o.payment_status === "payment_review").length;
  const grossOrderSatang = orders
    .filter((o) => o.fulfilment_status !== "cancelled")
    .reduce((sum, o) => sum + o.grand_total_satang, 0);
  const lowStockVariants = products.flatMap((p) =>
    p.variants.filter((v) => v.is_active === 1 && v.preorder_enabled === 0 && computeVariantAvailableReady(v) <= 3)
  ).length;
  const preorderVariants = products.flatMap((p) =>
    p.variants.filter((v) => v.is_active === 1 && v.preorder_enabled === 1)
  ).length;

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
              SOWESS BKK — {tAdmin(locale, "ระบบจัดการร้านค้า", "ADMIN OPERATIONS")}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {tAdmin(locale, "ภาพรวมการดำเนินงาน", "Operational Overview")}
            </h1>
            <p className="mt-1 text-xs text-[#595959]">
              {tAdmin(
                locale,
                "ตัวเลขด้านล่างเป็นประมาณการเพื่อการดำเนินงานเท่านั้น ไม่ใช่เอกสารทางบัญชี",
                "Figures below are operational estimates only, not accounting records."
              )}
            </p>
          </div>
          <div className="flex gap-2">
            {canReadOrders && (
              <Link
                href="/admin/orders"
                className="inline-flex h-10 items-center border border-[#111111] bg-white px-4 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
              >
                {tAdmin(locale, "คำสั่งซื้อ", "Orders")} ({orders.length})
              </Link>
            )}
            {canWriteProducts && (
              <Link
                href="/admin/products/new"
                className="inline-flex h-10 items-center bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
              >
                {tAdmin(locale, "+ เพิ่มสินค้าใหม่", "+ New Product")}
              </Link>
            )}
          </div>
        </div>

        {/* Summary Cards (Scoped by Role Permissions) */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {canReadOrders && (
            <>
              <Link href="/admin/orders" className="border border-[#E2E1DD] bg-white p-5 hover:border-[#111111]">
                <p className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                  {tAdmin(locale, "สลิปรอตรวจสอบ", "Pending Slip Reviews")}
                </p>
                <p className="mt-2 font-display text-3xl font-semibold">{pendingPaymentReviews}</p>
              </Link>
              <div className="border border-[#E2E1DD] bg-white p-5">
                <p className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                  {tAdmin(locale, "มูลค่าคำสั่งซื้อรวม (ประมาณ)", "Gross Order Value (Est.)")}
                </p>
                <p className="mt-2 font-display text-2xl font-semibold tabular-price">
                  {formatThb(grossOrderSatang)}
                </p>
              </div>
            </>
          )}
          {canWriteProducts && (
            <>
              <div className="border border-[#E2E1DD] bg-white p-5">
                <p className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                  {tAdmin(locale, "พร้อมส่งใกล้หมด (≤ 3)", "Low-Stock Ready Variants")}
                </p>
                <p className="mt-2 font-display text-3xl font-semibold">{lowStockVariants}</p>
              </div>
              <div className="border border-[#E2E1DD] bg-white p-5">
                <p className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                  {tAdmin(locale, "ตัวเลือกพรีออเดอร์ที่เปิดอยู่", "Active Pre-Order Variants")}
                </p>
                <p className="mt-2 font-display text-3xl font-semibold">{preorderVariants}</p>
              </div>
            </>
          )}
        </div>

        {/* Recent Audit Logs (Owner-only per Privacy Data Map) */}
        {canViewAuditLogs && (
          <div className="border border-[#E2E1DD] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E2E1DD] pb-3">
              <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
                {tAdmin(locale, "บันทึกกิจกรรมล่าสุด (Audit Logs)", "Recent Audit Logs")}
              </h2>
              <Link
                href="/admin/products"
                className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
              >
                {tAdmin(locale, "จัดการสินค้า →", "Manage Products →")}
              </Link>
            </div>

            {auditLogs.length === 0 ? (
              <p className="mt-4 text-xs text-[#595959]">
                {tAdmin(locale, "ยังไม่มีบันทึกกิจกรรม", "No audit events recorded yet.")}
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E1DD] font-mono-archival text-[10px] uppercase text-[#595959]">
                    <tr>
                      <th className="py-2 pr-4">{tAdmin(locale, "เวลา (UTC)", "Time (UTC)")}</th>
                      <th className="py-2 pr-4">{tAdmin(locale, "การกระทำ", "Action")}</th>
                      <th className="py-2 pr-4">{tAdmin(locale, "รายการ", "Entity")}</th>
                      <th className="py-2">{tAdmin(locale, "ผู้ดำเนินการ", "Actor")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F1ED]">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-4 font-mono-archival text-[11px] text-[#595959]">
                          {log.created_at}
                        </td>
                        <td className="py-2.5 pr-4 font-mono-archival font-medium">{log.action}</td>
                        <td className="py-2.5 pr-4 text-[#595959]">
                          {log.entity_type} ({log.entity_id})
                        </td>
                        <td className="py-2.5 font-mono-archival text-[11px]">{log.actor_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Self-service password change for all authenticated admin roles */}
        <AdminChangeOwnPasswordForm locale={locale} />
      </div>
    </AdminShell>
  );
}
