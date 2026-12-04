"use client";

import React from "react";

export function ShopSortSelect({
  defaultValue,
  ariaLabel,
  options,
}: {
  defaultValue: string;
  ariaLabel: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      name="sort"
      defaultValue={defaultValue}
      aria-label={ariaLabel}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="h-10 flex-1 sm:flex-none border border-[#E2E1DD] bg-white px-3 font-mono-archival text-[11px] tracking-[0.06em] uppercase text-[#111111]"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
