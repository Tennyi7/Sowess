import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  formatAdminFulfilmentStatus,
  formatAdminPaymentStatus,
  getAdminLocale,
  tAdmin,
} from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import { listAdminOrdersPage } from "@/lib/db/orders";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; payment?: string; fulfilment?: string; q?: string }>;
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

  const sp = await searchParams;
  const pageNum = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const payment = (sp.payment ?? "").trim();
  const fulfilment = (sp.fulfilment ?? "").trim();
  const q = (sp.q ?? "").trim();

  const { orders, totalCount, page, totalPages } = await listAdminOrdersPage({
    page: pageNum,
    pageSize: 25,
    paymentStatus: payment || undefined,
    fulfilmentStatus: fulfilment || undefined,
    search: q || undefined,
  });

  function buildPageHref(overrides: {
    page?: number;
    payment?: string;
    fulfilment?: string;
    q?: string;
  }) {
    const params = new URLSearchParams();
    const nextPayment = overrides.payment !== undefined ? overrides.payment : payment;
    const nextFulfilment = overrides.fulfilment !== undefined ? overrides.fulfilment : fulfilment;
    const nextQ = overrides.q !== undefined ? overrides.q : q;
    const nextPage = overrides.page ?? 1;
    if (nextPayment) params.set("payment", nextPayment);
    if (nextFulfilment) params.set("fulfilment", nextFulfilment);
    if (nextQ) params.set("q", nextQ);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  }

  const quickTabs = [
    {
      label: tAdmin(locale, "ทั้งหมด", "All"),
      href: buildPageHref({ payment: "", fulfilment: "", page: 1 }),
      active: !payment && !fulfilment,
    },
    {
      label: tAdmin(locale, "รอตรวจสลิป", "Payment Review"),
      href: buildPageHref({ payment: "payment_review", fulfilment: "", page: 1 }),
      active: payment === "payment_review",
    },
    {
      label: tAdmin(locale, "รอโอนเงิน", "Awaiting Payment"),
      href: buildPageHref({ payment: "awaiting_payment", fulfilment: "", page: 1 }),
      active: payment === "awaiting_payment",
    },
    {
      label: tAdmin(locale, "ชำระเงินแล้ว", "Paid"),
      href: buildPageHref({ payment: "paid", fulfilment: "", page: 1 }),
      active: payment === "paid",
    },
    {
      label: tAdmin(locale, "ต้องตรวจเพิ่ม", "Needs Review"),
      href: buildPageHref({ payment: "needs_review", fulfilment: "", page: 1 }),
      active: payment === "needs_review",
    },
    {
      label: tAdmin(locale, "ปฏิเสธสลิป", "Rejected"),
      href: buildPageHref({ payment: "rejected", fulfilment: "", page: 1 }),
      active: payment === "rejected",
    },
    {
      label: tAdmin(locale, "ยกเลิกแล้ว", "Cancelled"),
      href: buildPageHref({ payment: "", fulfilment: "cancelled", page: 1 }),
      active: fulfilment === "cancelled",
    },
  ];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {tAdmin(locale, "รายการคำสั่งซื้อ", "Orders")} ({totalCount})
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

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 border border-[#E2E1DD] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickTabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className={`inline-flex h-8 items-center border px-3 font-mono-archival text-[10px] uppercase ${
                  tab.active
                    ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                    : "border-[#E2E1DD] bg-[#FAFAFA] text-[#111111] hover:border-[#111111]"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <form method="GET" action="/admin/orders" className="flex items-center gap-2">
            {payment && <input type="hidden" name="payment" value={payment} />}
            {fulfilment && <input type="hidden" name="fulfilment" value={fulfilment} />}
            <input
              type="search"
              name="q"
              defaultValue={q}
              aria-label={tAdmin(locale, "ค้นหาคำสั่งซื้อ", "Search orders")}
              placeholder={tAdmin(locale, "เลขออเดอร์ / ชื่อ / เบอร์โทร", "Order ref / name / phone")}
              className="h-8 w-52 border border-[#E2E1DD] px-2.5 text-xs focus:border-[#111111] focus:outline-none"
            />
            <button
              type="submit"
              className="h-8 bg-[#0A0A0A] px-3 font-mono-archival text-[10px] uppercase text-white hover:bg-[#222222]"
            >
              {tAdmin(locale, "ค้นหา", "Search")}
            </button>
          </form>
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
                    {tAdmin(
                      locale,
                      "ไม่พบคำสั่งซื้อตามเงื่อนไขที่เลือก",
                      "No orders match the selected filter."
                    )}
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-mono-archival font-semibold">
                      {o.order_ref}
                      {o.is_mixed_cart === 1 && (
                        <span className="ml-2 bg-[#141414] px-1.5 py-0.5 text-[9px] text-white">
                          {tAdmin(locale, "ผสม", "MIXED")}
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
                    <td className="p-3 text-[11px]">
                      <span
                        className={`inline-block px-2 py-0.5 font-medium ${
                          o.payment_status === "paid"
                            ? "bg-[#F1F6F3] text-[#244D36]"
                            : o.payment_status === "payment_review"
                              ? "bg-[#FEF6E7] text-[#8A5A00]"
                              : o.payment_status === "rejected"
                                ? "bg-[#F9F2F2] text-[#8F2D2D]"
                                : "bg-[#F7F6F3] text-[#595959]"
                        }`}
                      >
                        {formatAdminPaymentStatus(locale, o.payment_status)}
                      </span>
                    </td>
                    <td className="p-3 text-[11px]">
                      <span
                        className={`inline-block px-2 py-0.5 ${
                          o.fulfilment_status === "cancelled"
                            ? "bg-[#F9F2F2] text-[#8F2D2D]"
                            : o.fulfilment_status === "shipped" || o.fulfilment_status === "completed"
                              ? "bg-[#F1F6F3] text-[#244D36]"
                              : "bg-[#F7F6F3] text-[#111111]"
                        }`}
                      >
                        {formatAdminFulfilmentStatus(locale, o.fulfilment_status)}
                      </span>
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

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border border-[#E2E1DD] bg-white px-4 py-3 text-xs">
            <span className="font-mono-archival text-[11px] text-[#595959]">
              {tAdmin(
                locale,
                `หน้า ${page} จาก ${totalPages} (ทั้งหมด ${totalCount} รายการ)`,
                `Page ${page} of ${totalPages} (${totalCount} orders)`
              )}
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={buildPageHref({ page: page - 1 })}
                  className="inline-flex h-8 items-center border border-[#111111] px-3 font-mono-archival text-[10px] uppercase hover:bg-[#0A0A0A] hover:text-white"
                >
                  &larr; {tAdmin(locale, "ก่อนหน้า", "Prev")}
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={buildPageHref({ page: page + 1 })}
                  className="inline-flex h-8 items-center border border-[#111111] px-3 font-mono-archival text-[10px] uppercase hover:bg-[#0A0A0A] hover:text-white"
                >
                  {tAdmin(locale, "ถัดไป", "Next")} &rarr;
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
