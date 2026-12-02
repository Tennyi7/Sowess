"use client";

import React, { useActionState } from "react";
import {
  changeAdminRoleAction,
  createStaffAdminAction,
  toggleAdminActiveAction,
  type ActionState,
} from "@/app/admin/actions";
import type { AdminUserSummary } from "@/lib/auth/admin-auth";

const initialState: ActionState = {};

export function AdminCreateStaffForm() {
  const [state, formAction, pending] = useActionState(createStaffAdminAction, initialState);

  return (
    <form action={formAction} className="space-y-4 border border-[#E2E1DD] bg-white p-6 max-w-2xl">
      <div>
        <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
          Add Staff Admin Account (RBAC Least-Privilege)
        </h2>
        <p className="mt-1 text-xs text-[#595959]">
          Grant staff only the minimum role needed. All account creations and role changes are
          recorded in audit logs.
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
          placeholder="Staff Email"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          type="text"
          name="display_name"
          required
          placeholder="Display Name"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <select
          name="role_code"
          defaultValue="order_fulfilment"
          className="h-10 border border-[#E2E1DD] bg-white px-3 text-xs font-mono-archival uppercase"
        >
          <option value="order_fulfilment">Order Fulfilment (Orders + Tracking only)</option>
          <option value="catalogue_editor">Catalogue Editor (Products only)</option>
          <option value="store_manager">Store Manager (Products + Inventory + Orders + Verify)</option>
          <option value="owner">Owner (Full Access)</option>
        </select>
        <input
          type="password"
          name="password"
          required
          minLength={12}
          placeholder="Initial Strong Password (12+ chars)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
      >
        {pending ? "CREATING..." : "CREATE STAFF ADMIN"}
      </button>
    </form>
  );
}

export function AdminUserRowControls({
  user,
  isSelf,
}: {
  user: AdminUserSummary;
  isSelf: boolean;
}) {
  const [roleState, roleAction, rolePending] = useActionState(changeAdminRoleAction, initialState);
  const [toggleState, toggleAction, togglePending] = useActionState(
    toggleAdminActiveAction,
    initialState
  );

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <form action={roleAction} className="inline-flex items-center gap-1.5">
          <input type="hidden" name="target_admin_id" value={user.id} />
          <select
            name="role_code"
            defaultValue={user.role_code}
            className="h-8 border border-[#E2E1DD] bg-white px-2 font-mono-archival text-[10px] uppercase"
          >
            <option value="owner">owner</option>
            <option value="store_manager">store_manager</option>
            <option value="order_fulfilment">order_fulfilment</option>
            <option value="catalogue_editor">catalogue_editor</option>
          </select>
          <button
            type="submit"
            disabled={rolePending}
            className="h-8 border border-[#111111] px-2.5 font-mono-archival text-[10px] uppercase hover:bg-[#0A0A0A] hover:text-white"
          >
            Set Role
          </button>
        </form>

        {!isSelf && (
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
              {user.is_active === 1 ? "Deactivate" : "Reactivate"}
            </button>
          </form>
        )}
      </div>

      {(roleState.error || toggleState.error) && (
        <p className="text-right text-[11px] text-[#8F2D2D]">
          {roleState.error || toggleState.error}
        </p>
      )}
      {(roleState.success || toggleState.success) && (
        <p className="text-right text-[11px] text-[#244D36]">
          {roleState.success || toggleState.success}
        </p>
      )}
    </div>
  );
}
