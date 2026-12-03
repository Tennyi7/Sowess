import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import { listAdminOrders } from "@/lib/db/orders";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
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

  const orders = await listAdminOrders();

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {tAdmin(locale, "รายการคำสั่งซื้อ", "Orders")} ({orders.length})
            </h1>
            <p className="mt-1 text-xs text-[#595959]">
              {tAdmin(
                locale,
                "กดปุ่ม 'ตรวจสอบ' เพื่อดูสลิปโอนเงินส่วนตัว ยืนยันยอดชำระเงิน อัปเดตสถานะจัดส่ง และบันทึกเลขพัสดุ",
                "Click Review to inspect private payment slips, manually verify bank transfers, update fulfilment status, and record carrier tracking numbers."
              )}
            </p>
          </div>
          {admin.permissions.includes("data:export") && (
            <a
              href="/api/admin/export/orders"
              className="inline-flex h-10 items-center border border-[#111111] bg-white px-4 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
            >
              {tAdmin(locale, "ส่งออก CSV คำสั่งซื้อ", "Export Orders CSV")}
            </a>
          )}
        </div>

        <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] tracking-[0.08em] uppercase text-[#595959]">
              <tr>
                <th className="p-3">{tAdmin(locale, "เลขออเดอร์", "Order Ref")}</th>
                <th className="p-3">{tAdmin(locale, "ลูกค้า", "Customer")}</th>
                <th className="p-3">{tAdmin(locale, "จำนวนรายการ", "Items")}</th>
                <th className="p-3">{tAdmin(locale, "ยอดรวมสุทธิ", "Grand Total")}</th>
                <th className="p-3">{tAdmin(locale, "การชำระเงิน", "Payment")}</th>
                <th className="p-3">{tAdmin(locale, "การจัดส่ง", "Fulfilment")}</th>
                <th className="p-3">{tAdmin(locale, "เวลาสั่ง (เวลาไทย)", "Created (UTC+7)")}</th>
                <th className="p-3 text-right">{tAdmin(locale, "จัดการ", "Action")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1DD]">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[#595959]">
                    {tAdmin(locale, "ยังไม่มีคำสั่งซื้อในระบบ", "No orders placed yet.")}
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-mono-archival font-semibold">
                      {o.order_ref}
                      {o.is_mixed_cart === 1 && (
                        <span className="ml-2 bg-[#141414] px-1.5 py-0.5 text-[9px] text-white">
                          MIXED
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-[#111111]">{o.customer_name}</p>
                        <span
                          className={`px-1.5 py-0.5 font-mono-archival text-[9px] uppercase ${
                            o.customer_id
                              ? "bg-[#0A0A0A] text-white"
                              : "border border-[#E2E1DD] bg-[#F7F6F3] text-[#595959]"
                          }`}
                        >
                          {o.customer_id
                            ? tAdmin(locale, "สมาชิก", "MEMBER")
                            : tAdmin(locale, "GUEST", "GUEST")}
                        </span>
                      </div>
                      <p className="text-[#595959]">{o.customer_phone}</p>
                    </td>
                    <td className="p-3 font-mono-archival">{o.items.length}</td>
                    <td className="p-3 tabular-price font-medium">
                      {formatThb(o.grand_total_satang)}
                    </td>
                    <td className="p-3 font-mono-archival text-[11px] uppercase">
                      {o.payment_status}
                    </td>
                    <td className="p-3 font-mono-archival text-[11px] uppercase">
                      {o.fulfilment_status}
                    </td>
                    <td className="p-3 font-mono-archival text-[11px] text-[#595959]">
                      {formatBangkokDateTime(o.created_at)}
                    </td>
                    <td className="p-3 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="border border-[#111111] px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.08em] uppercase hover:bg-[#0A0A0A] hover:text-white"
                      >
                        {tAdmin(locale, "ตรวจสอบ →", "Review →")}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
