import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminAuthForm } from "@/components/AdminAuthForm";
import { getAdminLocale } from "@/lib/admin-i18n";
import { hasAnyAdminUser } from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  const exists = await hasAnyAdminUser();
  if (exists) {
    redirect("/admin/login");
  }
  const locale = await getAdminLocale();
  const requireBootstrapSecret = Boolean(process.env.ADMIN_BOOTSTRAP_SECRET?.trim());
  return (
    <AdminShell>
      <div className="py-10">
        <AdminAuthForm
          mode="setup"
          locale={locale}
          requireBootstrapSecret={requireBootstrapSecret}
        />
      </div>
    </AdminShell>
  );
}
