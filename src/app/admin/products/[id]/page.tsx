import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminProductForm } from "@/components/AdminProductForm";
import { AdminAddVariantForm } from "@/components/AdminAddVariantForm";
import { AdminVariantRowForm } from "@/components/AdminVariantRowForm";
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
  if (!admin.permissions.includes("products:write")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          403 Forbidden — Missing <code>products:write</code> permission.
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
              PRODUCT ID: {product.id}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              {product.title_en}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href={`/th/products/${product.slug}`}
              className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
            >
              Preview PDP (TH)
            </Link>
            <Link
              href="/admin/products"
              className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
            >
              &larr; Back
            </Link>
          </div>
        </div>

        <AdminProductForm product={product} />

        {/* Existing Variants Inventory & Pre-Order Controls */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold uppercase tracking-[0.04em]">
            Variants ({product.variants.length})
          </h2>

          {product.variants.map((v) => (
            <AdminVariantRowForm key={v.id} productId={product.id} variant={v} />
          ))}

          <AdminAddVariantForm productId={product.id} />
        </div>
      </div>
    </AdminShell>
  );
}
