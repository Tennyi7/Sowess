import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminShippingSettingsForm } from "@/components/AdminShippingSettingsForm";
import { AdminPaymentSettingsForm } from "@/components/AdminPaymentSettingsForm";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { getStoreCheckoutConfig } from "@/lib/db/orders";
import { getPaymentInstructionsConfig } from "@/lib/db/payments";
import { satangToThbString } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (!admin.permissions.includes("settings:payment_write")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          403 Forbidden — Only an Owner Admin can modify store payment &amp; shipping settings.
        </div>
      </AdminShell>
    );
  }

  const [config, paymentConfig] = await Promise.all([
    getStoreCheckoutConfig(),
    getPaymentInstructionsConfig(),
  ]);

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E1DD] pb-4">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            Store Settings
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            Configure flat shipping fee and owner-provided Bank Transfer / PromptPay QR instructions
            without editing source code.
          </p>
        </div>

        <AdminPaymentSettingsForm config={paymentConfig} />

        <AdminShippingSettingsForm
          currentThb={satangToThbString(config.shippingFlatRateSatang)}
          configured={config.shippingConfigured}
        />

        <div className="border border-[#E2E1DD] bg-white p-6 max-w-lg space-y-2 text-xs">
          <h2 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.1em]">
            Confirmed Business Rules (Phase 0 Decisions)
          </h2>
          <p className="text-[#595959]">
            • Unpaid Ready-to-Ship Stock Reservation (D-03):{" "}
            <strong className="text-[#111111]">{config.reservationTtlMinutes} minutes (2 hours)</strong>
          </p>
          <p className="text-[#595959]">
            • Mixed Cart Policy (D-04):{" "}
            <strong className="text-[#111111]">Ship together when pre-order items are ready</strong>
          </p>
          <p className="text-[#595959]">
            • Customer Accounts (D-05 Revised):{" "}
            <strong className="text-[#111111]">
              Optional Customer Membership active (0 THB, Option A 15-min admin reset link) alongside Guest Checkout
            </strong>
          </p>
        </div>
      </div>
    </AdminShell>
  );
}
