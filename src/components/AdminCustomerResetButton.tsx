"use client";

import React, { useActionState } from "react";
import {
  issueCustomerResetLinkAction,
  type ResetLinkActionState,
} from "@/app/admin/actions";
import { CopyTextButton } from "@/components/CopyTextButton";

const INITIAL: ResetLinkActionState = {};

export function AdminCustomerResetButton({
  customerId,
  disabled,
}: {
  customerId: string;
  disabled: boolean;
}) {
  const [state, formAction, pending] = useActionState(issueCustomerResetLinkAction, INITIAL);

  const fullUrl =
    state.resetPath && typeof window !== "undefined"
      ? `${window.location.origin}${state.resetPath}`
      : state.resetPath;

  return (
    <div className="space-y-2">
      <form action={formAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="customer_id" value={customerId} />
        <select
          name="locale"
          defaultValue="th"
          disabled={disabled || pending}
          className="h-8 border border-[#E2E1DD] bg-white px-2 font-mono-archival text-[10px] uppercase"
        >
          <option value="th">TH</option>
          <option value="en">EN</option>
        </select>
        <button
          type="submit"
          disabled={disabled || pending}
          className="h-8 border border-[#111111] bg-white px-3 font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#111111] hover:bg-[#0A0A0A] hover:text-white disabled:opacity-40 transition-colors"
        >
          {pending ? "..." : "Issue 15m Reset Link"}
        </button>
      </form>

      {state.error && <p className="text-[11px] text-[#8F2D2D]">{state.error}</p>}

      {fullUrl && (
        <div className="border border-[#111111] bg-[#F7F6F3] p-3 text-[11px] space-y-2 max-w-md">
          <p className="font-mono-archival text-[10px] uppercase font-semibold text-[#111111]">
            ONE-TIME LINK (EXPIRES {state.expiresAt})
          </p>
          <p className="font-mono-archival break-all text-[10px] text-[#595959]">{fullUrl}</p>
          <CopyTextButton value={fullUrl} label="COPY RESET LINK" copiedLabel="COPIED" />
        </div>
      )}
    </div>
  );
}
