import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { customerLogoutAction } from "@/app/[locale]/account/actions";
import { CustomerAccountClient } from "@/components/CustomerAccountClient";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import {
  getCustomerProfile,
  listCustomerAddresses,
  listCustomerOrders,
} from "@/lib/db/customers";
import { getDictionary, isLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const customer = await getCurrentCustomer();
  if (!customer) {
    redirect(`/${locale}/account/login`);
  }

  const [profile, addresses, orders] = await Promise.all([
    getCustomerProfile(customer.id),
    listCustomerAddresses(customer.id),
    listCustomerOrders(customer.id),
  ]);

  if (!profile) {
    redirect(`/${locale}/account/login`);
  }

  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E1DD] pb-6">
        <div>
          <p className="font-mono-archival text-[10px] tracking-[0.16em] uppercase text-[#595959]">
            {profile.email}
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em]">
            {dict.account.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/${locale}/account/orders`}
            className="inline-flex h-10 items-center border border-[#111111] bg-[#0A0A0A] px-4 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
          >
            {dict.account.ordersTab} ({orders.length})
          </Link>
          <form action={customerLogoutAction.bind(null, locale)}>
            <button
              type="submit"
              className="h-10 border border-[#E2E1DD] bg-white px-4 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#111111] hover:border-[#111111]"
            >
              {dict.account.signOutBtn}
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8">
        <CustomerAccountClient locale={locale} profile={profile} addresses={addresses} />
      </div>
    </div>
  );
}
