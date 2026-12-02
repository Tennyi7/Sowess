import React from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";

const VALID_POLICIES = ["privacy", "terms", "shipping", "preorder", "returns"] as const;
type PolicySlug = (typeof VALID_POLICIES)[number];

export default async function PolicyPlaceholderPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !VALID_POLICIES.includes(slug as PolicySlug)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const titles: Record<PolicySlug, string> = {
    privacy: dict.footer.privacy,
    terms: dict.footer.terms,
    shipping: dict.footer.shipping,
    preorder: dict.footer.preOrderPolicy,
    returns: dict.footer.returns,
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8 sm:py-20">
      <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
        SOWESS BKK — POLICY DRAFT
      </p>
      <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em] text-[#111111]">
        {titles[slug as PolicySlug]}
      </h1>
      <div className="mt-8 border border-[#111111] bg-[#F7F6F3] p-6 text-sm leading-relaxed text-[#111111]">
        {dict.policyPlaceholderNotice}
      </div>
    </div>
  );
}
