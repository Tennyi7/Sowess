"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export function PaymentSlipUploadForm({
  orderRef,
  guestToken,
  locale,
}: {
  orderRef: string;
  guestToken?: string;
  locale: Locale;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [transferredAtNote, setTransferredAtNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isTh = locale === "th";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || submitting) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const fd = new FormData();
      if (guestToken) {
        fd.set("token", guestToken);
      }
      fd.set("transferred_at_note", transferredAtNote);
      fd.set("slip", file);

      const res = await fetch(`/api/orders/${encodeURIComponent(orderRef)}/slips`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { error?: string; code?: string };
      if (!res.ok) {
        if (res.status === 503 || data.code === "STORAGE_UNCONFIGURED") {
          setError(
            isTh
              ? "ระบบอัปโหลดสลิปยังไม่เปิดใช้งานบนเว็บพรีวิวนี้ คำสั่งซื้อของคุณถูกบันทึกไว้อย่างปลอดภัยแล้ว กรุณาติดต่อ @sowess.bkk หากต้องการแจ้งชำระเงิน"
              : "Slip upload storage is not enabled on this preview deployment yet. Your order is safely recorded — please contact @sowess.bkk if needed."
          );
          return;
        }
        setError(data.error ?? (isTh ? "อัปโหลดสลิปไม่สำเร็จ" : "Unable to upload payment slip."));
        return;
      }
      setFile(null);
      setTransferredAtNote("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setSuccess(
        isTh
          ? "ส่งสลิปเรียบร้อยแล้ว — สถานะเปลี่ยนเป็นรอตรวจสอบการชำระเงิน (แอดมินจะตรวจยอดจริงก่อนยืนยัน Paid)"
          : "Slip submitted — status is now Payment Under Review. An admin will confirm the actual bank transfer before marking Paid."
      );
      router.refresh();
    } catch {
      setError(isTh ? "เกิดข้อผิดพลาดระหว่างส่งไฟล์" : "Network error while uploading slip.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
          {success}
        </div>
      )}

      <div>
        <label
          htmlFor="slip-file-input"
          className="block font-mono-archival text-[11px] uppercase tracking-[0.1em] text-[#595959]"
        >
          {isTh ? "เลือกไฟล์สลิปโอนเงิน (JPG / PNG / WebP สูงสุด 5 MB)" : "Select Payment Slip (JPG / PNG / WebP, max 5 MB)"}
        </label>
        <input
          id="slip-file-input"
          ref={fileInputRef}
          type="file"
          required
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-2 block w-full border border-[#E2E1DD] bg-white p-2.5 text-xs file:mr-3 file:border-0 file:bg-[#0A0A0A] file:px-3 file:py-1.5 file:font-mono-archival file:text-[10px] file:uppercase file:text-white"
        />
      </div>

      <div>
        <label
          htmlFor="slip-transfer-note"
          className="block font-mono-archival text-[11px] uppercase tracking-[0.1em] text-[#595959]"
        >
          {isTh ? "เวลาที่โอนโดยประมาณ (ไม่บังคับ)" : "Transfer Time Note (Optional)"}
        </label>
        <input
          id="slip-transfer-note"
          type="text"
          value={transferredAtNote}
          onChange={(e) => setTransferredAtNote(e.target.value)}
          placeholder={isTh ? "เช่น 02/12/2026 18:30" : "e.g. 2026-12-02 18:30"}
          className="mt-1.5 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={!file || submitting}
        className="inline-flex h-11 w-full items-center justify-center gap-2 bg-[#0A0A0A] px-5 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C]"
      >
        <Upload className="h-3.5 w-3.5" />
        {submitting
          ? isTh
            ? "กำลังอัปโหลด..."
            : "UPLOADING..."
          : isTh
            ? "ส่งสลิปเพื่อตรวจสอบ"
            : "SUBMIT SLIP FOR REVIEW"}
      </button>

      <p className="text-[11px] leading-relaxed text-[#595959]">
        {isTh
          ? "* สลิปถูกเก็บในพื้นที่ส่วนตัวที่จำกัดสิทธิ์การเข้าถึง การแนบสลิปไม่ถือเป็นการยืนยันชำระเงินอัตโนมัติ แอดมินจะตรวจยอดเงินเข้าบัญชีจริงก่อนเปลี่ยนสถานะเป็นชำระเงินแล้ว"
          : "* Slips are stored in private restricted storage. Submitting a slip does not automatically mark the order Paid — our team manually verifies the actual bank transfer."}
      </p>
    </form>
  );
}
