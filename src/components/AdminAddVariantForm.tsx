"use client";

import React, { useActionState } from "react";
import { createVariantAction, type ActionState } from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";

const initialState: ActionState = {};

export function AdminAddVariantForm({
  productId,
  locale = "th",
  canAdjustInventory = true,
}: {
  productId: string;
  locale?: AdminLocale;
  canAdjustInventory?: boolean;
}) {
  const action = createVariantAction.bind(null, productId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const isTh = locale === "th";

  return (
    <form action={formAction} className="space-y-4 border border-[#E2E1DD] bg-white p-6">
      <div>
        <h3 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
          {isTh ? "เพิ่มตัวเลือกสินค้า (สี / ไซส์ / SKU)" : "Add New Variant"}
        </h3>
        {!canAdjustInventory && (
          <p className="mt-1 text-[11px] text-[#595959]">
            {isTh
              ? "ตัวเลือกใหม่จะถูกสร้างด้วยสต็อกเริ่มต้น 0 ชิ้น (การเติมสต็อกและเปิดพรีออเดอร์ดำเนินการโดยผู้จัดการร้านหรือเจ้าของร้าน)"
              : "New variants are created with 0 initial stock (stock and pre-order caps are set by Store Manager or Owner)."}
          </p>
        )}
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <label htmlFor="add-var-sku" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            SKU *
          </label>
          <input
            id="add-var-sku"
            name="sku"
            required
            placeholder={isTh ? "เช่น SWS-TEE-BLK-M" : "e.g. SWS-TEE-BLK-M"}
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs font-mono-archival uppercase"
          />
        </div>
        <div>
          <label htmlFor="add-var-color-th" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            {isTh ? "สี (ไทย) *" : "Color (TH) *"}
          </label>
          <input
            id="add-var-color-th"
            name="color_th"
            required
            placeholder="เช่น ดำฟอก"
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
          />
        </div>
        <div>
          <label htmlFor="add-var-color-en" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            {isTh ? "สี (อังกฤษ) *" : "Color (EN) *"}
          </label>
          <input
            id="add-var-color-en"
            name="color_en"
            required
            placeholder="e.g. Washed Black"
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
          />
        </div>
        <div>
          <label htmlFor="add-var-size" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            {isTh ? "ไซส์ *" : "Size *"}
          </label>
          <input
            id="add-var-size"
            name="size"
            required
            placeholder="S / M / L / XL"
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <label htmlFor="add-var-price" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
            {isTh ? "ราคา (บาท) *" : "Price (THB) *"}
          </label>
          <input
            id="add-var-price"
            name="price_thb"
            required
            placeholder="1290"
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs tabular-price"
          />
        </div>

        {canAdjustInventory ? (
          <>
            <div>
              <label htmlFor="add-var-stock" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
                {isTh ? "สต็อกพร้อมส่ง" : "Ready Stock Qty"}
              </label>
              <input
                id="add-var-stock"
                name="ready_stock_qty"
                type="number"
                min={0}
                defaultValue={0}
                className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
              />
            </div>
            <div className="flex items-end">
              <label
                htmlFor="add-var-preorder"
                className="flex h-10 w-full items-center gap-2 border border-[#E2E1DD] px-3 text-xs"
              >
                <input id="add-var-preorder" type="checkbox" name="preorder_enabled" />
                {isTh ? "เปิดรับพรีออเดอร์" : "Enable Pre-Order"}
              </label>
            </div>
            <div>
              <label htmlFor="add-var-cap" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
                {isTh ? "โควต้าพรีออเดอร์" : "Pre-Order Cap"}
              </label>
              <input
                id="add-var-cap"
                name="preorder_cap_qty"
                type="number"
                min={0}
                placeholder={isTh ? "ไม่บังคับ" : "Optional"}
                className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
              />
            </div>
          </>
        ) : (
          <input type="hidden" name="ready_stock_qty" value="0" />
        )}
      </div>

      {canAdjustInventory && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="add-var-eta-th" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
              {isTh ? "รอบจัดส่งพรีออเดอร์ (ไทย)" : "Pre-Order ETA (TH)"}
            </label>
            <input
              id="add-var-eta-th"
              name="preorder_eta_th"
              placeholder={
                isTh
                  ? "จำเป็นเมื่อเปิดพรีออเดอร์ เช่น จัดส่งภายใน 14 วัน"
                  : "Required if Pre-Order enabled (Thai)"
              }
              className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
            />
          </div>
          <div>
            <label htmlFor="add-var-eta-en" className="block font-mono-archival text-[10px] uppercase text-[#595959]">
              {isTh ? "รอบจัดส่งพรีออเดอร์ (อังกฤษ)" : "Pre-Order ETA (EN)"}
            </label>
            <input
              id="add-var-eta-en"
              name="preorder_eta_en"
              placeholder={
                isTh
                  ? "จำเป็นเมื่อเปิดพรีออเดอร์ เช่น Ships in 14 days"
                  : "Required if Pre-Order enabled (English)"
              }
              className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
            />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
      >
        {pending
          ? isTh
            ? "กำลังเพิ่ม..."
            : "ADDING..."
          : isTh
            ? "เพิ่มตัวเลือกสินค้า"
            : "ADD VARIANT"}
      </button>
    </form>
  );
}
