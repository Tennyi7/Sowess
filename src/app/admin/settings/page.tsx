import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminShippingSettingsForm } from "@/components/AdminShippingSettingsForm";
import { AdminPaymentSettingsForm } from "@/components/AdminPaymentSettingsForm";
import { AdminStorefrontSettingsForm } from "@/components/AdminStorefrontSettingsForm";
import { getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin, hasAnyAdminUser } from "@/lib/auth/admin-auth";
import { getStoreCheckoutConfig } from "@/lib/db/orders";
import { getPaymentInstructionsConfig } from "@/lib/db/payments";
import { getStorefrontSettingsConfig } from "@/lib/db/storefront-settings";
import { satangToThbString } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const exists = await hasAnyAdminUser();
  if (!exists) redirect("/admin/setup");
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const locale = await getAdminLocale();

  if (!admin.permissions.includes("settings:payment_write")) {
    return (
      <AdminShell>
        <div className="border border-[#8F2D2D] bg-[#F9F2F2] p-6 text-sm text-[#8F2D2D]">
          {tAdmin(
            locale,
            "403 ไม่มีสิทธิ์เข้าถึง — เฉพาะเจ้าของร้าน (Owner) ที่มีสิทธิ์ settings:payment_write เท่านั้นที่แก้ไขการตั้งค่าการชำระเงินและค่าส่งได้",
            "403 Forbidden — Only an Owner Admin can modify store payment & shipping settings."
          )}
        </div>
      </AdminShell>
    );
  }

  const [config, paymentConfig, storefrontConfig] = await Promise.all([
    getStoreCheckoutConfig(),
    getPaymentInstructionsConfig(),
    getStorefrontSettingsConfig(),
  ]);

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E1DD] pb-4">
          <h1 className="font-display text-2xl font-semibold uppercase tracking-[0.02em]">
            {tAdmin(locale, "ตั้งค่าร้านค้า", "Store Settings")}
          </h1>
          <p className="mt-1 text-xs text-[#595959]">
            {tAdmin(
              locale,
              "ตั้งค่าหน้าแรก (Hero Banner), ช่องทางโซเชียล, บัญชีรับชำระเงิน / PromptPay QR และค่าจัดส่งของร้านโดยไม่ต้องแก้ไขโค้ด",
              "Configure homepage Hero Banner, social links, Bank Transfer / PromptPay QR instructions, and flat shipping fee without editing code."
            )}
          </p>
        </div>

        <AdminStorefrontSettingsForm config={storefrontConfig} locale={locale} />

        <AdminPaymentSettingsForm config={paymentConfig} locale={locale} />

        <AdminShippingSettingsForm
          currentThb={satangToThbString(config.shippingFlatRateSatang)}
          configured={config.shippingConfigured}
          locale={locale}
        />

        <div className="border border-[#E2E1DD] bg-white p-6 max-w-lg space-y-2 text-xs">
          <h2 className="font-mono-archival text-[11px] font-semibold uppercase tracking-[0.08em]">
            {tAdmin(locale, "กติการ้านค้าที่ยืนยันแล้ว", "Confirmed Business Rules")}
          </h2>
          <p className="text-[#595959]">
            • {tAdmin(locale, "เวลาจองสต็อกพร้อมส่งค้างชำระ (D-03): ", "Unpaid Ready-to-Ship Stock Reservation (D-03): ")}
            <strong className="text-[#111111]">
              {tAdmin(locale, `${config.reservationTtlMinutes} นาที (2 ชั่วโมง)`, `${config.reservationTtlMinutes} minutes (2 hours)`)}
            </strong>
          </p>
          <p className="text-[#595959]">
            • {tAdmin(locale, "กติกาตะกร้าผสม (D-04): ", "Mixed Cart Policy (D-04): ")}
            <strong className="text-[#111111]">
              {tAdmin(
                locale,
                "จัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง",
                "Ship together when pre-order items are ready"
              )}
            </strong>
          </p>
          <p className="text-[#595959]">
            • {tAdmin(locale, "ระบบสมาชิก (D-05): ", "Customer Accounts (D-05 Revised): ")}
            <strong className="text-[#111111]">
              {tAdmin(
                locale,
                "เปิดใช้งานระบบสมาชิก (0 บาท, รีเซ็ตรหัส 15 นาทีโดยแอดมิน) ควบคู่กับ Guest Checkout",
                "Optional Customer Membership active (0 THB, Option A 15-min admin reset link) alongside Guest Checkout"
              )}
            </strong>
          </p>
        </div>
      </div>
    </AdminShell>
  );
}
