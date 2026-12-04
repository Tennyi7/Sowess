"use client";

import React, { useActionState } from "react";
import { adminLoginAction, setupInitialOwnerAction, type ActionState } from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";

const initialState: ActionState = {};

export function AdminAuthForm({
  mode,
  locale = "th",
  requireBootstrapSecret = false,
}: {
  mode: "setup" | "login";
  locale?: AdminLocale;
  requireBootstrapSecret?: boolean;
}) {
  const action = mode === "setup" ? setupInitialOwnerAction : adminLoginAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const isTh = locale === "th";

  return (
    <div className="mx-auto max-w-md border border-[#E2E1DD] bg-white p-8">
      <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
        SOWESS BKK — {isTh ? "ระบบหลังบ้านผู้ดูแล" : "PROTECTED ADMIN"}
      </p>
      <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.02em] text-[#111111]">
        {mode === "setup"
          ? isTh
            ? "ตั้งค่าบัญชีเจ้าของร้าน (ครั้งแรก)"
            : "Initialize Owner Account"
          : isTh
            ? "เข้าสู่ระบบผู้ดูแล (Admin)"
            : "Admin Sign In"}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-[#595959]">
        {mode === "setup"
          ? isTh
            ? "ระบบไม่มีรหัสผ่านเริ่มต้น กรุณาสร้างบัญชีเจ้าของร้าน (Owner Admin) ด้วยรหัสผ่านที่แข็งแรง (ยาวอย่างน้อย 12 ตัวอักษร มีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลข)"
            : "No default credentials exist. Create the initial Owner Admin account with a strong password (12+ chars, upper, lower, number)."
          : isTh
            ? "พื้นที่ผู้ดูแลระบบที่ตรวจสอบสิทธิ์ฝั่งเซิร์ฟเวอร์ การแก้ไขข้อมูลสำคัญทั้งหมดถูกบันทึกใน Audit Logs"
            : "Server-side authenticated admin area. All important changes are recorded in audit logs."}
      </p>

      {state.error && (
        <div
          role="alert"
          className="mt-4 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]"
        >
          {state.error}
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="admin-auth-email"
            className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]"
          >
            {isTh ? "อีเมล" : "Email"}
          </label>
          <input
            id="admin-auth-email"
            type="email"
            name="email"
            required
            className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        {mode === "setup" && (
          <div>
            <label
              htmlFor="admin-auth-display-name"
              className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]"
            >
              {isTh ? "ชื่อแสดงผล" : "Display Name"}
            </label>
            <input
              id="admin-auth-display-name"
              type="text"
              name="display_name"
              required
              defaultValue="SOWESS Owner"
              className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="admin-auth-password"
            className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]"
          >
            {isTh ? "รหัสผ่าน" : "Password"}
          </label>
          <input
            id="admin-auth-password"
            type="password"
            name="password"
            required
            minLength={mode === "setup" ? 12 : 1}
            className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        {mode === "setup" && requireBootstrapSecret && (
          <div>
            <label
              htmlFor="admin-auth-bootstrap-secret"
              className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]"
            >
              {isTh ? "รหัสยืนยันการตั้งค่าระบบ (Bootstrap Secret)" : "Setup Authorization Secret"}
            </label>
            <input
              id="admin-auth-bootstrap-secret"
              type="password"
              name="bootstrap_secret"
              required
              autoComplete="off"
              className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full h-12 bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:opacity-50"
        >
          {pending
            ? isTh
              ? "กำลังดำเนินการ..."
              : "PROCESSING..."
            : mode === "setup"
              ? isTh
                ? "สร้างบัญชีเจ้าของร้าน"
                : "CREATE OWNER ADMIN"
              : isTh
                ? "เข้าสู่ระบบ"
                : "SIGN IN"}
        </button>
      </form>
    </div>
  );
}
