import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminCustomerResetButton } from "@/components/AdminCustomerResetButton";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import { listCustomersForAdmin } from "@/lib/db/customers";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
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
            "403 ไม่มีสิทธิ์เข้าถึง — เฉพาะเจ้าของร้าน (Owner) ที่มีสิทธิ์ admins:manage เท่านั้นที่ออกลิงก์รีเซ็ตรหัสผ่านลูกค้าได้",
            "403 Forbidden — Only an Owner Admin with admins:manage permission can access customer account recovery tools."
          )}
        </div>
      </AdminShell>
    );
  }

  const customers = await listCustomersForAdmin();

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="border-b border-[#E2E1DD] pb-4">
          <p className="font-mono-archival text-[10px] tracking-[0.14em] uppercase text-[#595959]">
            {tAdmin(
              locale,
              "เฉพาะเจ้าของร้าน — กู้คืนรหัสผ่านแบบ Option A (งบ 0 บาท)",
              "OWNER ONLY — OPTION A PASSWORD RECOVERY (0 THB)"
            )}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            {tAdmin(locale, "รายชื่อสมาชิก", "Customer Members")} ({customers.length})
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            {tAdmin(
              locale,
              "รหัสผ่านลูกค้าถูกแฮชแบบ PBKDF2-SHA256 ทางเดียว (แอดมินไม่สามารถดูรหัสผ่านได้) หลังยืนยันตัวตนลูกค้าทาง @sowess.bkk สามารถออกลิงก์รีเซ็ตแบบใช้ครั้งเดียวอายุ 15 นาทีได้ที่นี่ (บันทึกใน Audit Log ทุกครั้ง)",
              "Passwords are stored strictly as PBKDF2-SHA256 hashes and are never visible to staff. After verifying a customer via @sowess.bkk, you can generate a 15-minute single-use reset link below (recorded in audit logs)."
            )}
          </p>
        </div>

        {customers.length === 0 ? (
          <div className="border border-[#E2E1DD] bg-white p-8 text-center text-xs text-[#595959]">
            {tAdmin(
              locale,
              "ยังไม่มีลูกค้าสมัครสมาชิก (ระบบ Guest Checkout ยังใช้งานได้ตามปกติ)",
              "No registered customer accounts yet. Guest checkout continues to work independently."
            )}
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#E2E1DD] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E1DD] bg-[#F7F6F3] font-mono-archival text-[10px] uppercase tracking-[0.08em] text-[#595959]">
                <tr>
                  <th className="px-4 py-3">{tAdmin(locale, "ลูกค้า", "Customer")}</th>
                  <th className="px-4 py-3">{tAdmin(locale, "สถานะ", "Status")}</th>
                  <th className="px-4 py-3">{tAdmin(locale, "ออเดอร์", "Orders")}</th>
                  <th className="px-4 py-3">{tAdmin(locale, "สมัคร / ล็อกอินล่าสุด", "Joined / Last Login")}</th>
                  <th className="px-4 py-3">
                    {tAdmin(locale, "กู้คืนรหัสผ่าน (ลิงก์ 15 นาทีใช้ครั้งเดียว)", "Password Recovery (15m Single-Use)")}
                  </th>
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
                          {c.deleted_at
                            ? tAdmin(locale, "ลบบัญชีแล้ว (PDPA)", "Deleted (PDPA)")
                            : isActive
                              ? tAdmin(locale, "ใช้งานปกติ", "Active")
                              : tAdmin(locale, "ปิดใช้งาน", "Inactive")}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-archival">{c.order_count}</td>
                      <td className="px-4 py-3 font-mono-archival text-[10px] text-[#595959]">
                        <p>
                          {tAdmin(locale, "สมัคร: ", "Joined: ")}
                          {formatBangkokDateTime(c.created_at)}
                        </p>
                        {c.last_login_at && (
                          <p>
                            {tAdmin(locale, "ล่าสุด: ", "Last: ")}
                            {formatBangkokDateTime(c.last_login_at)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <AdminCustomerResetButton
                          customerId={c.id}
                          disabled={!isActive}
                          locale={locale}
                        />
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
