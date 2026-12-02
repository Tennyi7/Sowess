"use client";

import React, { useActionState } from "react";
import { createVariantAction, type ActionState } from "@/app/admin/actions";

const initialState: ActionState = {};

export function AdminAddVariantForm({ productId }: { productId: string }) {
  const action = createVariantAction.bind(null, productId);
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="space-y-4 border border-[#E2E1DD] bg-white p-6">
      <h3 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
        Add New Variant
      </h3>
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <input
          name="sku"
          required
          placeholder="SKU (e.g. SWS-TEE-BLK-M)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs font-mono-archival uppercase"
        />
        <input
          name="color_th"
          required
          placeholder="สี (TH) เช่น ดำฟอก"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          name="color_en"
          required
          placeholder="Color (EN) e.g. Washed Black"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          name="size"
          required
          placeholder="Size (S / M / L / XL)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <input
          name="price_thb"
          required
          placeholder="Price THB (e.g. 1290)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs tabular-price"
        />
        <input
          name="ready_stock_qty"
          type="number"
          min={0}
          defaultValue={0}
          placeholder="Ready Stock Qty"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <label className="flex h-10 items-center gap-2 border border-[#E2E1DD] px-3 text-xs">
          <input type="checkbox" name="preorder_enabled" />
          Enable Pre-Order
        </label>
        <input
          name="preorder_cap_qty"
          type="number"
          min={0}
          placeholder="Pre-Order Cap (optional)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          name="preorder_eta_th"
          placeholder="Pre-Order ETA (TH — required if Pre-Order enabled)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
        <input
          name="preorder_eta_en"
          placeholder="Pre-Order ETA (EN — required if Pre-Order enabled)"
          className="h-10 border border-[#E2E1DD] px-3 text-xs"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
      >
        {pending ? "ADDING..." : "ADD VARIANT"}
      </button>
    </form>
  );
}
