import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminAuthForm } from "@/components/AdminAuthForm";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) {
    redirect("/admin/setup");
  }
  const current = await getCurrentAdmin();
  if (current) {
    redirect("/admin");
  }
  return (
    <AdminShell>
      <div className="py-10">
        <AdminAuthForm mode="login" />
      </div>
    </AdminShell>
  );
}
