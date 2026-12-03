"use client";

import React from "react";
import Link from "next/link";

export default function AdminErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F3] px-6 py-16 text-center text-[#111111]">
      <p className="font-mono-archival text-[11px] tracking-[0.16em] uppercase text-[#8F2D2D]">
        SOWESS BKK — ADMIN NOTICE
      </p>
      <h1 className="mt-3 font-display text-2xl font-semibold uppercase tracking-[0.04em]">
        ไม่สามารถโหลดหน้าผู้ดูแลระบบได้ / Admin Page Error
      </h1>
      <p className="mt-3 max-w-md text-xs leading-relaxed text-[#595959]">
        เซสชันอาจหมดอายุหรือระบบขัดข้องชั่วคราว กรุณาลองใหม่หรือเข้าสู่ระบบอีกครั้ง
        <br />
        Your session may have expired or a temporary error occurred. Please retry or sign in again.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-11 items-center bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
        >
          ลองใหม่ / Retry
        </button>
        <Link
          href="/admin"
          className="inline-flex h-11 items-center border border-[#111111] bg-white px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
        >
          กลับหน้าภาพรวม Admin
        </Link>
      </div>
    </main>
  );
}
