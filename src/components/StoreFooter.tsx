import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { LocaleSwitchLinks } from "@/components/LocaleSwitchLinks";
import { BRAND_SLOGAN, getDictionary, type Locale } from "@/lib/i18n";
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettingsConfig,
} from "@/lib/db/storefront-settings";

interface StoreFooterProps {
  locale: Locale;
  storefront?: StorefrontSettingsConfig;
}

export function StoreFooter({ locale, storefront = DEFAULT_STOREFRONT_SETTINGS }: StoreFooterProps) {
  const dict = getDictionary(locale);
  const socialItems: Array<{ code: string; label: string; href: string; external: boolean }> = [];
  if (storefront.instagramUrl) {
    socialItems.push({
      code: "IG",
      label: storefront.instagramHandle || "Instagram",
      href: storefront.instagramUrl,
      external: true,
    });
  }
  if (storefront.lineUrl) {
    socialItems.push({
      code: "LINE",
      label: storefront.lineHandle || "LINE OA",
      href: storefront.lineUrl,
      external: true,
    });
  }
  if (storefront.tiktokUrl) {
    socialItems.push({
      code: "TIKTOK",
      label: storefront.tiktokHandle || "TikTok",
      href: storefront.tiktokUrl,
      external: true,
    });
  }
  if (storefront.facebookUrl) {
    socialItems.push({
      code: "FB",
      label: storefront.facebookHandle || "Facebook",
      href: storefront.facebookUrl,
      external: true,
    });
  }
  if (storefront.contactEmail) {
    socialItems.push({
      code: "MAIL",
      label: storefront.contactEmail,
      href: `mailto:${storefront.contactEmail}`,
      external: false,
    });
  }

  return (
    <footer className="editorial-grain bg-[#0A0A0A] text-[#FAFAFA] border-t border-white/10">
      <div className="relative mx-auto max-w-[1360px] px-4 py-14 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <BrandLogo surface="dark" size="footer" />
            <p className="font-mono-archival text-xs tracking-[0.08em] text-[#A3A3A3]">
              &ldquo;{BRAND_SLOGAN}&rdquo;
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#A3A3A3] mb-4">
              {dict.footer.shopHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAFAFA]/85">
              <li>
                <Link href={`/${locale}/shop`} className="hover:text-white transition-colors">
                  {dict.nav.shop}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/collections/ready-to-ship`}
                  className="hover:text-white transition-colors"
                >
                  {dict.nav.readyToShip}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/collections/pre-order`}
                  className="hover:text-white transition-colors"
                >
                  {dict.nav.preOrder}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/account`}
                  className="hover:text-white transition-colors"
                >
                  {dict.nav.account}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/track-order`}
                  className="hover:text-white transition-colors"
                >
                  {dict.cart.trackOrder}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-[#A3A3A3] hover:text-white transition-colors">
                  {dict.nav.admin}
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#A3A3A3] mb-4">
              {dict.footer.policiesHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FAFAFA]/85">
              <li>
                <Link
                  href={`/${locale}/policies/privacy`}
                  className="hover:text-white transition-colors"
                >
                  {dict.footer.privacy}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/policies/terms`}
                  className="hover:text-white transition-colors"
                >
                  {dict.footer.terms}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/policies/shipping`}
                  className="hover:text-white transition-colors"
                >
                  {dict.footer.shipping}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/policies/preorder`}
                  className="hover:text-white transition-colors"
                >
                  {dict.footer.preOrderPolicy}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/policies/returns`}
                  className="hover:text-white transition-colors"
                >
                  {dict.footer.returns}
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h3 className="font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#A3A3A3] mb-4">
              {dict.footer.connectHeading}
            </h3>
            {socialItems.length === 0 ? (
              <p className="text-xs text-[#A3A3A3]">{dict.footer.socialPlaceholder}</p>
            ) : (
              <ul className="space-y-2.5 text-sm text-[#FAFAFA]/85">
                {socialItems.map((item) => (
                  <li key={`${item.code}-${item.href}`}>
                    <a
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className="inline-flex items-center gap-2 hover:text-white transition-colors"
                    >
                      <span className="font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#A3A3A3]">
                        {item.code}
                      </span>
                      <span>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono-archival text-[11px] tracking-[0.08em] text-[#A3A3A3]">
            {dict.footer.rights}
          </p>
          <div className="flex items-center gap-2 font-mono-archival text-[11px] tracking-[0.12em]">
            <span className="text-[#A3A3A3]">{dict.footer.languageLabel}:</span>
            <LocaleSwitchLinks locale={locale} variant="dark" />
          </div>
        </div>
      </div>
    </footer>
  );
}
