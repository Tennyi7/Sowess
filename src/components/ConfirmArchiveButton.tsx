"use client";

import React, { useState } from "react";
import { archiveProductAction } from "@/app/admin/actions";

interface ConfirmArchiveButtonProps {
  productId: string;
  productLabel: string;
}

export function ConfirmArchiveButton({ productId, productLabel }: ConfirmArchiveButtonProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="border border-[#8F2D2D] px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#8F2D2D] hover:bg-[#8F2D2D] hover:text-white transition-colors"
      >
        Archive
      </button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-label={`Confirm archiving ${productLabel}`}
      className="inline-flex items-center gap-1.5 border border-[#8F2D2D] bg-[#F9F2F2] px-2 py-1"
    >
      <span className="font-mono-archival text-[10px] uppercase text-[#8F2D2D]">Confirm?</span>
      <form action={archiveProductAction}>
        <input type="hidden" name="product_id" value={productId} />
        <button
          type="submit"
          className="bg-[#8F2D2D] px-2 py-1 font-mono-archival text-[10px] uppercase text-white hover:bg-[#6E1F1F]"
        >
          Yes, Archive
        </button>
      </form>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="border border-[#595959] bg-white px-2 py-1 font-mono-archival text-[10px] uppercase text-[#111111]"
      >
        Cancel
      </button>
    </div>
  );
}
