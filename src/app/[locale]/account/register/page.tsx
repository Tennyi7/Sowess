import React from "react";
import { notFound, redirect } from "next/navigation";
import { CustomerAuthForm } from "@/components/CustomerAuthForm";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CustomerRegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next } = await searchParams;

  const customer = await getCurrentCustomer();
  if (customer) {
    redirect(`/${locale}/account`);
  }

  return <CustomerAuthForm mode="register" locale={locale} nextPath={next} />;
}
