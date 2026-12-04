"use client";

import React, { useActionState } from "react";
import { savePaymentSettingsAction, type ActionState } from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";
import type { PaymentInstructionsConfig } from "@/lib/db/payments";

const initialState: ActionState = {};

export function AdminPaymentSettingsForm({
  config,
  locale = "th",
}: {
  config: PaymentInstructionsConfig;
  locale?: AdminLocale;
}) {
  const [state, formAction, pending] = useActionState(savePaymentSettingsAction, initialState);
  const isTh = locale === "th";

  return (
    <form
      action={formAction}
      className="space-y-5 border border-[#E2E1DD] bg-white p-6 max-w-2xl"
    >
      <div>
        <h2 className="font-display text-base font-semibold uppercase tracking-[0.04em]">
          {isTh
            ? "ตั้งค่าบัญชีธนาคาร & PromptPay QR ของร้าน"
            : "Owner Bank Transfer & PromptPay QR Settings"}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#595959]">
          {isTh
            ? "กรอกข้อมูลบัญชีรับเงินและอัปโหลดภาพ PromptPay QR จริงได้ที่นี่โดยไม่ต้องแก้โค้ด แนะนำให้ปิดสวิตช์ไว้ระหว่างทดสอบ Staging จนกว่าจะพร้อมรับเงินจริง"
            : "Supply your authentic bank account details and QR image here without editing source code. Keep display disabled during staging tests until you explicitly approve live payments."}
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

      <label className="flex items-center gap-2.5 border border-[#111111] bg-[#F7F6F3] p-3 text-xs font-medium cursor-pointer">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={config.enabled}
          className="h-4 w-4 accent-[#0A0A0A]"
        />
        {isTh
          ? "เปิดแสดงข้อมูลบัญชีธนาคาร / PromptPay QR บนหน้าคำสั่งซื้อของลูกค้า (ปิดไว้ก่อนจนกว่าจะพร้อมเปิดขายจริง)"
          : "Enable Bank / QR Payment Instructions on Customer Order Page (Leave OFF until approved for real payments)"}
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pay-bank-name"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "ชื่อธนาคาร" : "Bank Name"}
          </label>
          <input
            id="pay-bank-name"
            name="bank_name"
            defaultValue={config.bankName}
            placeholder={isTh ? "เช่น ธนาคารกสิกรไทย (KBank)" : "e.g. Kasikornbank (KBank)"}
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="pay-account-name"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "ชื่อบัญชี" : "Account Name"}
          </label>
          <input
            id="pay-account-name"
            name="account_name"
            defaultValue={config.accountName}
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="pay-account-number"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "เลขที่บัญชี" : "Account Number"}
          </label>
          <input
            id="pay-account-number"
            name="account_number"
            defaultValue={config.accountNumber}
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 font-mono-archival text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="pay-promptpay-id"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "PromptPay ID (ไม่บังคับ)" : "PromptPay ID (Optional)"}
          </label>
          <input
            id="pay-promptpay-id"
            name="promptpay_id"
            defaultValue={config.promptPayId}
            className="mt-1 h-10 w-full border border-[#E2E1DD] px-3 font-mono-archival text-xs"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="pay-qr-image"
          className="block font-mono-archival text-[10px] uppercase text-[#595959]"
        >
          {isTh
            ? "ภาพ PromptPay / QR รับเงิน (JPG / PNG / WebP สูงสุด 5 MB)"
            : "Owner PromptPay / Bank QR Image (JPG / PNG / WebP, max 5 MB)"}
        </label>
        <input
          id="pay-qr-image"
          type="file"
          name="qr_image"
          accept="image/jpeg,image/png,image/webp"
          className="mt-1.5 block w-full border border-[#E2E1DD] p-2 text-xs"
        />
        {config.qrStorageKey && (
          <div className="mt-2 flex items-center justify-between text-xs text-[#595959]">
            <span>
              {isTh ? "ไฟล์ QR ปัจจุบัน: " : "QR image currently stored: "}
              ({config.qrStorageKey.split("/").pop()})
            </span>
            <label className="inline-flex items-center gap-1.5 text-[#8F2D2D]">
              <input type="checkbox" name="clear_qr" />
              {isTh ? "ลบภาพ QR" : "Remove QR"}
            </label>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pay-instructions-th"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "คำแนะนำการโอนเพิ่มเติม (ภาษาไทย)" : "Extra Instructions (TH)"}
          </label>
          <textarea
            id="pay-instructions-th"
            name="instructions_th"
            rows={3}
            defaultValue={config.instructionsTh}
            className="mt-1 w-full border border-[#E2E1DD] p-2.5 text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="pay-instructions-en"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "คำแนะนำการโอนเพิ่มเติม (ภาษาอังกฤษ)" : "Extra Instructions (EN)"}
          </label>
          <textarea
            id="pay-instructions-en"
            name="instructions_en"
            rows={3}
            defaultValue={config.instructionsEn}
            className="mt-1 w-full border border-[#E2E1DD] p-2.5 text-xs"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-10 bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
      >
        {pending
          ? isTh
            ? "กำลังบันทึก..."
            : "SAVING..."
          : isTh
            ? "บันทึกการตั้งค่าการชำระเงิน"
            : "SAVE PAYMENT SETTINGS"}
      </button>
    </form>
  );
}
