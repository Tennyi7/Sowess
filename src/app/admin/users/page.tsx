import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import {
  AdminChangeOwnPasswordForm,
  AdminCreateStaffForm,
  AdminUserRowControls,
} from "@/components/AdminUsersClient";
import { formatAdminRoleLabel, getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import {
  getCurrentAdmin,
  hasAnyAdminUser,
  listAdminUsers,
} from "@/lib/auth/admin-auth";
import { formatBangkokDateTime } from "@/lib/bangkok-time";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const locale = await getAdminLocale();

  if (!admin.permissions.includes("admins:manage")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          {tAdmin(
            locale,
            "403 ไม่มีสิทธิ์เข้าถึง — เฉพาะเจ้าของร้าน (Owner) ที่มีสิทธิ์ admins:manage เท่านั้นที่จัดการผู้ดูแลระบบได้",
            "403 Forbidden — Only an Owner Admin with admins:manage permission can manage staff accounts and roles."
          )}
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
            {tAdmin(locale, "จัดการผู้ดูแลระบบ & บทบาท (RBAC)", "Admin Users & RBAC Roles")}
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            {tAdmin(
              locale,
              "บังคับสิทธิ์ขั้นต่ำฝั่งเซิร์ฟเวอร์ การปิดบัญชีหรือตั้งรหัสผ่านใหม่ให้พนักงานจะเพิกถอน Session ทั้งหมดทันที",
              "Server-side least-privilege role enforcement. Deactivating or resetting a staff account immediately revokes all active sessions."
            )}
          </p>
        </div>

        <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] uppercase text-[#595959]">
              <tr>
                <th className="p-3">{tAdmin(locale, "ผู้ดูแลระบบ", "Admin")}</th>
                <th className="p-3">{tAdmin(locale, "บทบาท", "Role")}</th>
                <th className="p-3">{tAdmin(locale, "สถานะ", "Status")}</th>
                <th className="p-3">{tAdmin(locale, "ล็อกอินล่าสุด (เวลาไทย)", "Last Login (UTC+7)")}</th>
                <th className="p-3 text-right">{tAdmin(locale, "จัดการ", "Controls")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E1DD]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-medium text-[#111111]">
                      {u.display_name}{" "}
                      {u.id === admin.id ? tAdmin(locale, "(คุณ)", "(You)") : ""}
                    </p>
                    <p className="font-mono-archival text-[11px] text-[#595959]">{u.email}</p>
                  </td>
                  <td className="p-3 text-[11px]">{formatAdminRoleLabel(locale, u.role_code)}</td>
                  <td className="p-3 font-mono-archival text-[11px] uppercase">
                    {u.is_active === 1
                      ? tAdmin(locale, "เปิดใช้งาน", "ACTIVE")
                      : tAdmin(locale, "ปิดใช้งาน", "INACTIVE")}
                  </td>
                  <td className="p-3 font-mono-archival text-[11px] text-[#595959]">
                    {u.last_login_at
                      ? formatBangkokDateTime(u.last_login_at)
                      : tAdmin(locale, "ยังไม่เคยเข้าสู่ระบบ", "Never")}
                  </td>
                  <td className="p-3 text-right">
                    <AdminUserRowControls user={u} isSelf={u.id === admin.id} locale={locale} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <AdminCreateStaffForm locale={locale} />
        <AdminChangeOwnPasswordForm locale={locale} />
      </div>
    </AdminShell>
  );
}
