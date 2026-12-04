"use client";

import React, { useActionState } from "react";
import Link from "next/link";
import {
  resetCustomerPasswordAction,
  type CustomerActionState,
} from "@/app/[locale]/account/actions";
import { getDictionary, type Locale } from "@/lib/i18n";

const INITIAL: CustomerActionState = {};

export function CustomerResetPasswordClient({
  locale,
  token,
}: {
  locale: Locale;
  token: string;
}) {
  const dict = getDictionary(locale);
  const [state, formAction, pending] = useActionState(
    resetCustomerPasswordAction.bind(null, locale),
    INITIAL
  );

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="border border-[#E2E1DD] bg-white p-6 sm:p-8">
        <p className="font-mono-archival text-[10px] tracking-[0.16em] uppercase text-[#595959]">
          SOWESS BKK — ACCOUNT RECOVERY
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.02em] text-[#111111]">
          {dict.account.resetTitle}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#595959]">
          {dict.account.resetSubtitle}
        </p>

        {!token && !state.success && (
          <div
            role="alert"
            className="mt-5 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs leading-relaxed text-[#8F2D2D]"
          >
            {locale === "th"
              ? "ลิงก์รีเซ็ตรหัสผ่านไม่สมบูรณ์หรือขาดโทเค็น กรุณาเปิดจากลิงก์เต็มที่ได้รับจากทีมงาน @sowess.bkk"
              : "Missing password reset token. Please open the complete one-time link issued by @sowess.bkk."}
          </div>
        )}

        {state.error && (
          <div
            role="alert"
            className="mt-5 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs leading-relaxed text-[#8F2D2D]"
          >
            {state.error}
          </div>
        )}

        {state.success ? (
          <div className="mt-6 space-y-5">
            <div
              role="status"
              className="border border-[#244D36] bg-[#F1F6F3] p-4 text-xs leading-relaxed text-[#244D36]"
            >
              {state.success}
            </div>
            <Link
              href={`/${locale}/account/login`}
              className="inline-flex h-11 w-full items-center justify-center bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
            >
              {dict.account.signInBtn}
            </Link>
          </div>
        ) : (
          <form action={formAction} className="mt-6 space-y-4">
            <input type="hidden" name="token" value={token} />
            <div>
              <label htmlFor="reset-new-password" className="block text-xs text-[#595959]">
                {dict.account.newPassword}
              </label>
              <input
                id="reset-new-password"
                name="new_password"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#595959]">{dict.account.passwordHint}</p>
            </div>
            <div>
              <label htmlFor="reset-confirm-password" className="block text-xs text-[#595959]">
                {dict.account.confirmPassword}
              </label>
              <input
                id="reset-confirm-password"
                name="confirm_password"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={pending || !token}
              className="h-12 w-full bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C]"
            >
              {pending ? "..." : dict.account.resetSubmitBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
