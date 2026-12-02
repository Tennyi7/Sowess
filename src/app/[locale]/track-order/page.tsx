import React from "react";
import { notFound } from "next/navigation";
import { TrackOrderClient } from "@/components/TrackOrderClient";
import { isLocale } from "@/lib/i18n";

export default async function TrackOrderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <TrackOrderClient locale={locale} />;
}
