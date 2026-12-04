import React from "react";
import { notFound } from "next/navigation";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { CartProvider } from "@/components/CartContext";
import { HtmlLangSync } from "@/components/HtmlLangSync";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { getStorefrontSettingsConfig } from "@/lib/db/storefront-settings";
import { getDictionary, isLocale } from "@/lib/i18n";
import { isStagingBannerEnabled } from "@/lib/runtime-config";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  const dict = getDictionary(locale);
  const [customer, storefront] = await Promise.all([
    getCurrentCustomer(),
    getStorefrontSettingsConfig(),
  ]);
  const showStagingBanner = isStagingBannerEnabled();

  return (
    <CartProvider locale={locale}>
      <HtmlLangSync locale={locale} />
      <div lang={locale} className="flex min-h-screen flex-col bg-white text-[#111111]">
        {/* Toggleable staging preview banner (controlled by SHOW_STAGING_BANNER env flag) */}
        {showStagingBanner && (
          <div className="bg-[#0A0A0A] px-4 py-2 text-center font-mono-archival text-[10px] sm:text-[11px] tracking-[0.06em] text-[#FAFAFA]/85">
            {dict.checkout.stagingNotice}
          </div>
        )}
        <StoreHeader locale={locale} customerName={customer?.fullName ?? null} />
        <main className="flex-1">{children}</main>
        <StoreFooter locale={locale} storefront={storefront} />
      </div>
    </CartProvider>
  );
}
