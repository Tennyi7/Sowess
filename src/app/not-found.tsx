import React from "react";
import Link from "next/link";

export default function GlobalNotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAFA] px-6 py-16 text-center text-[#111111]">
      <p className="font-mono-archival text-[11px] tracking-[0.16em] uppercase text-[#595959]">
        SOWESS BKK — 404 NOT FOUND
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold uppercase tracking-[0.04em]">
        ไม่พบหน้าที่คุณต้องการ / Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-xs leading-relaxed text-[#595959]">
        ลิงก์อาจไม่ถูกต้อง สินค้าอาจถูกนำออกจากระบบ หรือหมดอายุแล้ว
        <br />
        The page you requested could not be found or is no longer available.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/th"
          className="inline-flex h-11 items-center bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
        >
          กลับหน้าแรก (ภาษาไทย)
        </Link>
        <Link
          href="/en"
          className="inline-flex h-11 items-center border border-[#111111] bg-white px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#111111] hover:bg-[#ECEBE8]"
        >
          Return Home (EN)
        </Link>
      </div>
    </main>
  );
}
