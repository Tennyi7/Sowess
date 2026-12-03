"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { switchLocalePath, type Locale } from "@/lib/i18n";

function LocaleSwitchLinksInner({
  locale,
  variant = "light",
  onNavigate,
}: {
  locale: Locale;
  variant?: "light" | "dark";
  onNavigate?: () => void;
}) {
  const pathname = usePathname() || `/${locale}`;
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const suffix = qs ? `?${qs}` : "";

  const thHref = `${switchLocalePath(pathname, "th")}${suffix}`;
  const enHref = `${switchLocalePath(pathname, "en")}${suffix}`;

  const activeCls =
    variant === "dark"
      ? "text-white font-semibold underline underline-offset-4"
      : "text-[#111111] font-semibold underline underline-offset-4";
  const idleCls =
    variant === "dark"
      ? "text-[#A3A3A3] hover:text-white"
      : "text-[#8C8C8C] hover:text-[#111111]";
  const sepCls = variant === "dark" ? "text-white/25" : "text-[#E2E1DD]";

  return (
    <>
      <Link href={thHref} onClick={onNavigate} className={`px-1 py-1 ${locale === "th" ? activeCls : idleCls}`}>
        TH
      </Link>
      <span className={sepCls}>/</span>
      <Link href={enHref} onClick={onNavigate} className={`px-1 py-1 ${locale === "en" ? activeCls : idleCls}`}>
        EN
      </Link>
    </>
  );
}

export function LocaleSwitchLinks({
  locale,
  variant = "light",
  onNavigate,
}: {
  locale: Locale;
  variant?: "light" | "dark";
  onNavigate?: () => void;
}) {
  return (
    <Suspense
      fallback={
        <>
          <Link href="/th" className="px-1 py-1">
            TH
          </Link>
          <span>/</span>
          <Link href="/en" className="px-1 py-1">
            EN
          </Link>
        </>
      }
    >
      <LocaleSwitchLinksInner locale={locale} variant={variant} onNavigate={onNavigate} />
    </Suspense>
  );
}
