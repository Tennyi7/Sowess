import React from "react";
import { notFound } from "next/navigation";
import { CustomerResetPasswordClient } from "@/components/CustomerResetPasswordClient";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CustomerResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { token } = await searchParams;

  return <CustomerResetPasswordClient locale={locale} token={token ?? ""} />;
}
