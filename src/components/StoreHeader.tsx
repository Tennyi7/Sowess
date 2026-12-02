"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useCart } from "@/components/CartContext";
import { getDictionary, switchLocalePath, type Locale } from "@/lib/i18n";

interface StoreHeaderProps {
  locale: Locale;
  customerName?: string | null;
}

export function StoreHeader({ locale, customerName = null }: StoreHeaderProps) {
  const dict = getDictionary(locale);
  const { totalCount, openDrawer } = useCart();
  const pathname = usePathname() || `/${locale}`;
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const otherLocale: Locale = locale === "th" ? "en" : "th";
  const switchedHref = switchLocalePath(pathname, otherLocale);

  const navLinks = [
    { href: `/${locale}/shop`, label: dict.nav.shop },
    { href: `/${locale}/collections/ready-to-ship`, label: dict.nav.readyToShip },
    { href: `/${locale}/collections/pre-order`, label: dict.nav.preOrder },
  ];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      router.push(`/${locale}/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(`/${locale}/shop`);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E1DD] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 sm:h-16 max-w-[1360px] items-center justify-between px-4 sm:px-8 lg:px-12">
        {/* Left: Mobile Menu Button + Desktop Navigation */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={dict.nav.menu}
            className="inline-flex h-11 w-11 items-center justify-center -ml-2 text-[#111111] lg:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.6} />
          </button>

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-mono-archival text-[11px] font-medium tracking-[0.12em] uppercase text-[#111111] hover:text-[#595959] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Center: Official Brand Logo Slot */}
        <Link
          href={`/${locale}`}
          aria-label="SOWESS BKK Home"
          className="flex items-center justify-center"
        >
          <BrandLogo surface="light" size="header" />
        </Link>

        {/* Right: Search, Language Switcher, Phase 2 Bag Indicator */}
        <div className="flex items-center gap-1 sm:gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={dict.nav.search}
            className="inline-flex h-11 w-11 items-center justify-center text-[#111111] hover:text-[#595959] transition-colors"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </button>

          <div
            className="hidden sm:inline-flex items-center gap-1 font-mono-archival text-[11px] tracking-[0.12em]"
            aria-label="Language Switcher"
          >
            <Link
              href={locale === "th" ? pathname : switchedHref}
              className={`px-1.5 py-1 ${
                locale === "th"
                  ? "text-[#111111] font-semibold underline underline-offset-4"
                  : "text-[#8C8C8C] hover:text-[#111111]"
              }`}
            >
              TH
            </Link>
            <span className="text-[#E2E1DD]">/</span>
            <Link
              href={locale === "en" ? pathname : switchedHref}
              className={`px-1.5 py-1 ${
                locale === "en"
                  ? "text-[#111111] font-semibold underline underline-offset-4"
                  : "text-[#8C8C8C] hover:text-[#111111]"
              }`}
            >
              EN
            </Link>
          </div>

          <Link
            href={customerName ? `/${locale}/account` : `/${locale}/account/login`}
            aria-label={customerName ? dict.nav.account : dict.nav.signIn}
            className="hidden sm:inline-flex h-11 items-center gap-1.5 px-1.5 text-[#111111] hover:text-[#595959] transition-colors"
          >
            <User className="h-[17px] w-[17px]" strokeWidth={1.6} />
            <span className="font-mono-archival text-[11px] tracking-[0.1em] uppercase max-w-[96px] truncate">
              {customerName ? dict.nav.account : dict.nav.signIn}
            </span>
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={dict.cart.title}
            className="inline-flex h-11 items-center gap-1.5 px-2 text-[#111111] hover:text-[#595959] transition-colors"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span className="font-mono-archival text-[11px] tracking-[0.12em]">
              <span className="hidden sm:inline">{dict.nav.bag} </span>({totalCount})
            </span>
          </button>
        </div>
      </div>

      {/* Minimal Search Bar Overlay */}
      {searchOpen && (
        <div className="border-t border-[#E2E1DD] bg-white">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto flex max-w-[1360px] items-center gap-3 px-4 py-3 sm:px-8 lg:px-12"
          >
            <Search className="h-4 w-4 text-[#595959] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.shop.searchPlaceholder}
              autoFocus
              className="w-full bg-transparent text-sm text-[#111111] placeholder:text-[#8C8C8C] focus:outline-none"
            />
            <button
              type="submit"
              className="bg-[#0A0A0A] px-4 py-2 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
            >
              {dict.nav.search}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label={dict.nav.close}
              className="inline-flex h-10 w-10 items-center justify-center text-[#595959] hover:text-[#111111]"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative flex h-full w-[82%] max-w-xs flex-col justify-between bg-white p-6">
            <div>
              <div className="flex items-center justify-between border-b border-[#E2E1DD] pb-4">
                <BrandLogo surface="light" size="header" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={dict.nav.close}
                  className="inline-flex h-11 w-11 items-center justify-center -mr-2 text-[#111111]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-1">
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="py-3 font-display text-base font-medium tracking-[0.06em] uppercase text-[#111111] border-b border-[#F2F1ED]"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href={customerName ? `/${locale}/account` : `/${locale}/account/login`}
                  onClick={() => setMobileOpen(false)}
                  className="py-3 font-display text-base font-medium tracking-[0.06em] uppercase text-[#111111] border-b border-[#F2F1ED]"
                >
                  {customerName ? dict.nav.account : dict.nav.signIn}
                </Link>
                <Link
                  href={`/${locale}/track-order`}
                  onClick={() => setMobileOpen(false)}
                  className="py-3 font-display text-base font-medium tracking-[0.06em] uppercase text-[#111111] border-b border-[#F2F1ED]"
                >
                  {dict.cart.trackOrder}
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="py-3 font-mono-archival text-xs tracking-[0.12em] uppercase text-[#595959]"
                >
                  {dict.nav.admin}
                </Link>
              </nav>
            </div>

            <div className="border-t border-[#E2E1DD] pt-4 flex items-center justify-between">
              <span className="font-mono-archival text-[11px] tracking-[0.12em] text-[#595959]">
                {dict.footer.languageLabel}
              </span>
              <div className="flex items-center gap-3 font-mono-archival text-xs">
                <Link
                  href={switchLocalePath(pathname, "th")}
                  onClick={() => setMobileOpen(false)}
                  className={locale === "th" ? "font-bold underline" : "text-[#8C8C8C]"}
                >
                  TH
                </Link>
                <span className="text-[#E2E1DD]">/</span>
                <Link
                  href={switchLocalePath(pathname, "en")}
                  onClick={() => setMobileOpen(false)}
                  className={locale === "en" ? "font-bold underline" : "text-[#8C8C8C]"}
                >
                  EN
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
