import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import { listCustomerOrders } from "@/lib/db/customers";
import { getDictionary, isLocale } from "@/lib/i18n";
import { formatThb } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const customer = await getCurrentCustomer();
  if (!customer) {
    redirect(`/${locale}/account/login?next=${encodeURIComponent(`/${locale}/account/orders`)}`);
  }

  const orders = await listCustomerOrders(customer.id);
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E1DD] pb-6">
        <div>
          <p className="font-mono-archival text-[10px] tracking-[0.16em] uppercase text-[#595959]">
            {customer.email}
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em]">
            {dict.account.ordersHeading}
          </h1>
        </div>
        <Link
          href={`/${locale}/account`}
          className="font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#595959] hover:text-[#111111]"
        >
          &larr; {dict.account.backToAccount}
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="mt-10 border border-[#E2E1DD] bg-[#F7F6F3] p-10 text-center">
          <p className="text-sm text-[#595959]">{dict.account.noOrders}</p>
          <Link
            href={`/${locale}/shop`}
            className="mt-5 inline-flex h-11 items-center bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA]"
          >
            {dict.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="border border-[#E2E1DD] bg-white p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono-archival text-xs font-semibold text-[#111111]">
                    {order.order_ref}
                  </span>
                  <span className="font-mono-archival text-[10px] text-[#595959]">
                    {formatBangkokDateTime(order.created_at)}
                  </span>
                </div>
                <p className="text-xs text-[#595959]">
                  {order.items
                    .map(
                      (i) =>
                        `${locale === "th" ? i.product_title_th : i.product_title_en} × ${i.quantity}`
                    )
                    .join(" · ")}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 font-mono-archival text-[10px] uppercase">
                  <span className="border border-[#E2E1DD] bg-[#F7F6F3] px-2 py-0.5 text-[#111111]">
                    {dict.order.paymentStatusLabel}:{" "}
                    {dict.order.paymentStatuses[order.payment_status] ?? order.payment_status}
                  </span>
                  <span className="border border-[#E2E1DD] bg-[#F7F6F3] px-2 py-0.5 text-[#111111]">
                    {dict.order.fulfilmentStatusLabel}:{" "}
                    {dict.order.fulfilmentStatuses[order.fulfilment_status] ??
                      order.fulfilment_status}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <p className="tabular-price text-base font-semibold text-[#111111]">
                  {formatThb(order.grand_total_satang)}
                </p>
                <Link
                  href={`/${locale}/account/orders/${encodeURIComponent(order.order_ref)}`}
                  className="inline-flex h-10 items-center bg-[#0A0A0A] px-4 font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
                >
                  {dict.account.viewOrderDetail}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
