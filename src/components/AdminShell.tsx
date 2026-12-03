import React from "react";
import Link from "next/link";
import { adminLogoutAction } from "@/app/admin/actions";
import { getCurrentAdmin } from "@/lib/auth/admin-auth";

export async function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#111111]">
      <header className="border-b border-[#E2E1DD] bg-[#0A0A0A] text-[#FAFAFA]">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/admin"
              className="font-display text-sm font-bold tracking-[0.2em] uppercase"
            >
              SOWESS BKK <span className="font-mono-archival text-[10px] text-[#A3A3A3]">ADMIN</span>
            </Link>
            {admin && (
              <nav className="hidden sm:flex items-center gap-5 font-mono-archival text-[11px] tracking-[0.1em] uppercase">
                <Link href="/admin" className="text-[#FAFAFA]/85 hover:text-white">
                  Overview
                </Link>
                {admin.permissions.includes("products:write") && (
                  <Link href="/admin/products" className="text-[#FAFAFA]/85 hover:text-white">
                    Products
                  </Link>
                )}
                {admin.permissions.includes("orders:read") && (
                  <Link href="/admin/orders" className="text-[#FAFAFA]/85 hover:text-white">
                    Orders
                  </Link>
                )}
                {admin.permissions.includes("settings:payment_write") && (
                  <Link href="/admin/settings" className="text-[#FAFAFA]/85 hover:text-white">
                    Settings
                  </Link>
                )}
                {admin.permissions.includes("admins:manage") && (
                  <>
                    <Link href="/admin/users" className="text-[#FAFAFA]/85 hover:text-white">
                      Users
                    </Link>
                    <Link href="/admin/customers" className="text-[#FAFAFA]/85 hover:text-white">
                      Customers
                    </Link>
                  </>
                )}
                <Link href="/th" className="text-[#A3A3A3] hover:text-white">
                  View Storefront
                </Link>
              </nav>
            )}
          </div>

          {admin && (
            <div className="flex items-center gap-4">
              <span className="hidden md:inline font-mono-archival text-[11px] text-[#A3A3A3]">
                {admin.displayName} ({admin.roleCode})
              </span>
              <form action={adminLogoutAction}>
                <button
                  type="submit"
                  className="border border-white/30 px-3 py-1.5 font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-white hover:text-[#0A0A0A] transition-colors"
                >
                  Sign Out
                </button>
              </form>
            </div>
          )}
        </div>
      </header>
      {admin && (
        <nav
          aria-label="Admin Mobile Navigation"
          className="sm:hidden border-b border-[#E2E1DD] bg-[#141414] text-[#FAFAFA] overflow-x-auto"
        >
          <div className="flex items-center gap-4 px-4 py-2.5 font-mono-archival text-[10px] tracking-[0.12em] uppercase whitespace-nowrap">
            <Link href="/admin" className="text-[#FAFAFA]/85 hover:text-white">
              Overview
            </Link>
            {admin.permissions.includes("products:write") && (
              <Link href="/admin/products" className="text-[#FAFAFA]/85 hover:text-white">
                Products
              </Link>
            )}
            {admin.permissions.includes("orders:read") && (
              <Link href="/admin/orders" className="text-[#FAFAFA]/85 hover:text-white">
                Orders
              </Link>
            )}
            {admin.permissions.includes("settings:payment_write") && (
              <Link href="/admin/settings" className="text-[#FAFAFA]/85 hover:text-white">
                Settings
              </Link>
            )}
            {admin.permissions.includes("admins:manage") && (
              <>
                <Link href="/admin/users" className="text-[#FAFAFA]/85 hover:text-white">
                  Users
                </Link>
                <Link href="/admin/customers" className="text-[#FAFAFA]/85 hover:text-white">
                  Customers
                </Link>
              </>
            )}
            <Link href="/th" className="text-[#A3A3A3] hover:text-white">
              Storefront
            </Link>
          </div>
        </nav>
      )}
      <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
