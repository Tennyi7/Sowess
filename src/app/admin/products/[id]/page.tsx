import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminProductForm } from "@/components/AdminProductForm";
import { AdminAddVariantForm } from "@/components/AdminAddVariantForm";
import { updateVariantQuickAction } from "@/app/admin/actions";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { getAdminProductById } from "@/lib/db/catalogue";
import { satangToThbString } from "@/lib/money";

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
            <form
              key={v.id}
              action={updateVariantQuickAction}
              className="grid grid-cols-1 gap-3 border border-[#E2E1DD] bg-white p-4 sm:grid-cols-6 items-end"
            >
              <input type="hidden" name="variant_id" value={v.id} />
              <input type="hidden" name="product_id" value={product.id} />

              <div className="sm:col-span-2">
                <p className="font-mono-archival text-xs font-semibold">{v.sku}</p>
                <p className="text-xs text-[#595959]">
                  {v.color_en} ({v.color_th}) / {v.size}
                </p>
                <p className="font-mono-archival text-[10px] text-[#8C8C8C]">
                  Reserved: {v.reserved_qty} | Pre-Ordered: {v.preorder_ordered_qty}
                </p>
              </div>

              <div>
                <label className="block font-mono-archival text-[10px] uppercase text-[#595959]">
                  Price (THB)
                </label>
                <input
                  name="price_thb"
                  defaultValue={satangToThbString(v.price_satang)}
                  className="mt-1 h-9 w-full border border-[#E2E1DD] px-2 text-xs tabular-price"
                />
              </div>

              <div>
                <label className="block font-mono-archival text-[10px] uppercase text-[#595959]">
                  Ready Stock
                </label>
                <input
                  name="ready_stock_qty"
                  type="number"
                  min={v.reserved_qty}
                  defaultValue={v.ready_stock_qty}
                  className="mt-1 h-9 w-full border border-[#E2E1DD] px-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    name="preorder_enabled"
                    defaultChecked={v.preorder_enabled === 1}
                  />
                  Pre-Order
                </label>
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    name="is_active"
                    defaultChecked={v.is_active === 1}
                  />
                  Active
                </label>
                <input type="hidden" name="preorder_cap_qty" value={v.preorder_cap_qty ?? ""} />
                <input type="hidden" name="preorder_eta_th" value={v.preorder_eta_th} />
                <input type="hidden" name="preorder_eta_en" value={v.preorder_eta_en} />
              </div>

              <div>
                <button
                  type="submit"
                  className="h-9 w-full bg-[#0A0A0A] font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
                >
                  Save
                </button>
              </div>
            </form>
          ))}

          <AdminAddVariantForm productId={product.id} />
        </div>
      </div>
    </AdminShell>
  );
}
