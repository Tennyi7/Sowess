import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminCustomerResetButton } from "@/components/AdminCustomerResetButton";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { listCustomersForAdmin } from "@/lib/db/customers";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (!admin.permissions.includes("admins:manage")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          403 Forbidden — Only an Owner Admin with <code>admins:manage</code> permission can access
          customer account recovery tools.
        </div>
      </AdminShell>
    );
  }

  const customers = await listCustomersForAdmin();

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="border-b border-[#E2E1DD] pb-4">
          <p className="font-mono-archival text-[10px] tracking-[0.16em] uppercase text-[#595959]">
            OWNER ONLY — OPTION A PASSWORD RECOVERY (0 THB)
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            Customer Members ({customers.length})
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            Passwords are stored strictly as PBKDF2-SHA256 hashes and are never visible to staff.
            After verifying a customer via @sowess.bkk, you can generate a 15-minute single-use
            reset link below (recorded in audit logs).
          </p>
        </div>

        {customers.length === 0 ? (
          <div className="border border-[#E2E1DD] bg-white p-8 text-center text-xs text-[#595959]">
            No registered customer accounts yet. Guest checkout continues to work independently.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] uppercase tracking-[0.1em] text-[#595959]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Joined / Last Login</th>
                  <th className="px-4 py-3">Password Recovery (15m Single-Use)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E1DD]">
                {customers.map((c) => {
                  const isActive = c.is_active === 1 && c.deleted_at === null;
                  return (
                    <tr key={c.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#111111]">{c.full_name}</p>
                        <p className="font-mono-archival text-[11px] text-[#595959]">{c.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 font-mono-archival text-[10px] uppercase ${
                            isActive
                              ? "bg-[#F1F6F3] text-[#244D36]"
                              : "bg-[#ECEBE8] text-[#595959]"
                          }`}
                        >
                          {c.deleted_at ? "Deleted (PDPA)" : isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-archival">{c.order_count}</td>
                      <td className="px-4 py-3 font-mono-archival text-[10px] text-[#595959]">
                        <p>Joined: {c.created_at.slice(0, 10)}</p>
                        {c.last_login_at && <p>Last: {c.last_login_at.slice(0, 16)}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <AdminCustomerResetButton customerId={c.id} disabled={!isActive} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
