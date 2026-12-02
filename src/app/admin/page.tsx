import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import {
  computeVariantAvailableReady,
  listAdminProducts,
  listRecentAuditLogs,
} from "@/lib/db/catalogue";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const products = await listAdminProducts();
  const auditLogs = await listRecentAuditLogs(10);

  const activeCount = products.filter((p) => p.status === "active").length;
  const lowStockVariants = products.flatMap((p) =>
    p.variants.filter((v) => v.is_active === 1 && v.preorder_enabled === 0 && computeVariantAvailableReady(v) <= 3)
  ).length;
  const preorderVariants = products.flatMap((p) =>
    p.variants.filter((v) => v.is_active === 1 && v.preorder_enabled === 1)
  ).length;

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E1DD] pb-4">
          <div>
            <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
              PHASE 2 — ADMIN CATALOGUE BASICS
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
              Operational Overview
            </h1>
            <p className="mt-1 text-xs text-[#595959]">
              Figures below are operational estimates only, not accounting records. Orders &amp;
              Payments modules unlock in Phases 3–4.
            </p>
          </div>
          <Link
            href="/admin/products/new"
            className="inline-flex h-10 items-center bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
          >
            + New Product
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="border border-[#E2E1DD] bg-white p-5">
            <p className="font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959]">
              Total Products
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{products.length}</p>
          </div>
          <div className="border border-[#E2E1DD] bg-white p-5">
            <p className="font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959]">
              Active Storefront
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{activeCount}</p>
          </div>
          <div className="border border-[#E2E1DD] bg-white p-5">
            <p className="font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959]">
              Low-Stock Ready Variants
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{lowStockVariants}</p>
          </div>
          <div className="border border-[#E2E1DD] bg-white p-5">
            <p className="font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959]">
              Active Pre-Order Variants
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{preorderVariants}</p>
          </div>
        </div>

        {/* Quick Link + Recent Audit Logs */}
        <div className="border border-[#E2E1DD] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E2E1DD] pb-3">
            <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
              Recent Audit Logs
            </h2>
            <Link
              href="/admin/products"
              className="font-mono-archival text-[11px] tracking-[0.1em] uppercase underline underline-offset-4"
            >
              Manage Products &rarr;
            </Link>
          </div>

          {auditLogs.length === 0 ? (
            <p className="mt-4 text-xs text-[#595959]">No audit events recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E1DD] font-mono-archival text-[10px] uppercase text-[#595959]">
                  <tr>
                    <th className="py-2 pr-4">Time (UTC)</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Entity</th>
                    <th className="py-2">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F1ED]">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-mono-archival text-[11px] text-[#595959]">
                        {log.created_at}
                      </td>
                      <td className="py-2.5 pr-4 font-mono-archival font-medium">{log.action}</td>
                      <td className="py-2.5 pr-4 text-[#595959]">
                        {log.entity_type} ({log.entity_id})
                      </td>
                      <td className="py-2.5 font-mono-archival text-[11px]">{log.actor_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
