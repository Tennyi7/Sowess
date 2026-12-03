import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminAuditLogTable } from "@/components/AdminAuditLogTable";
import { AdminOverviewFilter } from "@/components/AdminOverviewFilter";
import { AdminShell } from "@/components/AdminShell";
import { AdminChangeOwnPasswordForm } from "@/components/AdminUsersClient";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import {
  getBangkokRangeUtcBounds,
  getBangkokTodayParts,
  type OverviewRangeMode,
} from "@/lib/bangkok-time";
import {
  computeVariantAvailableReady,
  listAdminProducts,
  listEnrichedAuditLogs,
} from "@/lib/db/catalogue";
import { listAdminOrders } from "@/lib/db/orders";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

function parseRangeMode(raw?: string): OverviewRangeMode {
  if (raw === "year" || raw === "month" || raw === "day") return raw;
  return "all";
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; year?: string; month?: string; day?: string }>;
}) {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const query = await searchParams;
  const today = getBangkokTodayParts();
  const rangeMode = parseRangeMode(query.range);
  const selectedYear = query.year && /^\d{4}$/.test(query.year) ? query.year : today.year;
  const selectedMonth = query.month && /^\d{4}-\d{2}$/.test(query.month) ? query.month : today.month;
  const selectedDay = query.day && /^\d{4}-\d{2}-\d{2}$/.test(query.day) ? query.day : today.day;

  const bounds = getBangkokRangeUtcBounds({
    range: rangeMode,
    year: selectedYear,
    month: selectedMonth,
    day: selectedDay,
  });

  const locale = await getAdminLocale();
  const canReadOrders = admin.permissions.includes("orders:read");
  const canWriteProducts = admin.permissions.includes("products:write");
  const canViewAuditLogs = admin.permissions.includes("admins:manage");

  const [products, allOrders, auditLogs] = await Promise.all([
    canWriteProducts ? listAdminProducts() : Promise.resolve([]),
    canReadOrders ? listAdminOrders(undefined, null) : Promise.resolve([]),
    canViewAuditLogs
      ? listEnrichedAuditLogs({
          limit: 50,
          startUtcIso: bounds.startUtcIso,
          endUtcIso: bounds.endUtcIso,
        })
      : Promise.resolve([]),
  ]);

  const filteredOrders = allOrders.filter((o) => {
    if (bounds.startUtcIso && o.created_at < bounds.startUtcIso) return false;
    if (bounds.endUtcIso && o.created_at >= bounds.endUtcIso) return false;
    return true;
  });

  const pendingPaymentReviews = filteredOrders.filter(
    (o) => o.payment_status === "payment_review"
  ).length;
  const grossOrderSatang = filteredOrders
    .filter((o) => o.fulfilment_status !== "cancelled")
    .reduce((sum, o) => sum + o.grand_total_satang, 0);
  const lowStockVariants = products.flatMap((p) =>
    p.variants.filter(
      (v) => v.is_active === 1 && v.preorder_enabled === 0 && computeVariantAvailableReady(v) <= 3
    )
  ).length;
  const preorderVariants = products.flatMap((p) =>
    p.variants.filter((v) => v.is_active === 1 && v.preorder_enabled === 1)
  ).length;

  const activePeriodLabel = locale === "th" ? bounds.labelTh : bounds.labelEn;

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
                {tAdmin(locale, "คำสั่งซื้อทั้งหมด", "All Orders")} ({allOrders.length})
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

        {/* Thailand-time (UTC+7) Date Range Filter */}
        <AdminOverviewFilter
          key={`${rangeMode}-${selectedYear}-${selectedMonth}-${selectedDay}`}
          locale={locale}
          currentRange={rangeMode}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          selectedDay={selectedDay}
          todayYear={today.year}
          todayMonth={today.month}
          todayDay={today.day}
          activeLabel={activePeriodLabel}
        />

        {/* Summary Cards (Scoped by Role Permissions) */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {canReadOrders && (
            <>
              <Link
                href="/admin/orders"
                className="border border-[#E2E1DD] bg-white p-5 hover:border-[#111111]"
              >
                <p className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                  {tAdmin(locale, "คำสั่งซื้อ (ช่วงที่เลือก)", "Orders (Period)")}
                </p>
                <p className="mt-2 font-display text-3xl font-semibold">{filteredOrders.length}</p>
              </Link>
              <Link
                href="/admin/orders"
                className="border border-[#E2E1DD] bg-white p-5 hover:border-[#111111]"
              >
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
                  {tAdmin(locale, "พร้อมส่งใกล้หมด (สต็อกปัจจุบัน)", "Low-Stock Ready (Live)")}
                </p>
                <p className="mt-2 font-display text-3xl font-semibold">{lowStockVariants}</p>
              </div>
              <div className="border border-[#E2E1DD] bg-white p-5">
                <p className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
                  {tAdmin(locale, "พรีออเดอร์ที่เปิดอยู่ (ปัจจุบัน)", "Active Pre-Order (Live)")}
                </p>
                <p className="mt-2 font-display text-3xl font-semibold">{preorderVariants}</p>
              </div>
            </>
          )}
        </div>

        {/* Recent Audit Logs (Owner-only per Privacy Data Map) */}
        {canViewAuditLogs && (
          <div className="border border-[#E2E1DD] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E1DD] pb-3">
              <div>
                <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
                  {tAdmin(locale, "บันทึกกิจกรรมล่าสุด (Audit Logs)", "Recent Audit Logs")} (
                  {auditLogs.length})
                </h2>
                <p className="mt-0.5 text-[11px] text-[#595959]">
                  {tAdmin(
                    locale,
                    `แสดงสูงสุด 50 รายการล่าสุดในช่วง: ${bounds.labelTh} — กด "ดูรายละเอียด" เพื่อตรวจสอบข้อมูลก่อน/หลังแก้ไข`,
                    `Showing up to 50 latest events for: ${bounds.labelEn} — click "Details" to inspect before/after snapshots.`
                  )}
                </p>
              </div>
              <Link
                href="/admin/products"
                className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
              >
                {tAdmin(locale, "จัดการสินค้า →", "Manage Products →")}
              </Link>
            </div>

            <AdminAuditLogTable logs={auditLogs} locale={locale} />
          </div>
        )}

        {/* Self-service password change for all authenticated admin roles */}
        <AdminChangeOwnPasswordForm locale={locale} />
      </div>
    </AdminShell>
  );
}
