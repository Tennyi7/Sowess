# แผนการทดสอบและบันทึกผลการตรวจสอบ (QA Test Plan & Results)

**สถานะเอกสาร:** Phase 0 Baseline  
**กฎข้อมูลทดสอบ:** ใช้เฉพาะข้อมูลสังเคราะห์ (Synthetic test data) ห้ามใช้ข้อมูลลูกค้าจริงหรือบัญชีธนาคารจริงในการทดสอบ

---

## 1. กลยุทธ์การทดสอบตามระดับ (Test Pyramid)

| ระดับการทดสอบ | เครื่องมือเป้าหมาย | ขอบเขตที่ต้องทดสอบ | เฟส |
| :--- | :--- | :--- | :---: |
| Unit Tests | Vitest | การคำนวณเงินหน่วยสตางค์, กติกาค่าส่ง, การตรวจ Magic Bytes/MIME สลิป, Validation schema (Zod), การจัดรูปแบบวันที่/THB | Phase 2–5 |
| Integration & Concurrency Tests | Vitest + Local D1/SQLite | การจองสต็อกพร้อมกัน (Concurrency), Idempotency, หมดอายุการจองสต็อก, Pre-order Cap, Server-side RBAC | Phase 3–5 |
| Security & Isolation Tests | Integration + API tests | IDOR Guest Order Lookup, Customer-to-Customer Isolation, Admin Unauthenticated/Unauthorized rejection, Upload abuse | Phase 4–5 |
| End-to-End (Browser) | Playwright (Mobile + Desktop) | Guest checkout TH/EN, ตะกร้าผสม, อัปโหลดสลิป, แอดมินตรวจยอดและใส่ Tracking | Phase 2–6 |
| Accessibility & Performance | Lighthouse / Keyboard & Contrast checks | โฟกัสคีย์บอร์ด, Alt text, Contrast, Mobile usability | Phase 6 |

---

## 2. บันทึกผลการทดสอบจริง — Phase 0 (2026-12-02)

### ส่วนที่ทดสอบและผ่านแล้ว (Executed & Verified Locally)
รันผ่านสคริปต์ทดสอบชั่วคราว `_spike/verify_phase0_spike.py` (Python 3.14 + SQLite WAL/Transaction, ข้อมูลสังเคราะห์ 100%, ลบสคริปต์ชั่วคราวออกหลังทดสอบเสร็จ):

| # | กรณีทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **Concurrency Ready-to-Ship Reservation:** 20 เธรดแย่งสั่งสินค้าพร้อมส่งที่มีสต็อก 5 ชิ้น | สร้างออเดอร์สำเร็จ **5**, ปฏิเสธสต็อกหมด **15**, `reserved_qty = 5/5` (ขายเกินสต็อก = 0) | **PASS** |
| 2 | **Idempotency Protection:** ส่ง `idempotency_key` เดิมซ้ำ | คืนค่า `order_ref` เดิม (`SW-8416A44D`) ไม่สร้างออเดอร์ซ้ำและไม่หักสต็อกเพิ่ม | **PASS** |
| 3 | **Concurrency Pre-Order Cap:** 10 เธรดแย่งสั่งพรีออเดอร์ที่มีโควต้าจำกัด 3 ชิ้น | สร้างสำเร็จ **3**, ถูกจำกัดโควต้า **7** | **PASS** |
| 4 | **Unpaid Reservation Expiry Release:** จำลองออเดอร์ค้างชำระหมดอายุ 5 รายการ | คืนสต็อกครบ 5 รายการ (`reserved_qty` กลับเป็น `0`), เปลี่ยนสถานะเป็น `cancelled`, สร้าง `audit_logs` ครบ 5 แถว | **PASS** |
| 5 | **Payment Slip Upload Validation:** ทดสอบไฟล์ JPEG/PNG/WebP จริง vs SVG, HTML/JS ปลอม MIME เป็น PNG, ไฟล์เกิน 5 MB | รับเฉพาะภาพที่ตรง Magic Bytes & ขนาด <= 5 MB; ปฏิเสธ SVG, MIME ปลอม และไฟล์เกินขนาดทั้งหมด | **PASS** |
| 6 | **SQL Export & Restore Integrity:** Export 7,390 bytes แล้วกู้คืนลงฐานข้อมูลใหม่ | พบปัญหา FK ordering ในรอบแรก → แก้ไขขั้นตอนใน `docs/BACKUP_RESTORE.md` (`PRAGMA foreign_keys = OFF` + `PRAGMA foreign_key_check`) → กู้คืนครบ 8 orders, 5 audits, **0 FK violations** | **PASS** |

### ส่วนที่ยังไม่ได้ทดสอบ (Untested / Blocked)
| รายการ | สถานะ | สาเหตุและเงื่อนไขการปลดล็อก |
| :--- | :---: | :--- |
| **Live Remote Cloudflare Workers 10 ms CPU Telemetry** | **UNTESTED (No Cloud Account Yet)** | ยืนยัน OpenNext Build + Wrangler Local Dry-Run + Local Miniflare D1 แล้ว แต่ยังไม่สร้างบัญชีหรือ Deploy ขึ้น Cloudflare จริงตามกฎงบ 0 บาท |
| **Playwright Browser E2E Suite** | **PLANNED (Phase 3 / 6)** | ยังไม่ได้ติดตั้ง Playwright browser binaries ใน Phase 2 (ทดสอบ HTTP SSR + Vitest Integration แล้ว) |

---

## 3. บันทึกผลการทดสอบจริง — Phase 2 Hardened & OpenNext Spike (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **Production Dependency Security (`npm audit --omit=dev`)** | **`found 0 vulnerabilities`** หลังอัปเกรดเป็น `next@16.4.6`, `zod@4.6.7`, `vitest@5.1.2` (คงเหลือเฉพาะ dev/CLI warnings ของ `wrangler`/`@opennextjs/cloudflare` ที่ไม่ถูกส่งขึ้น Production) | **PASS** |
| 2 | **TypeScript Typecheck (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 3 | **Vitest Unit & Integration (`npm test`)** | `vitest 5.1.2` (`tests/phase2.test.ts`) ผ่าน **5/5** (satang arithmetic, TH/EN i18n, pre-order ETA validation, PBKDF2 + setup lock + RBAC, synthetic seed + SKU search + soft-archive + audit logs + RSC plain-object check) | **PASS** |
| 4 | **Local DB Migration & Synthetic Seed** | `db:migrate:local` และ `db:seed:synthetic` สร้างตารางและข้อมูลจำลอง 6 รายการ (`is_synthetic=1`) ใน `.local-data/sowess-dev.sqlite` | **PASS** |
| 5 | **Next.js Standalone Build (`npm run build`)** | Next.js `16.4.6` (Turbopack) compile ผ่านใน `5.6s` ครบทั้ง 13 routes | **PASS** |
| 6 | **OpenNext Cloudflare Build + Wrangler Dry-Run** | `@opennextjs/cloudflare 1.20.19` + `wrangler 4.170.0` สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 5137.91 KiB (5.02 MiB uncompressed) / gzip: 1059.11 KiB`** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก) | **PASS** |
| 7 | **Live HTTP Smoke Tests (Local SQLite on Next 16.4.6)** | ทุกเส้นทางหน้าร้าน 7 หน้า (`/th`, `/en`, `/th/shop`, `/en/shop?availability=pre_order`, `/th/products/sample-washed-heavyweight-tee`, `/en/products/sample-distressed-zip-hoodie-preorder`, `/th/policies/privacy`) คืน **`200 OK`** พร้อมสโลแกนทางการ; `/admin` คืน **`307 -> /admin/setup`** | **PASS** |
| 8 | **Live Cloudflare D1 / Miniflare SSR Check** | โหมด D1 (`USE_LOCAL_SQLITE=false`) เชื่อมต่อ Local D1 binding (`cloudflare-internal:d1-api`) สำเร็จ — Auto-migration ทำงานถูกต้อง `/th` คืน `200`, `/admin` คืน `307 -> /admin/setup` | **PASS** |

---

## 4. บันทึกผลการทดสอบจริง — Phase 3 Cart, Guest Checkout & Orders (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest Concurrency, Idempotency & Security (`npm test`)** | ผ่านครบ **10/10** (`tests/phase2.test.ts` 5/5 + `tests/phase3.test.ts` 5/5): 20 เธรดแย่งสต็อก 5 ชิ้น → สำเร็จ 5 ปฏิเสธ 15 (`reserved=5/5`); 10 เธรดพรีออเดอร์โควต้า 3 → สำเร็จ 3 ปฏิเสธ 7; Idempotency คืนเลขออเดอร์เดิมไม่หักสต็อกซ้ำ; คง Snapshot ถาวรแม้แก้ชื่อสินค้าภายหลัง; หมดอายุ 2 ชม. (`D-03`) คืนสต็อกและบันทึก `RESERVATION_EXPIRED`; ตรวจโทเค็นผิดถูกปฏิเสธ + Rate limiter | **PASS** |
| 3 | **Next.js 16.4.6 Build (`npm run build`)** | Turbopack compile ผ่านใน `2.6s` ครบทั้ง 21 routes (รวม `/[locale]/cart`, `/[locale]/checkout`, `/[locale]/order/[ref]`, `/[locale]/track-order`, `/admin/orders`, `/admin/settings`, `/api/cart/quote`, `/api/checkout`) | **PASS** |
| 4 | **Live E2E HTTP Checkout & Token Lookup** | `/th/cart`, `/en/checkout`, `/th/track-order` คืน `200`; `POST /api/cart/quote` ตะกร้าผสมคืน `200 (mixed=true, total=398000)`; `POST /api/checkout` คืน `201 (SW-75F3C078 + guestToken)`; ยิงซ้ำด้วยคีย์เดิมคืน `200 (idempotentHit=true)`; เปิดดูด้วยโทเค็นจริงคืน `200` และโทเค็นผิดถูกปฏิเสธ (`ACCESS DENIED`) | **PASS** |
| 5 | **OpenNext Cloudflare Build + Wrangler Dry-Run (Phase 3)** | สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 6280.20 KiB (6.13 MiB uncompressed) / gzip: 1294.49 KiB`** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก) | **PASS** |

---

## 5. บันทึกผลการทดสอบจริง — Phase 4 Payment & Fulfilment (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest (`npm test` — Phase 2 + 3 + 4)** | ผ่านครบ **14/14** (`tests/phase4.test.ts` 4/4 + `phase3.test.ts` 5/5 + `phase2.test.ts` 5/5): ตรวจ Magic Bytes/MIME/5MB ปฏิเสธ SVG/สคริปต์ปลอม/ไฟล์เกินขนาด; สลิปไม่เปลี่ยนเป็น `paid` อัตโนมัติ; ปิดกั้นการเข้าถึงสลิปโดยบุคคลภายนอก; `Mark Paid` ตัด `ready_stock_qty` และปลด `reserved_qty` อย่างแม่นยำ (ออเดอร์ Paid ไม่ถูกยกเลิกเมื่อครบ 2 ชม.); บันทึกขนส่ง/เลขพัสดุและคืนสต็อกเมื่อยกเลิกออเดอร์ค้างชำระ; บันทึก `audit_logs` ครบ | **PASS** |
| 3 | **Next.js 16.4.6 Build (`npm run build`)** | Turbopack compile ผ่านใน `1.99s` ครบทั้ง **25 routes** (รวม `/admin/orders/[id]`, `/api/orders/[ref]/slips`, `/api/slips/[id]`, `/api/payment-qr`) | **PASS** |
| 4 | **Live E2E HTTP Security (Phase 4)** | `/api/payment-qr` คืน `404` (ปิดรับเงินจริงเป็นค่าเริ่มต้น); อัปโหลด SVG ถูกปฏิเสธ `400`; อัปโหลด PNG จริงคืน `201 (status=payment_review)`; ขออ่านสลิปแบบไม่ยืนยันตัวตนคืน `403`; ขออ่านสลิปด้วย Guest Token ถูกต้องคืน `200` พร้อม `X-Content-Type-Options: nosniff` และ `Cache-Control: private, no-store, max-age=0` | **PASS** |
| 5 | **OpenNext Cloudflare Build + Wrangler Dry-Run (Phase 4)** | สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 6413.58 KiB (6.26 MiB uncompressed) / gzip: 1320.92 KiB`** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก) | **PASS** |

---

## 6. บันทึกผลการทดสอบจริง — Phase 5 Admin Hardening, RBAC, CSV & Restore (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest (`npm test` — Phase 2 + 3 + 4 + 5)** | ผ่านครบ **18/18** (`tests/phase5.test.ts` 4/4 + `phase4` 4/4 + `phase3` 5/5 + `phase2` 5/5): ตรวจ RBAC ครบทุกบทบาท (`owner`, `store_manager`, `order_fulfilment`, `catalogue_editor`), ป้องกันการปิดหรือลดสิทธิ์ Owner คนสุดท้าย, ปิดบัญชีแล้วเพิกถอน Session ทันที, ป้องกัน CSV Formula Injection พร้อม UTF-8 BOM, ตรวจ Same-Origin CSRF และทดสอบ Export + Restore ครบทั้ง 13 ตาราง (`0 FK violations`) | **PASS** |
| 3 | **Local Backup & Restore CLI (`npm run db:backup:local`)** | ส่งออก Snapshot จริง `29,650 bytes` และทดสอบกู้คืนลงฐานข้อมูลใหม่ครบ **49 แถว, `fk_violations=0`** | **PASS** |
| 4 | **Next.js 16.4.6 Build (`npm run build`)** | Turbopack compile ผ่านใน `2.5s` ครบทั้ง **28 routes** (รวม `/admin/users`, `/api/admin/export/products`, `/api/admin/export/orders`) | **PASS** |
| 5 | **Live HTTP Security Verification (Phase 5)** | `/th` คืน `200` พร้อม `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy`; CSV Export ไม่ล็อกอินคืน `401/401`; `/admin/users` คืน `307`; Cross-origin `POST /api/checkout` ถูกบล็อก `403` | **PASS** |
| 6 | **OpenNext Cloudflare Build + Wrangler Dry-Run (Phase 5)** | สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 6503.69 KiB (6.35 MiB uncompressed) / gzip: 1332.44 KiB`** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก) | **PASS** |

---

## 7. บันทึกผลการทดสอบจริง — Phase 6 Launch Readiness (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest (`npm test` — Phase 2–6 ครบทุกชุด)** | ผ่านครบ **23/23** (`tests/phase6.test.ts` 5/5 + `phase5` 4/4 + `phase4` 4/4 + `phase3` 5/5 + `phase2` 5/5): ยืนยันไฟล์โลโก้ `sowess-logo-official.jpg` (`FF D8 FF`), แก้ `<title>` ซ้ำ, `robots.ts` บล็อก `/admin`, `/api/`, `/th/order/`, `/en/order/`, `sitemap.ts` ครบ TH/EN และลิงก์ IG `https://www.instagram.com/sowess.bkk/` | **PASS** |
| 3 | **Next.js 16.4.6 Build (`npm run build`)** | Turbopack compile ผ่านใน `1.92s` ครบทั้ง **30 routes** (รวม `/robots.txt`, `/sitemap.xml`) | **PASS** |
| 4 | **OpenNext Cloudflare Build + Wrangler Dry-Run (Phase 6)** | สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 6566.07 KiB (6.41 MiB uncompressed) / gzip: 1346.34 KiB`**; ยืนยัน `.open-next/assets/brand/sowess-logo-official.jpg` อยู่ในชุดไฟล์ Static Assets (`41 files`) | **PASS** |
| 5 | **Live HTTP Home Check (`/th`)** | คืน `200 OK` พร้อม `/brand/sowess-logo-official.jpg` และลิงก์ `https://www.instagram.com/sowess.bkk/` | **PASS** |

---

## 8. บันทึกผลการทดสอบจริง — Customer Membership Revision & Preview Polish (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest (`npm test` — ครบ 6 ไฟล์)** | ผ่านครบ **29/29** (`tests/customer-membership.test.ts` 6/6 + `phase6` 5/5 + `phase5` 4/4 + `phase4` 4/4 + `phase3` 5/5 + `phase2` 5/5): ตรวจสมัคร/ล็อกอิน PBKDF2-SHA256 (ไม่เก็บ plaintext), กันอีเมลซ้ำ, **Customer-to-Customer Isolation** (ข้ามลูกค้าแก้/ลบที่อยู่ไม่ได้, ดูออเดอร์ข้ามกันไม่ได้, อัปโหลด/อ่านสลิปข้ามกันไม่ได้), คง Guest Checkout (`customer_id = null`), เปลี่ยนรหัสผ่านเพิกถอน Session อื่น, **Option A ลิงก์รีเซ็ต 15 นาทีใช้ครั้งเดียว** (ปฏิเสธหมดอายุ/ใช้ซ้ำ + บันทึก `audit_logs`), ลบบัญชีตามสิทธิ PDPA, และ Backup/Restore ครบ **17 ตาราง (`0 FK violations`)** | **PASS** |
| 3 | **Local Migration & Backup CLI** | `db:migrate:local` เพิ่มคอลัมน์ `orders.customer_id` และตารางสมาชิก 4 ตารางสำเร็จ; `db:backup:local` สำรองและกู้คืนครบ **49 แถว, `fk_violations=0`** | **PASS** |
| 4 | **Next.js 16.4.6 Production Build** | Compile & TypeScript ผ่านครบทั้ง **37 routes** (รวม `/[locale]/account/*` และ `/admin/customers`) | **PASS** |
| 5 | **OpenNext Cloudflare Build + Wrangler Dry-Run** | สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 6732.39 KiB (6.57 MiB uncompressed) / gzip: 1358.95 KiB`** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก) | **PASS** |
| 6 | **Live Standalone HTTP Check** | `/th/account/login` (`200`), `/en/account/register` (`200`), `/th/account` และ `/admin/customers` บล็อกผู้ไม่ล็อกอิน (redirect), `/robots.txt` บล็อก `/th/account` และ `/en/account`, `/th` ไม่มีคำว่า "Phase 3" และใช้ Manifesto Band `bg-[#000000]` + `mix-blend-lighten`, `/th/shop` ปรับช่องค้นหามือถือ `w-full sm:w-64 lg:w-56` แล้ว | **PASS** |
| 7 | **Zero New Dependencies** | ไม่มีการเพิ่มแพ็กเกจหรือบริการเสียเงินใหม่ใดๆ (`package.json` และ `package-lock.json` คงเดิมจากฐาน 0 vulnerabilities, งบประมาณ 0 บาท) | **PASS** |

---

## 9. บันทึกผลการทดสอบจริง — Pre-Deployment Full-Phase Hardening (#1–#9 & Env Flags, 2026-12-03)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest (`npm test` — ครบ 7 ไฟล์)** | ผ่านครบ **34/34** (`tests/pre-deploy-hardening.test.ts` 5/5 + `customer-membership` 6/6 + `phase6` 5/5 + `phase5` 4/4 + `phase4` 4/4 + `phase3` 5/5 + `phase2` 5/5): ยืนยัน RBAC ครบทุกหน้า Admin (`/admin`, `/admin/orders`, `/admin/orders/[id]`, `/admin/products*`, `/admin/settings`, `/admin/users`, `/admin/customers`), Storage fallback บน Workers คืน `STORAGE_UNCONFIGURED` (HTTP 503 ไม่ Crash 500), กันลด `preorder_cap_qty` ต่ำกว่ายอดจองแล้ว, ตรวจ Env Flags (`SHOW_STAGING_BANNER` / `IS_SYNTHETIC_ORDERS`), `metadataBase`, และ Production CSP ตัด `'unsafe-eval'` | **PASS** |
| 3 | **Next.js 16.4.6 Production Build** | ผ่านครบ **37 routes** โดยไม่มีคำเตือน `metadataBase` | **PASS** |
| 4 | **OpenNext Cloudflare Build + Wrangler Dry-Run** | สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 6759.01 KiB (6.60 MiB uncompressed) / gzip: 1361.87 KiB`** — ไม่มีการ Deploy สู่สาธารณะ, งบประมาณ **0 บาท** | **PASS** |
