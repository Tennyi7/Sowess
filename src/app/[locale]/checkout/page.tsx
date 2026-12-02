import React from "react";
import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/CheckoutClient";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { listCustomerAddresses } from "@/lib/db/customers";
import { isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const customer = await getCurrentCustomer();
  const addresses = customer ? await listCustomerAddresses(customer.id) : [];

  return (
    <CheckoutClient
      locale={locale}
      signedInCustomer={
        customer
          ? {
              email: customer.email,
              fullName: customer.fullName,
              phone: customer.phone,
            }
          : null
      }
      savedAddresses={addresses}
    />
  );
}
