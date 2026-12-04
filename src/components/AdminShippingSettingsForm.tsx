"use client";

import React, { useActionState } from "react";
import { updateShippingSettingsAction, type ActionState } from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";

const initialState: ActionState = {};

export function AdminShippingSettingsForm({
  currentThb,
  configured,
  locale = "th",
}: {
  currentThb: string;
  configured: boolean;
  locale?: AdminLocale;
}) {
  const [state, formAction, pending] = useActionState(updateShippingSettingsAction, initialState);
  const isTh = locale === "th";

  return (
    <form action={formAction} className="space-y-4 border border-[#E2E1DD] bg-white p-6 max-w-lg">
      <div>
        <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
          {isTh ? "อัตราค่าจัดส่งเหมาจ่าย (บาท)" : "Flat Shipping Rate (THB)"}
        </h2>
        <p className="mt-1 text-xs text-[#595959]">
          {configured
            ? isTh
              ? "เซิร์ฟเวอร์คำนวณค่าจัดส่งตามอัตรานี้เป็นหน่วยสตางค์ทุกคำสั่งซื้อ"
              : "Server uses this exact flat rate in integer satang for all checkouts."
            : isTh
              ? "ยังไม่ได้ตั้งค่า (ปัจจุบัน 0 บาท) กรุณากำหนดค่าจัดส่งจริงของร้านที่นี่"
              : "Not configured yet (currently 0 THB). Set your official delivery fee here — no delivery fee is ever guessed by the system."}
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

      <div>
        <label
          htmlFor="shipping-flat-rate-thb"
          className="block font-mono-archival text-[11px] uppercase text-[#595959]"
        >
          {isTh ? "ค่าจัดส่งเหมาจ่าย (บาท เช่น 0, 50 หรือ 60.00)" : "Flat Rate (THB, e.g. 0 or 50 or 60.00)"}
        </label>
        <input
          id="shipping-flat-rate-thb"
          name="shipping_flat_rate_thb"
          required
          defaultValue={currentThb}
          className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm tabular-price"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
      >
        {pending
          ? isTh
            ? "กำลังบันทึก..."
            : "SAVING..."
          : isTh
            ? "บันทึกอัตราค่าจัดส่ง"
            : "SAVE SHIPPING RATE"}
      </button>
    </form>
  );
}
