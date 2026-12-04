"use client";

import React, { useActionState, useState } from "react";
import {
  addOrderShipmentAction,
  reviewPaymentSubmissionAction,
  updateOrderFulfilmentAction,
  type ActionState,
} from "@/app/admin/actions";
import { formatAdminSlipReviewStatus, type AdminLocale } from "@/lib/admin-i18n-shared";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import type { OrderRow } from "@/lib/db/orders";
import type { PaymentSubmissionRow } from "@/lib/db/payments";

const initialState: ActionState = {};

export function AdminPaymentReviewBox({
  submission,
  orderPaymentStatus,
  orderFulfilmentStatus = "unfulfilled",
  canVerifyPayments = true,
  locale = "th",
}: {
  submission: PaymentSubmissionRow;
  orderPaymentStatus: OrderRow["payment_status"];
  orderFulfilmentStatus?: OrderRow["fulfilment_status"];
  canVerifyPayments?: boolean;
  locale?: AdminLocale;
}) {
  const [state, formAction, pending] = useActionState(reviewPaymentSubmissionAction, initialState);
  const [confirmPaid, setConfirmPaid] = useState(false);
  const [note, setNote] = useState(submission.review_note ?? "");
  const isTh = locale === "th";
  const isReviewLocked =
    orderPaymentStatus === "paid" ||
    orderPaymentStatus === "refunded" ||
    orderFulfilmentStatus === "cancelled";

  return (
    <div className="space-y-4 border border-[#E2E1DD] bg-white p-5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-archival uppercase text-[#595959]">
          {isTh ? `สลิปรหัส ${submission.id}` : `Submission ${submission.id}`}
        </span>
        <span className="border border-[#111111] px-2 py-0.5 font-mono-archival text-[10px]">
          {formatAdminSlipReviewStatus(locale, submission.review_status)}
        </span>
      </div>

      {/* Authenticated Private Slip Image Stream */}
      <div className="overflow-hidden border border-[#E2E1DD] bg-[#F7F6F3]">
        <img
          src={`/api/slips/${encodeURIComponent(submission.id)}`}
          alt={`Payment slip ${submission.id}`}
          className="max-h-[420px] w-full object-contain"
        />
      </div>

      <div className="text-[11px] text-[#595959] space-y-0.5 font-mono-archival">
        <p>
          {isTh ? "อัปโหลดเมื่อ: " : "Uploaded: "}
          {formatBangkokDateTime(submission.created_at)}
        </p>
        <p>
          {isTh ? "ไฟล์: " : "File: "}
          {submission.mime_type} ({Math.round(submission.file_size_bytes / 1024)} KB)
        </p>
        {submission.transferred_at_note && (
          <p>
            {isTh ? "หมายเหตุเวลาโอนจากลูกค้า: " : "Customer transfer note: "}
            {submission.transferred_at_note}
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

      {canVerifyPayments ? (
        isReviewLocked ? (
          <p className="border-t border-[#E2E1DD] pt-3 font-mono-archival text-[10px] text-[#595959]">
            {orderFulfilmentStatus === "cancelled"
              ? isTh
                ? "คำสั่งซื้อนี้ถูกยกเลิกแล้ว ไม่สามารถเปลี่ยนสถานะชำระเงินได้"
                : "Order is cancelled — payment review controls are locked."
              : isTh
                ? "ยืนยันชำระเงินเสร็จสิ้นแล้ว (Paid/Refunded) — ล็อกการแก้ไขสถานะสลิปเพื่อความปลอดภัย"
                : "Payment is finalized (Paid/Refunded) — slip review controls are locked."}
          </p>
        ) : (
        <>
          <div>
            <label
              htmlFor={`review-note-${submission.id}`}
              className="block font-mono-archival text-[10px] uppercase text-[#595959]"
            >
              {isTh ? "บันทึกการตรวจสอบ (เก็บใน Audit Log)" : "Verification Note (Logged in Audit Trail)"}
            </label>
            <input
              id={`review-note-${submission.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isTh
                  ? "เช่น ตรวจยอดเงินเข้าบัญชี KBank ตรงแล้ว"
                  : "e.g. Verified THB amount on KBank statement"
              }
              className="mt-1 h-9 w-full border border-[#E2E1DD] px-2.5 text-xs"
            />
          </div>

          <div className="space-y-2 pt-1">
            {!confirmPaid ? (
              <button
                type="button"
                onClick={() => setConfirmPaid(true)}
                className="h-10 w-full bg-[#244D36] font-mono-archival text-[11px] font-medium tracking-[0.1em] uppercase text-white hover:bg-[#1B3A28]"
              >
                {isTh
                  ? "ยืนยันชำระเงินแล้ว (เช็กยอดธนาคารจริงก่อน)"
                  : "MARK PAYMENT PAID (VERIFY BANK FIRST)"}
              </button>
            ) : (
              <div className="border border-[#244D36] bg-[#F1F6F3] p-3 space-y-2">
                <p className="text-xs font-medium text-[#244D36]">
                  {isTh
                    ? "ยืนยันว่าตรวจสอบยอดเงินเข้าบัญชีธนาคารจริงแล้วใช่หรือไม่? ระบบจะตัดสต็อกที่จองไว้ถาวรและเปลี่ยนสถานะเป็น PAID"
                    : "Confirm you verified the actual bank transfer receipt? This permanently consumes reserved stock and marks the order PAID."}
                </p>
                <div className="flex gap-2">
                  <form action={formAction} className="flex-1">
                    <input type="hidden" name="submission_id" value={submission.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <input type="hidden" name="review_note" value={note} />
                    <button
                      type="submit"
                      disabled={pending}
                      className="h-9 w-full bg-[#244D36] font-mono-archival text-[10px] uppercase text-white"
                    >
                      {pending
                        ? isTh
                          ? "กำลังบันทึก..."
                          : "SAVING..."
                        : isTh
                          ? "ใช่ ยืนยัน PAID"
                          : "YES, CONFIRM PAID"}
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setConfirmPaid(false)}
                    className="h-9 border border-[#595959] bg-white px-4 font-mono-archival text-[10px] uppercase"
                  >
                    {isTh ? "ยกเลิก" : "Cancel"}
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <form action={formAction}>
                <input type="hidden" name="submission_id" value={submission.id} />
                <input type="hidden" name="decision" value="needs_review" />
                <input type="hidden" name="review_note" value={note} />
                <button
                  type="submit"
                  disabled={pending}
                  className="h-9 w-full border border-[#111111] bg-white font-mono-archival text-[10px] tracking-[0.08em] uppercase hover:bg-[#F7F6F3]"
                >
                  {isTh ? "รอตรวจสอบเพิ่ม" : "Needs Review"}
                </button>
              </form>
              <form action={formAction}>
                <input type="hidden" name="submission_id" value={submission.id} />
                <input type="hidden" name="decision" value="rejected" />
                <input type="hidden" name="review_note" value={note} />
                <button
                  type="submit"
                  disabled={pending}
                  className="h-9 w-full border border-[#8F2D2D] bg-white font-mono-archival text-[10px] tracking-[0.08em] uppercase text-[#8F2D2D] hover:bg-[#8F2D2D] hover:text-white"
                >
                  {isTh ? "ปฏิเสธสลิป" : "Reject Slip"}
                </button>
              </form>
            </div>
          </div>
        </>
        )
      ) : (
        <p className="border-t border-[#E2E1DD] pt-3 font-mono-archival text-[10px] text-[#595959]">
          {isTh
            ? "โหมดอ่านอย่างเดียว — การยืนยันชำระเงินต้องใช้สิทธิ์ payments:verify"
            : "Read-only — payment verification requires payments:verify permission."}
        </p>
      )}
    </div>
  );
}

export function AdminFulfilmentForms({
  order,
  locale = "th",
}: {
  order: OrderRow;
  locale?: AdminLocale;
}) {
  const [statusState, statusAction, statusPending] = useActionState(
    updateOrderFulfilmentAction,
    initialState
  );
  const [shipState, shipAction, shipPending] = useActionState(
    addOrderShipmentAction,
    initialState
  );
  const isTh = locale === "th";

  return (
    <div className="space-y-6">
      <form action={statusAction} className="space-y-3 border border-[#E2E1DD] bg-white p-5">
        <h3 className="font-mono-archival text-xs font-semibold uppercase tracking-[0.08em]">
          {isTh
            ? "สถานะการจัดส่ง (แยกจากสถานะการชำระเงิน)"
            : "Fulfilment Status (Separate from Payment Status)"}
        </h3>
        <input type="hidden" name="order_id" value={order.id} />
        {statusState.error && <p className="text-xs text-[#8F2D2D]">{statusState.error}</p>}
        {statusState.success && <p className="text-xs text-[#244D36]">{statusState.success}</p>}
        <div className="flex gap-2">
          <select
            key={order.fulfilment_status}
            name="fulfilment_status"
            defaultValue={order.fulfilment_status}
            className="h-10 flex-1 border border-[#E2E1DD] bg-white px-3 text-xs"
          >
            <option value="unfulfilled">{isTh ? "ยังไม่จัดส่ง (Unfulfilled)" : "Unfulfilled"}</option>
            <option value="processing">{isTh ? "กำลังเตรียมจัดส่ง (Processing)" : "Processing"}</option>
            <option value="partially_fulfilled">
              {isTh ? "จัดส่งบางส่วน (Partially Fulfilled)" : "Partially Fulfilled"}
            </option>
            <option value="shipped">{isTh ? "จัดส่งแล้ว (Shipped)" : "Shipped"}</option>
            <option value="completed">{isTh ? "สำเร็จ (Completed)" : "Completed"}</option>
            <option value="cancelled">
              {isTh ? "ยกเลิก (คืนสต็อกค้างชำระอัตโนมัติ)" : "Cancelled (releases unpaid stock)"}
            </option>
          </select>
          <button
            type="submit"
            disabled={statusPending}
            className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[10px] tracking-[0.1em] uppercase text-white"
          >
            {statusPending
              ? isTh
                ? "กำลังบันทึก..."
                : "SAVING..."
              : isTh
                ? "อัปเดต"
                : "UPDATE"}
          </button>
        </div>
      </form>

      <form action={shipAction} className="space-y-3 border border-[#E2E1DD] bg-white p-5">
        <h3 className="font-mono-archival text-xs font-semibold uppercase tracking-[0.08em]">
          {isTh ? "บันทึกบริษัทขนส่งและเลขพัสดุ" : "Add Carrier & Tracking Number"}
        </h3>
        <input type="hidden" name="order_id" value={order.id} />
        {shipState.error && <p className="text-xs text-[#8F2D2D]">{shipState.error}</p>}
        {shipState.success && <p className="text-xs text-[#244D36]">{shipState.success}</p>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            name="carrier_name"
            required
            placeholder={
              isTh
                ? "ชื่อขนส่ง (เช่น Flash Express / ไปรษณีย์ไทย EMS)"
                : "Carrier (e.g. Flash Express / Thailand Post EMS)"
            }
            className="h-10 border border-[#E2E1DD] px-3 text-xs"
          />
          <input
            name="tracking_number"
            required
            placeholder={isTh ? "เลขพัสดุ (Tracking Number)" : "Tracking Number"}
            className="h-10 border border-[#E2E1DD] px-3 font-mono-archival text-xs uppercase"
          />
        </div>
        <input
          name="notes"
          placeholder={isTh ? "หมายเหตุการจัดส่ง (ไม่บังคับ)" : "Optional shipment note"}
          className="h-9 w-full border border-[#E2E1DD] px-3 text-xs"
        />
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" name="mark_as_shipped" defaultChecked />
          {isTh ? "เปลี่ยนสถานะการจัดส่งเป็น 'จัดส่งแล้ว (SHIPPED)' ด้วย" : "Also set Fulfilment Status to SHIPPED"}
        </label>
        <button
          type="submit"
          disabled={shipPending}
          className="h-10 bg-[#0A0A0A] px-5 font-mono-archival text-[10px] tracking-[0.1em] uppercase text-white hover:bg-[#222222]"
        >
          {shipPending
            ? isTh
              ? "กำลังบันทึก..."
              : "SAVING..."
            : isTh
              ? "บันทึกเลขพัสดุ"
              : "SAVE TRACKING"}
        </button>
      </form>
    </div>
  );
}
