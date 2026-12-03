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
            <Link
              href={`/${locale}/products/${product.slug}`}
              className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
            >
              {tAdmin(locale, "ดูหน้าสินค้าจริง", "Preview PDP")}
            </Link>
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
          <h2 className="font-display text-lg font-semibold uppercase tracking-[0.04em]">
            {tAdmin(locale, "ตัวเลือกสินค้า (สี / ไซส์ / สต็อก)", "Variants")} ({product.variants.length})
          </h2>

          {product.variants.map((v) => (
            <AdminVariantRowForm key={v.id} productId={product.id} variant={v} locale={locale} />
          ))}

          <AdminAddVariantForm productId={product.id} locale={locale} />
        </div>
      </div>
    </AdminShell>
  );
}
