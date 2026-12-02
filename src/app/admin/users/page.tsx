import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminCreateStaffForm,
  AdminUserRowControls,
} from "@/components/AdminUsersClient";
import {
  getCurrentAdmin,
  hasAnyAdminUser,
  listAdminUsers,
} from "@/lib/auth/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  if (!admin.permissions.includes("admins:manage")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          403 Forbidden — Only an Owner Admin with <code>admins:manage</code> permission can manage
          staff accounts and roles.
        </div>
      </AdminShell>
    );
  }

  const users = await listAdminUsers();

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E1DD] pb-4">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            Admin Users &amp; RBAC Roles
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            Server-side least-privilege role enforcement. Deactivating a staff account immediately
            revokes all active sessions.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] uppercase text-[#595959]">
              <tr>
                <th className="p-3">Admin</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Last Login (UTC)</th>
                <th className="p-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1DD]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-medium text-[#111111]">
                      {u.display_name} {u.id === admin.id ? "(You)" : ""}
                    </p>
                    <p className="font-mono-archival text-[11px] text-[#595959]">{u.email}</p>
                  </td>
                  <td className="p-3 font-mono-archival text-[11px] uppercase">{u.role_code}</td>
                  <td className="p-3 font-mono-archival text-[11px] uppercase">
                    {u.is_active === 1 ? "ACTIVE" : "INACTIVE"}
                  </td>
                  <td className="p-3 font-mono-archival text-[11px] text-[#595959]">
                    {u.last_login_at ?? "Never"}
                  </td>
                  <td className="p-3 text-right">
                    <AdminUserRowControls user={u} isSelf={u.id === admin.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <AdminCreateStaffForm />
      </div>
    </AdminShell>
  );
}
