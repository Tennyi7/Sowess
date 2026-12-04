import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { ConfirmArchiveButton } from "@/components/ConfirmArchiveButton";
import { ConfirmDeleteProductButton } from "@/components/ConfirmDeleteProductButton";
import {
  formatAdminAvailability,
  formatAdminProductStatus,
  getAdminLocale,
  tAdmin,
} from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { getProductOrderCounts, listAdminProducts } from "@/lib/db/catalogue";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const locale = await getAdminLocale();

  if (!admin.permissions.includes("products:write")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          {tAdmin(
            locale,
            "403 ไม่มีสิทธิ์เข้าถึง — ต้องมีสิทธิ์ products:write",
            "403 Forbidden — Missing products:write permission."
          )}
        </div>
      </AdminShell>
    );
  }

  const products = await listAdminProducts();
  const orderCounts = await getProductOrderCounts(products.map((p) => p.id));
  const canHardDelete = admin.permissions.includes("inventory:adjust");

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {tAdmin(locale, "สินค้าและตัวเลือก (Products & Variants)", "Products & Variants")}
            </h1>
            <p className="mt-1 text-xs text-[#595959]">
              {tAdmin(
                locale,
                "สินค้าที่ยังไม่เคยมีประวัติออเดอร์สามารถลบถาวรได้ ส่วนสินค้าที่มีออเดอร์แล้วจะล็อกให้เก็บถาวร (Archive) เท่านั้นเพื่อรักษาประวัติบัญชี",
                "Products with zero order history can be permanently deleted; products with orders can only be soft-archived to preserve order records."
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {admin.permissions.includes("data:export") && (
              <a
                href="/api/admin/export/products"
                className="inline-flex h-10 items-center border border-[#111111] bg-white px-4 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
              >
                {tAdmin(locale, "ส่งออก CSV", "Export CSV")}
              </a>
            )}
            <Link
              href="/admin/products/new"
              className="inline-flex h-10 items-center bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
            >
              {tAdmin(locale, "+ เพิ่มสินค้าใหม่", "+ New Product")}
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] tracking-[0.08em] uppercase text-[#595959]">
              <tr>
                <th className="p-3">{tAdmin(locale, "สินค้า (TH / EN)", "Product (TH / EN)")}</th>
                <th className="p-3">{tAdmin(locale, "สถานะ", "Status")}</th>
                <th className="p-3">{tAdmin(locale, "ความพร้อมจำหน่าย", "Availability")}</th>
                <th className="p-3">{tAdmin(locale, "ตัวเลือก", "Variants")}</th>
                <th className="p-3">{tAdmin(locale, "ราคาเริ่มต้น", "Price")}</th>
                <th className="p-3 text-right">{tAdmin(locale, "จัดการ", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1DD]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <p className="font-medium text-[#111111]">
                      {locale === "th" ? p.title_th : p.title_en}
                    </p>
                    <p className="text-[#595959]">
                      {locale === "th" ? p.title_en : p.title_th}
                    </p>
                    <p className="font-mono-archival text-[10px] text-[#8C8C8C]">
                      /{p.slug} {p.is_synthetic === 1 ? "• SYNTHETIC" : ""}
                    </p>
                  </td>
                  <td className="p-3 text-[11px]">
                    {formatAdminProductStatus(locale, p.status)}
                  </td>
                  <td className="p-3 text-[11px]">
                    {formatAdminAvailability(locale, p.availability)}
                  </td>
                  <td className="p-3 font-mono-archival">{p.variants.length}</td>
                  <td className="p-3 tabular-price">
                    {p.minPriceSatang > 0 ? formatThb(p.minPriceSatang) : "—"}
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="border border-[#111111] px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.08em] uppercase hover:bg-[#0A0A0A] hover:text-white"
                      >
                        {tAdmin(locale, "แก้ไข", "Edit")}
                      </Link>
                      {p.status !== "archived" && (
                        <ConfirmArchiveButton
                          productId={p.id}
                          productLabel={locale === "th" ? p.title_th : p.title_en}
                          locale={locale}
                        />
                      )}
                      {canHardDelete && (orderCounts[p.id] ?? 0) === 0 ? (
                        <ConfirmDeleteProductButton
                          productId={p.id}
                          productLabel={locale === "th" ? p.title_th : p.title_en}
                          locale={locale}
                        />
                      ) : (orderCounts[p.id] ?? 0) > 0 ? (
                        <span
                          title={tAdmin(
                            locale,
                            "สินค้านี้มีประวัติคำสั่งซื้อแล้ว จึงลบถาวรไม่ได้ (ใช้วิธีเก็บถาวรแทน)",
                            "This product has order history and cannot be permanently deleted (use Archive instead)."
                          )}
                          className="border border-[#E2E1DD] bg-[#F7F6F3] px-2.5 py-1.5 font-mono-archival text-[10px] text-[#737373]"
                        >
                          {tAdmin(
                            locale,
                            `มีออเดอร์ (${orderCounts[p.id]})`,
                            `Orders (${orderCounts[p.id]})`
                          )}
                        </span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
