import React from "react";
import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/CheckoutClient";
import { isLocale } from "@/lib/i18n";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <CheckoutClient locale={locale} />;
}
