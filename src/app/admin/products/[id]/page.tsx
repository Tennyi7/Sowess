import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminProductForm } from "@/components/AdminProductForm";
import { AdminAddVariantForm } from "@/components/AdminAddVariantForm";
import { AdminVariantRowForm } from "@/components/AdminVariantRowForm";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { getAdminProductById } from "@/lib/db/catalogue";

export const dynamic = "force-dynamic";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

  const { id } = await params;
  const product = await getAdminProductById(id);
  if (!product) notFound();
  const canAdjustInventory = admin.permissions.includes("inventory:adjust");
  const isPubliclyPreviewable = product.status === "active" || product.status === "sold_out";

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959]">
              {tAdmin(locale, "รหัสสินค้า", "PRODUCT ID")}: {product.id}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {locale === "th" ? product.title_th : product.title_en}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {isPubliclyPreviewable && (
              <Link
                href={`/${locale}/products/${product.slug}`}
                className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
              >
                {tAdmin(locale, "ดูหน้าสินค้าจริง", "Preview PDP")}
              </Link>
            )}
            <Link
              href="/admin/products"
              className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
            >
              &larr; {tAdmin(locale, "ย้อนกลับ", "Back")}
            </Link>
          </div>
        </div>

        <AdminProductForm product={product} locale={locale} />

        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold uppercase tracking-[0.04em]">
              {tAdmin(locale, "ตัวเลือกสินค้า (สี / ไซส์ / สต็อก)", "Variants")} ({product.variants.length})
            </h2>
            {!canAdjustInventory && (
              <span className="text-xs text-[#595959]">
                {tAdmin(
                  locale,
                  "บัญชีทีมสินค้าสามารถสร้างตัวเลือกแบบสต็อก 0 ได้เท่านั้น (การปรับสต็อก/ราคาต้องใช้สิทธิ์ ผู้จัดการร้าน หรือ เจ้าของร้าน)",
                  "Catalogue Editor role can create 0-stock variants only (stock/price adjustments require Store Manager or Owner)."
                )}
              </span>
            )}
          </div>

          {canAdjustInventory ? (
            product.variants.map((v) => (
              <AdminVariantRowForm key={v.id} productId={product.id} variant={v} locale={locale} />
            ))
          ) : (
            <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] uppercase text-[#595959]">
                  <tr>
                    <th className="p-3">SKU</th>
                    <th className="p-3">{tAdmin(locale, "สี / ไซส์", "Color / Size")}</th>
                    <th className="p-3">{tAdmin(locale, "สต็อกพร้อมส่ง", "Ready Stock")}</th>
                    <th className="p-3">{tAdmin(locale, "พรีออเดอร์", "Pre-Order")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F1ED]">
                  {product.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="p-3 font-mono-archival font-medium">{v.sku}</td>
                      <td className="p-3">
                        {locale === "th" ? v.color_th : v.color_en} / {v.size}
                      </td>
                      <td className="p-3 font-mono-archival">{v.ready_stock_qty}</td>
                      <td className="p-3 font-mono-archival">
                        {v.preorder_enabled === 1
                          ? tAdmin(locale, "เปิดอยู่", "Enabled")
                          : tAdmin(locale, "ปิด", "Off")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <AdminAddVariantForm
            productId={product.id}
            locale={locale}
            canAdjustInventory={canAdjustInventory}
          />
        </div>
      </div>
    </AdminShell>
  );
}
