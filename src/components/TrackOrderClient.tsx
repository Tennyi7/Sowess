"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { getDictionary, type Locale } from "@/lib/i18n";

export function TrackOrderClient({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const router = useRouter();
  const [orderRef, setOrderRef] = useState("");
  const [token, setToken] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedRef = orderRef.trim().toUpperCase();
    const cleanedToken = token.trim();
    if (!cleanedRef || !cleanedToken) return;
    router.push(
      `/${locale}/order/${encodeURIComponent(cleanedRef)}?token=${encodeURIComponent(cleanedToken)}`
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
      <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
        SOWESS BKK — GUEST ORDER LOOKUP
      </p>
      <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em]">
        {dict.order.trackTitle}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-[#595959]">{dict.order.trackSubtitle}</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4 border border-[#E2E1DD] bg-white p-6">
        <div>
          <label
            htmlFor="track-order-ref"
            className="block font-mono-archival text-[11px] uppercase text-[#595959]"
          >
            {dict.order.orderRefLabel}
          </label>
          <input
            id="track-order-ref"
            required
            value={orderRef}
            onChange={(e) => setOrderRef(e.target.value)}
            placeholder={dict.order.orderRefPlaceholder}
            className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 font-mono-archival text-sm uppercase focus:border-[#111111] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="track-order-token"
            className="block font-mono-archival text-[11px] uppercase text-[#595959]"
          >
            {dict.order.tokenLabel}
          </label>
          <input
            id="track-order-token"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={dict.order.tokenPlaceholder}
            className="mt-1.5 h-11 w-full border border-[#E2E1DD] px-3 font-mono-archival text-xs focus:border-[#111111] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-12 w-full bg-[#0A0A0A] font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
        >
          {dict.order.trackSubmit}
        </button>
      </form>
    </div>
  );
}
