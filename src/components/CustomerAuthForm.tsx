"use client";

import React, { useActionState } from "react";
import Link from "next/link";
import {
  customerLoginAction,
  customerRegisterAction,
  type CustomerActionState,
} from "@/app/[locale]/account/actions";
import { getDictionary, type Locale } from "@/lib/i18n";

const INITIAL: CustomerActionState = {};

export function CustomerAuthForm({
  mode,
  locale,
  nextPath,
}: {
  mode: "login" | "register";
  locale: Locale;
  nextPath?: string;
}) {
  const dict = getDictionary(locale);
  const actionFn =
    mode === "login"
      ? customerLoginAction.bind(null, locale)
      : customerRegisterAction.bind(null, locale);

  const [state, formAction, pending] = useActionState(actionFn, INITIAL);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="border border-[#E2E1DD] bg-white p-6 sm:p-8">
        <p className="font-mono-archival text-[10px] tracking-[0.16em] uppercase text-[#595959]">
          SOWESS BKK — MEMBERSHIP
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.02em] text-[#111111]">
          {mode === "login" ? dict.account.loginTitle : dict.account.registerTitle}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#595959]">
          {mode === "login" ? dict.account.loginSubtitle : dict.account.registerSubtitle}
        </p>

        {state.error && (
          <div
            role="alert"
            className="mt-5 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs leading-relaxed text-[#8F2D2D]"
          >
            {state.error}
          </div>
        )}

        <form action={formAction} className="mt-6 space-y-4">
          {nextPath && <input type="hidden" name="next" value={nextPath} />}

          {mode === "register" && (
            <div>
              <label htmlFor="cust-auth-fullname" className="block text-xs text-[#595959]">
                {dict.account.fullName}
              </label>
              <input
                id="cust-auth-fullname"
                name="full_name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="cust-auth-email" className="block text-xs text-[#595959]">
              {dict.account.email}
            </label>
            <input
              id="cust-auth-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          {mode === "register" && (
            <div>
              <label htmlFor="cust-auth-phone" className="block text-xs text-[#595959]">
                {dict.account.phoneOptional}
              </label>
              <input
                id="cust-auth-phone"
                name="phone"
                type="tel"
                placeholder="08X-XXX-XXXX"
                autoComplete="tel"
                className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="cust-auth-password" className="block text-xs text-[#595959]">
              {dict.account.password}
            </label>
            <input
              id="cust-auth-password"
              name="password"
              type="password"
              required
              minLength={mode === "register" ? 12 : 1}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
            {mode === "register" && (
              <p className="mt-1 text-[11px] text-[#595959]">{dict.account.passwordHint}</p>
            )}
          </div>

          {mode === "register" && (
            <>
              <div>
                <label htmlFor="cust-auth-confirm-password" className="block text-xs text-[#595959]">
                  {dict.account.confirmPassword}
                </label>
                <input
                  id="cust-auth-confirm-password"
                  name="confirm_password"
                  type="password"
                  required
                  minLength={12}
                  autoComplete="new-password"
                  className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#111111] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  name="accept_pdpa"
                  required
                  className="mt-0.5 h-4 w-4 accent-[#0A0A0A]"
                />
                <span>
                  {dict.account.acceptPdpa}{" "}
                  <Link
                    href={`/${locale}/policies/privacy`}
                    className="underline underline-offset-4 hover:text-[#595959]"
                  >
                    ({dict.footer.privacy})
                  </Link>
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C] transition-colors"
          >
            {pending
              ? "..."
              : mode === "login"
                ? dict.account.signInBtn
                : dict.account.registerBtn}
          </button>
        </form>

        {/* Option A Forgot Password Notice */}
        {mode === "login" && (
          <div className="mt-6 border border-[#E2E1DD] bg-[#F7F6F3] p-4 text-xs leading-relaxed">
            <p className="font-mono-archival text-[10px] font-semibold tracking-[0.12em] uppercase text-[#111111]">
              {dict.account.forgotPasswordTitle}
            </p>
            <p className="mt-1.5 text-[#595959]">{dict.account.forgotPasswordBody}</p>
            <a
              href="https://www.instagram.com/sowess.bkk/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#111111] underline underline-offset-4"
            >
              IG @sowess.bkk &rarr;
            </a>
          </div>
        )}

        <div className="mt-6 border-t border-[#E2E1DD] pt-5 space-y-3 text-center text-xs">
          <p className="text-[#595959]">
            {mode === "login" ? dict.account.noAccountPrompt : dict.account.haveAccountPrompt}{" "}
            <Link
              href={
                mode === "login"
                  ? `/${locale}/account/register${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`
                  : `/${locale}/account/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`
              }
              className="font-medium text-[#111111] underline underline-offset-4"
            >
              {mode === "login" ? dict.account.createAccountLink : dict.account.signInLink}
            </Link>
          </p>
          <p>
            <Link
              href={`/${locale}/shop`}
              className="text-[11px] text-[#595959] hover:text-[#111111] underline underline-offset-4"
            >
              {dict.account.guestContinue}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
