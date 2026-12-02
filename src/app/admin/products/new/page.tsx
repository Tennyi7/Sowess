import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminProductForm } from "@/components/AdminProductForm";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            New Product
          </h1>
          <Link
            href="/admin/products"
            className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
          >
            &larr; Back to Products
          </Link>
        </div>
        <AdminProductForm />
      </div>
    </AdminShell>
  );
}
