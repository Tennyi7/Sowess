import React from "react";
import Link from "next/link";
import { adminLogoutAction, setAdminLocaleAction } from "@/app/admin/actions";
import { HtmlLangSync } from "@/components/HtmlLangSync";
import { formatAdminRoleLabel, getAdminLocale, tAdmin } from "@/lib/admin-i18n";
import { getCurrentAdmin } from "@/lib/auth/admin-auth";

export async function AdminShell({ children }: { children: React.ReactNode }) {
  const [admin, locale] = await Promise.all([getCurrentAdmin(), getAdminLocale()]);

  const navLabels = {
    overview: tAdmin(locale, "ภาพรวม", "Overview"),
    products: tAdmin(locale, "สินค้า", "Products"),
    orders: tAdmin(locale, "คำสั่งซื้อ", "Orders"),
    settings: tAdmin(locale, "ตั้งค่าร้าน", "Settings"),
    users: tAdmin(locale, "ผู้ดูแลระบบ", "Users"),
    customers: tAdmin(locale, "สมาชิก", "Customers"),
    storefront: tAdmin(locale, "ดูหน้าร้าน", "Storefront"),
    signOut: tAdmin(locale, "ออกจากระบบ", "Sign Out"),
  };

  return (
    <div lang={locale} className="min-h-screen bg-[#F7F6F3] text-[#111111]">
      <HtmlLangSync locale={locale} />
      <header className="border-b border-[#E2E1DD] bg-[#0A0A0A] text-[#FAFAFA]">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/admin"
              className="font-display text-sm font-bold tracking-[0.2em] uppercase shrink-0"
            >
              SOWESS BKK <span className="font-mono-archival text-[10px] text-[#A3A3A3]">ADMIN</span>
            </Link>
            {admin && (
              <nav className="hidden sm:flex items-center gap-5 font-mono-archival text-[11px] tracking-[0.08em] uppercase">
                <Link href="/admin" className="text-[#FAFAFA]/85 hover:text-white">
                  {navLabels.overview}
                </Link>
                {admin.permissions.includes("products:write") && (
                  <Link href="/admin/products" className="text-[#FAFAFA]/85 hover:text-white">
                    {navLabels.products}
                  </Link>
                )}
                {admin.permissions.includes("orders:read") && (
                  <Link href="/admin/orders" className="text-[#FAFAFA]/85 hover:text-white">
                    {navLabels.orders}
                  </Link>
                )}
                {admin.permissions.includes("settings:payment_write") && (
                  <Link href="/admin/settings" className="text-[#FAFAFA]/85 hover:text-white">
                    {navLabels.settings}
                  </Link>
                )}
                {admin.permissions.includes("admins:manage") && (
                  <>
                    <Link href="/admin/users" className="text-[#FAFAFA]/85 hover:text-white">
                      {navLabels.users}
                    </Link>
                    <Link href="/admin/customers" className="text-[#FAFAFA]/85 hover:text-white">
                      {navLabels.customers}
                    </Link>
                  </>
                )}
                <Link href={`/${locale}`} className="text-[#A3A3A3] hover:text-white">
                  {navLabels.storefront}
                </Link>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Admin TH / EN Language Toggle */}
            <div
              className="inline-flex items-center border border-white/25 font-mono-archival text-[10px]"
              aria-label="Admin Language Switcher"
            >
              <form action={setAdminLocaleAction}>
                <input type="hidden" name="locale" value="th" />
                <button
                  type="submit"
                  className={`px-2 py-1 transition-colors ${
                    locale === "th"
                      ? "bg-white text-[#0A0A0A] font-semibold"
                      : "text-[#A3A3A3] hover:text-white"
                  }`}
                >
                  TH
                </button>
              </form>
              <form action={setAdminLocaleAction}>
                <input type="hidden" name="locale" value="en" />
                <button
                  type="submit"
                  className={`px-2 py-1 transition-colors ${
                    locale === "en"
                      ? "bg-white text-[#0A0A0A] font-semibold"
                      : "text-[#A3A3A3] hover:text-white"
                  }`}
                >
                  EN
                </button>
              </form>
            </div>

            {admin && (
              <>
                <span className="hidden lg:inline font-mono-archival text-[11px] text-[#A3A3A3]">
                  {admin.displayName} ({formatAdminRoleLabel(locale, admin.roleCode)})
                </span>
                <form action={adminLogoutAction}>
                  <button
                    type="submit"
                    className="border border-white/30 px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#FAFAFA] hover:bg-white hover:text-[#0A0A0A] transition-colors"
                  >
                    {navLabels.signOut}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </header>

      {admin && (
        <nav
          aria-label="Admin Mobile Navigation"
          className="sm:hidden border-b border-[#E2E1DD] bg-[#141414] text-[#FAFAFA] overflow-x-auto"
        >
          <div className="flex items-center gap-4 px-4 py-2.5 font-mono-archival text-[10px] tracking-[0.1em] uppercase whitespace-nowrap">
            <Link href="/admin" className="text-[#FAFAFA]/85 hover:text-white">
              {navLabels.overview}
            </Link>
            {admin.permissions.includes("products:write") && (
              <Link href="/admin/products" className="text-[#FAFAFA]/85 hover:text-white">
                {navLabels.products}
              </Link>
            )}
            {admin.permissions.includes("orders:read") && (
              <Link href="/admin/orders" className="text-[#FAFAFA]/85 hover:text-white">
                {navLabels.orders}
              </Link>
            )}
            {admin.permissions.includes("settings:payment_write") && (
              <Link href="/admin/settings" className="text-[#FAFAFA]/85 hover:text-white">
                {navLabels.settings}
              </Link>
            )}
            {admin.permissions.includes("admins:manage") && (
              <>
                <Link href="/admin/users" className="text-[#FAFAFA]/85 hover:text-white">
                  {navLabels.users}
                </Link>
                <Link href="/admin/customers" className="text-[#FAFAFA]/85 hover:text-white">
                  {navLabels.customers}
                </Link>
              </>
            )}
            <Link href={`/${locale}`} className="text-[#A3A3A3] hover:text-white">
              {navLabels.storefront}
            </Link>
          </div>
        </nav>
      )}
      <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
