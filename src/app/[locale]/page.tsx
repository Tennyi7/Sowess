import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ProductCard } from "@/components/ProductCard";
import { BRAND_SLOGAN, getDictionary, isLocale } from "@/lib/i18n";
import { listPublicProducts } from "@/lib/db/catalogue";
import { getStorefrontSettingsConfig } from "@/lib/db/storefront-settings";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const [products, storefront] = await Promise.all([
    listPublicProducts({}),
    getStorefrontSettingsConfig(),
  ]);
  const featured = products.slice(0, 4);

  const heroEyebrow =
    (locale === "th" ? storefront.heroEyebrowTh : storefront.heroEyebrowEn) ||
    dict.home.heroEyebrow;
  const heroTitle =
    (locale === "th" ? storefront.heroTitleTh : storefront.heroTitleEn) ||
    dict.home.heroTitle;
  const heroSubtitle =
    (locale === "th" ? storefront.heroSubtitleTh : storefront.heroSubtitleEn) ||
    dict.home.heroSubtitle;
  const heroPrimaryLabel =
    (locale === "th" ? storefront.heroPrimaryCtaLabelTh : storefront.heroPrimaryCtaLabelEn) ||
    dict.home.exploreDrop;
  const heroSecondaryLabel =
    (locale === "th" ? storefront.heroSecondaryCtaLabelTh : storefront.heroSecondaryCtaLabelEn) ||
    dict.home.shopAll;
  const heroPrimaryHref = `/${locale}${storefront.heroPrimaryCtaHref || "/collections/drop-01"}`;
  const heroSecondaryHref = `/${locale}${storefront.heroSecondaryCtaHref || "/shop"}`;

  return (
    <div>
      {/* 1. Full-Bleed Editorial Campaign Hero (Dark Anchor — Balanced Black/White) */}
      <section className="editorial-grain relative flex min-h-[76vh] sm:min-h-[82vh] items-end bg-[#0A0A0A] text-[#FAFAFA] overflow-hidden">
        {storefront.heroImageUrl ? (
          <>
            <img
              src={storefront.heroImageUrl}
              alt={heroTitle}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[#0A0A0A]"
              style={{ opacity: storefront.heroOverlayOpacity / 100 }}
              aria-hidden="true"
            />
          </>
        ) : (
          <>
            {/* Subtle architectural frame lines when no campaign image is uploaded */}
            <div
              className="pointer-events-none absolute inset-4 sm:inset-8 border border-white/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(255,255,255,0.08),transparent_55%)]"
              aria-hidden="true"
            />
          </>
        )}

        <div className="relative z-10 mx-auto w-full max-w-[1360px] px-4 pb-14 pt-28 sm:px-8 sm:pb-20 lg:px-12">
          <p className="font-mono-archival text-[11px] tracking-[0.2em] uppercase text-[#D4D4D4]">
            {heroEyebrow}
          </p>
          <h1 className="mt-4 font-display text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[-0.02em] uppercase leading-[1.05]">
            {heroTitle}
          </h1>
          <p className="mt-4 font-mono-archival text-xs sm:text-sm tracking-[0.12em] text-[#FAFAFA]/90">
            &ldquo;{BRAND_SLOGAN}&rdquo;
          </p>
          <p className="mt-2 max-w-xl text-sm sm:text-base text-[#D4D4D4] leading-relaxed">
            {heroSubtitle}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={heroPrimaryHref}
              className="inline-flex h-12 items-center justify-center bg-white px-7 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#0A0A0A] hover:bg-[#ECEBE8] transition-colors"
            >
              {heroPrimaryLabel}
            </Link>
            <Link
              href={heroSecondaryHref}
              className="inline-flex h-12 items-center justify-center border border-white/40 px-7 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:border-white hover:bg-white/10 transition-colors"
            >
              {heroSecondaryLabel}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. New Arrivals Grid (Pure White Canvas — Clean Commerce) */}
      <section className="bg-white py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
          <div className="flex items-end justify-between border-b border-[#E2E1DD] pb-4">
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[0.04em] uppercase text-[#111111]">
              {dict.home.newArrivalsTitle}
            </h2>
            <Link
              href={`/${locale}/shop`}
              className="inline-flex items-center gap-1.5 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#111111] hover:text-[#595959]"
            >
              {dict.home.viewAll}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-10">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} locale={locale} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. 50/50 Editorial Split — Ready to Ship vs. Pre-Order (Warm Off-White Canvas) */}
      <section className="bg-[#F7F6F3] py-14 sm:py-20 lg:py-24 border-y border-[#E2E1DD]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Ready to Ship Block */}
            <Link
              href={`/${locale}/collections/ready-to-ship`}
              className="group flex min-h-[340px] sm:min-h-[420px] flex-col justify-between border border-[#E2E1DD] bg-white p-8 sm:p-10 hover:border-[#111111] transition-colors"
            >
              <span className="inline-flex w-fit items-center gap-2 border border-[#111111] px-2.5 py-1 font-mono-archival text-[10px] tracking-[0.14em] uppercase text-[#111111]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
                {dict.availability.readyToShip}
              </span>
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.02em] uppercase text-[#111111]">
                  {dict.home.splitReadyTitle}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-[#595959]">
                  {dict.home.splitReadySub}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#111111] group-hover:underline underline-offset-4">
                  {dict.home.splitReadyCta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            {/* Pre-Order Block */}
            <Link
              href={`/${locale}/collections/pre-order`}
              className="group editorial-grain flex min-h-[340px] sm:min-h-[420px] flex-col justify-between bg-[#141414] p-8 sm:p-10 text-[#FAFAFA] border border-[#141414] hover:border-white/40 transition-colors"
            >
              <span className="relative z-10 inline-flex w-fit bg-white px-2.5 py-1 font-mono-archival text-[10px] font-medium tracking-[0.14em] uppercase text-[#0A0A0A]">
                {dict.availability.preOrder}
              </span>
              <div className="relative z-10">
                <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.02em] uppercase">
                  {dict.home.splitPreTitle}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A3A3A3]">
                  {dict.home.splitPreSub}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] group-hover:underline underline-offset-4">
                  {dict.home.splitPreCta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Dark Brand Manifesto / Slogan Statement Band */}
      <section className="editorial-grain bg-[#000000] py-20 sm:py-28 text-center text-[#FAFAFA]">
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-8">
          <p className="font-mono-archival text-[11px] tracking-[0.18em] uppercase text-[#A3A3A3]">
            {dict.home.statementLabel}
          </p>
          <div className="mt-8 flex justify-center">
            <BrandLogo surface="dark" size="editorial" />
          </div>
          <p className="mt-8 font-display text-2xl sm:text-4xl font-medium tracking-[0.01em] text-[#FAFAFA]">
            &ldquo;{BRAND_SLOGAN}&rdquo;
          </p>
          <p className="mt-4 font-mono-archival text-[11px] text-[#A3A3A3]">
            {dict.home.statementNote}
          </p>
        </div>
      </section>
    </div>
  );
}
