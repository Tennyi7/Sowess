import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminProductForm } from "@/components/AdminProductForm";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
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

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            {tAdmin(locale, "เพิ่มสินค้าใหม่", "New Product")}
          </h1>
          <Link
            href="/admin/products"
            className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
          >
            &larr; {tAdmin(locale, "กลับไปหน้ารายการสินค้า", "Back to Products")}
          </Link>
        </div>
        <AdminProductForm locale={locale} />
      </div>
    </AdminShell>
  );
}
