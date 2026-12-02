import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { listAdminOrders } from "@/lib/db/orders";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const orders = await listAdminOrders();

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="border-b border-[#E2E1DD] pb-4">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            Orders ({orders.length})
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            Phase 3 staging/test order view. Private payment slip review, Mark Paid verification,
            and tracking number entry unlock in Phase 4.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959]">
              <tr>
                <th className="p-3">Order Ref</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Items</th>
                <th className="p-3">Grand Total</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Fulfilment</th>
                <th className="p-3">Created (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1DD]">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#595959]">
                    No test orders placed yet.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-mono-archival font-semibold">
                      {o.order_ref}
                      {o.is_mixed_cart === 1 && (
                        <span className="ml-2 bg-[#141414] px-1.5 py-0.5 text-[9px] text-white">
                          MIXED
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <p className="font-medium text-[#111111]">{o.customer_name}</p>
                      <p className="text-[#595959]">{o.customer_phone}</p>
                    </td>
                    <td className="p-3 font-mono-archival">{o.items.length}</td>
                    <td className="p-3 tabular-price font-medium">
                      {formatThb(o.grand_total_satang)}
                    </td>
                    <td className="p-3 font-mono-archival text-[11px] uppercase">
                      {o.payment_status}
                    </td>
                    <td className="p-3 font-mono-archival text-[11px] uppercase">
                      {o.fulfilment_status}
                    </td>
                    <td className="p-3 font-mono-archival text-[11px] text-[#595959]">
                      {o.created_at}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
