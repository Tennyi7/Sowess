import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminAuthForm } from "@/components/AdminAuthForm";
import { getAdminLocale } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) {
    redirect("/admin/setup");
  }
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }
  const locale = await getAdminLocale();
  return (
    <AdminShell>
      <div className="py-10">
        <AdminAuthForm mode="login" locale={locale} />
      </div>
    </AdminShell>
  );
}
