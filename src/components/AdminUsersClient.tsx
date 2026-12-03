"use client";

import React, { useActionState, useState } from "react";
import {
  changeAdminRoleAction,
  changeOwnAdminPasswordAction,
  createStaffAdminAction,
  resetStaffAdminPasswordAction,
  toggleAdminActiveAction,
  updateAdminDisplayNameAction,
  type ActionState,
} from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";
import type { AdminUserSummary } from "@/lib/auth/admin-auth";

const initialState: ActionState = {};

export function AdminChangeOwnPasswordForm({ locale = "th" }: { locale?: AdminLocale }) {
  const [state, formAction, pending] = useActionState(changeOwnAdminPasswordAction, initialState);
  const isTh = locale === "th";

  return (
    <form action={formAction} className="space-y-4 border border-[#E2E1DD] bg-white p-6 max-w-2xl">
      <div>
        <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
          {isTh ? "เปลี่ยนรหัสผ่านบัญชีของฉัน" : "Change My Admin Password"}
        </h2>
        <p className="mt-1 text-xs text-[#595959]">
          {isTh
            ? "เมื่อเปลี่ยนรหัสผ่านสำเร็จ ระบบจะออกจากระบบในอุปกรณ์อื่นทั้งหมดและบันทึกใน Audit Log (รหัสผ่านต้องยาวอย่างน้อย 12 ตัวอักษร มีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลข)"
            : "Updating your password automatically signs out all other active devices and records an audit event (12+ chars, upper, lower, number)."}
        </p>
      </div>

      {state.error && (
        <div role="alert" className="border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
          {state.error}
        </div>
      )}
      {state.success && (
        <div role="status" className="border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
          {state.success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          type="password"
          name="current_password"
          required
          autoComplete="current-password"
          placeholder={isTh ? "รหัสผ่านปัจจุบัน" : "Current Password"}
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          type="password"
          name="new_password"
          required
          minLength={12}
          autoComplete="new-password"
          placeholder={isTh ? "รหัสผ่านใหม่ (12+ ตัว)" : "New Password (12+ chars)"}
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          type="password"
          name="confirm_password"
          required
          minLength={12}
          autoComplete="new-password"
          placeholder={isTh ? "ยืนยันรหัสผ่านใหม่" : "Confirm New Password"}
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:opacity-50"
      >
        {pending
          ? isTh
            ? "กำลังบันทึก..."
            : "SAVING..."
          : isTh
            ? "อัปเดตรหัสผ่านของฉัน"
            : "UPDATE MY PASSWORD"}
      </button>
    </form>
  );
}

export function AdminCreateStaffForm({ locale = "th" }: { locale?: AdminLocale }) {
  const [state, formAction, pending] = useActionState(createStaffAdminAction, initialState);
  const isTh = locale === "th";

  return (
    <form action={formAction} className="space-y-4 border border-[#E2E1DD] bg-white p-6 max-w-2xl">
      <div>
        <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
          {isTh
            ? "เพิ่มบัญชีผู้ดูแล / พนักงาน (RBAC)"
            : "Add Staff Admin Account (RBAC Least-Privilege)"}
        </h2>
        <p className="mt-1 text-xs text-[#595959]">
          {isTh
            ? "กำหนดสิทธิ์ให้ตรงตามหน้าที่จริงเท่านั้น การสร้างบัญชีและเปลี่ยนบทบาททั้งหมดจะถูกบันทึกใน Audit Logs"
            : "Grant staff only the minimum role needed. All account creations and role changes are recorded in audit logs."}
        </p>
      </div>

      {state.error && (
        <div role="alert" className="border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
          {state.error}
        </div>
      )}
      {state.success && (
        <div role="status" className="border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
          {state.success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="email"
          name="email"
          required
          placeholder={isTh ? "อีเมลผู้ดูแลใหม่" : "Staff Email"}
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          type="text"
          name="display_name"
          required
          placeholder={isTh ? "ชื่อแสดงผล" : "Display Name"}
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <select
          name="role_code"
          defaultValue="order_fulfilment"
          className="h-10 border border-[#E2E1DD] bg-white px-3 text-xs"
        >
          <option value="order_fulfilment">
            {isTh
              ? "ทีมจัดส่ง (ดูออเดอร์ + ใส่เลขพัสดุเท่านั้น)"
              : "Order Fulfilment (Orders + Tracking only)"}
          </option>
          <option value="catalogue_editor">
            {isTh
              ? "ทีมสินค้า (เพิ่ม/แก้ข้อมูลสินค้าเท่านั้น)"
              : "Catalogue Editor (Products only)"}
          </option>
          <option value="store_manager">
            {isTh
              ? "ผู้จัดการร้าน (สินค้า + สต็อก + ออเดอร์ + ตรวจสลิป)"
              : "Store Manager (Products + Inventory + Orders + Verify)"}
          </option>
          <option value="owner">
            {isTh ? "เจ้าของร้าน (สิทธิ์เต็ม 100%)" : "Owner (Full Access)"}
          </option>
        </select>
        <input
          type="password"
          name="password"
          required
          minLength={12}
          placeholder={
            isTh ? "รหัสผ่านเริ่มต้น (12+ ตัวอักษร)" : "Initial Strong Password (12+ chars)"
          }
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
      >
        {pending
          ? isTh
            ? "กำลังสร้าง..."
            : "CREATING..."
          : isTh
            ? "สร้างบัญชีแอดมิน"
            : "CREATE STAFF ADMIN"}
      </button>
    </form>
  );
}

export function AdminUserRowControls({
  user,
  isSelf,
  locale = "th",
}: {
  user: AdminUserSummary;
  isSelf: boolean;
  locale?: AdminLocale;
}) {
  const [nameState, nameAction, namePending] = useActionState(
    updateAdminDisplayNameAction,
    initialState
  );
  const [roleState, roleAction, rolePending] = useActionState(changeAdminRoleAction, initialState);
  const [toggleState, toggleAction, togglePending] = useActionState(
    toggleAdminActiveAction,
    initialState
  );
  const [resetState, resetAction, resetPending] = useActionState(
    resetStaffAdminPasswordAction,
    initialState
  );
  const [showRename, setShowRename] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const isTh = locale === "th";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setShowRename((v) => !v)}
          className="h-8 border border-[#111111] bg-white px-2.5 font-mono-archival text-[10px] uppercase text-[#111111] hover:bg-[#0A0A0A] hover:text-white"
        >
          {isTh ? "แก้ชื่อ" : "Edit Name"}
        </button>

        {!isSelf && (
          <form action={roleAction} className="inline-flex items-center gap-1.5">
            <input type="hidden" name="target_admin_id" value={user.id} />
            <select
              name="role_code"
              defaultValue={user.role_code}
              className="h-8 border border-[#E2E1DD] bg-white px-2 font-mono-archival text-[10px]"
            >
              <option value="owner">{isTh ? "เจ้าของร้าน (owner)" : "owner"}</option>
              <option value="store_manager">{isTh ? "ผู้จัดการ (store_manager)" : "store_manager"}</option>
              <option value="order_fulfilment">{isTh ? "ทีมจัดส่ง (order_fulfilment)" : "order_fulfilment"}</option>
              <option value="catalogue_editor">{isTh ? "ทีมสินค้า (catalogue_editor)" : "catalogue_editor"}</option>
            </select>
            <button
              type="submit"
              disabled={rolePending}
              className="h-8 border border-[#111111] px-2.5 font-mono-archival text-[10px] uppercase hover:bg-[#0A0A0A] hover:text-white"
            >
              {isTh ? "เปลี่ยนสิทธิ์" : "Set Role"}
            </button>
          </form>
        )}

        {!isSelf && (
          <>
            <button
              type="button"
              onClick={() => setShowReset((v) => !v)}
              className="h-8 border border-[#595959] px-2.5 font-mono-archival text-[10px] uppercase text-[#111111] hover:bg-[#ECEBE8]"
            >
              {isTh ? "ตั้งรหัสใหม่" : "Reset PW"}
            </button>

            <form action={toggleAction}>
              <input type="hidden" name="target_admin_id" value={user.id} />
              <input type="hidden" name="next_active" value={user.is_active === 1 ? "0" : "1"} />
              <button
                type="submit"
                disabled={togglePending}
                className={`h-8 border px-2.5 font-mono-archival text-[10px] uppercase ${
                  user.is_active === 1
                    ? "border-[#8F2D2D] text-[#8F2D2D] hover:bg-[#8F2D2D] hover:text-white"
                    : "border-[#244D36] text-[#244D36] hover:bg-[#244D36] hover:text-white"
                }`}
              >
                {user.is_active === 1
                  ? isTh
                    ? "ปิดบัญชี"
                    : "Deactivate"
                  : isTh
                    ? "เปิดบัญชี"
                    : "Reactivate"}
              </button>
            </form>
          </>
        )}
      </div>

      {showRename && (
        <form
          action={nameAction}
          className="flex flex-wrap items-center justify-end gap-2 border border-[#E2E1DD] bg-[#F7F6F3] p-2"
        >
          <input type="hidden" name="target_admin_id" value={user.id} />
          <input
            type="text"
            name="display_name"
            required
            minLength={2}
            maxLength={100}
            defaultValue={user.display_name}
            placeholder={isTh ? "ชื่อแสดงผลใหม่ (2–100 ตัวอักษร)" : "New display name (2–100 chars)"}
            className="h-8 w-56 border border-[#E2E1DD] bg-white px-2 text-xs"
          />
          <button
            type="submit"
            disabled={namePending}
            className="h-8 bg-[#0A0A0A] px-3 font-mono-archival text-[10px] uppercase text-white disabled:opacity-50"
          >
            {namePending ? "..." : isTh ? "บันทึกชื่อ" : "Save Name"}
          </button>
        </form>
      )}

      {!isSelf && showReset && (
        <form
          action={resetAction}
          className="flex flex-wrap items-center justify-end gap-2 border border-[#E2E1DD] bg-[#F7F6F3] p-2"
        >
          <input type="hidden" name="target_admin_id" value={user.id} />
          <input
            type="password"
            name="new_password"
            required
            minLength={12}
            placeholder={isTh ? "รหัสผ่านใหม่ (12+ ตัว)" : "New strong password (12+)"}
            className="h-8 w-48 border border-[#E2E1DD] bg-white px-2 text-xs"
          />
          <button
            type="submit"
            disabled={resetPending}
            className="h-8 bg-[#0A0A0A] px-3 font-mono-archival text-[10px] uppercase text-white"
          >
            {resetPending ? "..." : isTh ? "บันทึกรหัสใหม่" : "Save PW"}
          </button>
        </form>
      )}

      {(nameState.error || roleState.error || toggleState.error || resetState.error) && (
        <p className="text-right text-[11px] text-[#8F2D2D]">
          {nameState.error || roleState.error || toggleState.error || resetState.error}
        </p>
      )}
      {(nameState.success || roleState.success || toggleState.success || resetState.success) && (
        <p className="text-right text-[11px] text-[#244D36]">
          {nameState.success || roleState.success || toggleState.success || resetState.success}
        </p>
      )}
    </div>
  );
}
