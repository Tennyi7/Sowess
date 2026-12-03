"use client";

import React, { useActionState } from "react";
import { updateVariantQuickAction, type ActionState } from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";
import { satangToThbString } from "@/lib/money";
import type { ProductVariantRow } from "@/lib/db/catalogue";

const initialState: ActionState = {};

export function AdminVariantRowForm({
  productId,
  variant,
  locale = "th",
}: {
  productId: string;
  variant: ProductVariantRow;
  locale?: AdminLocale;
}) {
  const [state, formAction, pending] = useActionState(updateVariantQuickAction, initialState);
  const isTh = locale === "th";

  return (
    <form action={formAction} className="space-y-3 border border-[#E2E1DD] bg-white p-4">
      <input type="hidden" name="variant_id" value={variant.id} />
      <input type="hidden" name="product_id" value={productId} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-6 items-end">
        <div className="sm:col-span-2">
          <p className="font-mono-archival text-xs font-semibold">{variant.sku}</p>
          <p className="text-xs text-[#595959]">
            {variant.color_th} ({variant.color_en}) / {variant.size}
          </p>
          <p className="font-mono-archival text-[10px] text-[#8C8C8C]">
            {isTh
              ? `ติดจอง: ${variant.reserved_qty} | ยอดพรีออเดอร์: ${variant.preorder_ordered_qty}`
              : `Reserved: ${variant.reserved_qty} | Pre-Ordered: ${variant.preorder_ordered_qty}`}
          </p>
        </div>

        <div>
          <label className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            {isTh ? "ราคา (บาท)" : "Price (THB)"}
          </label>
          <input
            name="price_thb"
            required
            defaultValue={satangToThbString(variant.price_satang)}
            className="mt-1 h-9 w-full border border-[#E2E1DD] px-2 text-xs tabular-price"
          />
        </div>

        <div>
          <label className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            {isTh ? "สต็อกพร้อมส่ง" : "Ready Stock"}
          </label>
          <input
            name="ready_stock_qty"
            type="number"
            min={variant.reserved_qty}
            defaultValue={variant.ready_stock_qty}
            className="mt-1 h-9 w-full border border-[#E2E1DD] px-2 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              name="preorder_enabled"
              defaultChecked={variant.preorder_enabled === 1}
            />
            {isTh ? "พรีออเดอร์" : "Pre-Order"}
          </label>
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked={variant.is_active === 1}
            />
            {isTh ? "เปิดขาย" : "Active"}
          </label>
        </div>

        <div>
          <button
            type="submit"
            disabled={pending}
            className="h-9 w-full bg-[#0A0A0A] font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:opacity-50"
          >
            {pending ? (isTh ? "บันทึก..." : "SAVING...") : isTh ? "บันทึก" : "Save"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 border-t border-[#F2F1ED] pt-3 sm:grid-cols-3">
        <input
          name="preorder_cap_qty"
          type="number"
          min={variant.preorder_ordered_qty}
          defaultValue={variant.preorder_cap_qty ?? ""}
          placeholder={isTh ? "โควต้าพรีออเดอร์ (ไม่บังคับ)" : "Pre-Order Cap (optional)"}
          className="h-8 border border-[#E2E1DD] px-2 text-xs"
        />
        <input
          name="preorder_eta_th"
          defaultValue={variant.preorder_eta_th}
          placeholder={isTh ? "รอบจัดส่งพรีออเดอร์ (TH)" : "Pre-Order ETA (TH)"}
          className="h-8 border border-[#E2E1DD] px-2 text-xs"
        />
        <input
          name="preorder_eta_en"
          defaultValue={variant.preorder_eta_en}
          placeholder={isTh ? "รอบจัดส่งพรีออเดอร์ (EN)" : "Pre-Order ETA (EN)"}
          className="h-8 border border-[#E2E1DD] px-2 text-xs"
        />
      </div>

      {state.error && (
        <p role="alert" className="text-xs text-[#8F2D2D]">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-xs text-[#244D36]">
          {state.success}
        </p>
      )}
    </form>
  );
}
