"use client";

import React, { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteProductPermanentlyAction, type ActionState } from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n-shared";

interface ConfirmDeleteProductButtonProps {
  productId: string;
  productLabel: string;
  locale?: AdminLocale;
}

const initialState: ActionState = {};

export function ConfirmDeleteProductButton({
  productId,
  productLabel,
  locale = "th",
}: ConfirmDeleteProductButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, pending] = useActionState(
    deleteProductPermanentlyAction,
    initialState
  );
  const isTh = locale === "th";

  useEffect(() => {
    if (state.success) {
      setConfirming(false);
      router.refresh();
    }
  }, [state.success, router]);

  if (!confirming) {
    return (
      <div className="inline-flex flex-col items-end">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="border border-[#8F2D2D] bg-[#8F2D2D] px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.08em] uppercase text-white hover:bg-[#6E1F1F] transition-colors"
        >
          {isTh ? "ลบถาวร" : "Delete"}
        </button>
        {state.error && (
          <span role="alert" className="mt-1 max-w-[220px] text-right text-[10px] text-[#8F2D2D]">
            {state.error}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <div
        role="alertdialog"
        aria-label={
          isTh
            ? `ยืนยันการลบสินค้าถาวร ${productLabel}`
            : `Confirm permanent deletion of ${productLabel}`
        }
        className="inline-flex flex-wrap items-center justify-end gap-1.5 border border-[#8F2D2D] bg-[#F9F2F2] px-2 py-1"
      >
        <span className="font-mono-archival text-[10px] font-medium text-[#8F2D2D]">
          {isTh ? "ลบถาวร (กู้คืนไม่ได้)?" : "Delete permanently?"}
        </span>
        <form action={formAction}>
          <input type="hidden" name="product_id" value={productId} />
          <button
            type="submit"
            disabled={pending}
            className="bg-[#8F2D2D] px-2 py-1 font-mono-archival text-[10px] uppercase text-white hover:bg-[#6E1F1F] disabled:opacity-50"
          >
            {pending
              ? isTh
                ? "กำลังลบ..."
                : "Deleting..."
              : isTh
                ? "ใช่ ลบเลย"
                : "Yes, Delete"}
          </button>
        </form>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="border border-[#595959] bg-white px-2 py-1 font-mono-archival text-[10px] uppercase text-[#111111] disabled:opacity-50"
        >
          {isTh ? "ยกเลิก" : "Cancel"}
        </button>
      </div>
      {state.error && (
        <span role="alert" className="max-w-[260px] text-right text-[10px] text-[#8F2D2D]">
          {state.error}
        </span>
      )}
    </div>
  );
}
