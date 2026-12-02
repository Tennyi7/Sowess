import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { ConfirmArchiveButton } from "@/components/ConfirmArchiveButton";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { listAdminProducts } from "@/lib/db/catalogue";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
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

  const products = await listAdminProducts();

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              Products &amp; Variants
            </h1>
            <p className="mt-1 text-xs text-[#595959]">
              Products are soft-archived rather than hard-deleted to preserve future order history.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {admin.permissions.includes("data:export") && (
              <a
                href="/api/admin/export/products"
                className="inline-flex h-10 items-center border border-[#111111] bg-white px-4 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
              >
                Export CSV
              </a>
            )}
            <Link
              href="/admin/products/new"
              className="inline-flex h-10 items-center bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
            >
              + New Product
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
              <tr>
                <th className="p-3">Product (TH / EN)</th>
                <th className="p-3">Status</th>
                <th className="p-3">Availability</th>
                <th className="p-3">Variants</th>
                <th className="p-3">Price</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1DD]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <p className="font-medium text-[#111111]">{p.title_en}</p>
                    <p className="text-[#595959]">{p.title_th}</p>
                    <p className="font-mono-archival text-[10px] text-[#8C8C8C]">
                      /{p.slug} {p.is_synthetic === 1 ? "• SYNTHETIC" : ""}
                    </p>
                  </td>
                  <td className="p-3 font-mono-archival text-[11px] uppercase">{p.status}</td>
                  <td className="p-3 font-mono-archival text-[11px] uppercase">
                    {p.availability.replace("_", " ")}
                  </td>
                  <td className="p-3 font-mono-archival">{p.variants.length}</td>
                  <td className="p-3 tabular-price">
                    {p.minPriceSatang > 0 ? formatThb(p.minPriceSatang) : "—"}
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="border border-[#111111] px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.1em] uppercase hover:bg-[#0A0A0A] hover:text-white"
                      >
                        Edit
                      </Link>
                      {p.status !== "archived" && (
                        <ConfirmArchiveButton productId={p.id} productLabel={p.title_en} />
                      )}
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
