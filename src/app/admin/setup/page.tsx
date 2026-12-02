import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminAuthForm } from "@/components/AdminAuthForm";
import { hasAnyAdminUser } from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  const exists = await hasAnyAdminUser();
  if (exists) {
    redirect("/admin/login");
  }
  return (
    <AdminShell>
      <div className="py-10">
        <AdminAuthForm mode="setup" />
      </div>
    </AdminShell>
  );
}
