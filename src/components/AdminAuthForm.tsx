"use client";

import React, { useActionState } from "react";
import { adminLoginAction, setupInitialOwnerAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export function AdminAuthForm({ mode }: { mode: "setup" | "login" }) {
  const action = mode === "setup" ? setupInitialOwnerAction : adminLoginAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <div className="mx-auto max-w-md border border-[#E2E1DD] bg-white p-8">
      <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
        SOWESS BKK — PROTECTED ADMIN
      </p>
      <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.02em] text-[#111111]">
        {mode === "setup" ? "Initialize Owner Account" : "Admin Sign In"}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-[#595959]">
        {mode === "setup"
          ? "No default credentials exist. Create the initial Owner Admin account with a strong password (12+ chars, upper, lower, number)."
          : "Server-side authenticated admin area. All catalogue changes are recorded in audit logs."}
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
          <label className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]">
            Email
          </label>
          <input
            type="email"
            name="email"
            required
            className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        {mode === "setup" && (
          <div>
            <label className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]">
              Display Name
            </label>
            <input
              type="text"
              name="display_name"
              required
              defaultValue="SOWESS Owner"
              className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.1em] uppercase text-[#595959]">
            Password
          </label>
          <input
            type="password"
            name="password"
            required
            minLength={mode === "setup" ? 12 : 1}
            className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full h-12 bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:opacity-50"
        >
          {pending ? "PROCESSING..." : mode === "setup" ? "CREATE OWNER ADMIN" : "SIGN IN"}
        </button>
      </form>
    </div>
  );
}
