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

## 3. บันทึกผลการทดสอบจริง — Phase 2 & OpenNext Spike (2026-12-02)

| # | ชุดการทดสอบ | ผลลัพธ์จริง | สถานะ |
| :-: | :--- | :--- | :---: |
| 1 | **TypeScript Typecheck (`npm run typecheck`)** | `tsc --noEmit` ผ่าน 0 errors | **PASS** |
| 2 | **Vitest Unit & Integration (`npm test`)** | `tests/phase2.test.ts` ผ่าน **5/5** (satang arithmetic, TH/EN i18n, pre-order ETA validation, PBKDF2 + one-time owner setup + server-side RBAC, synthetic seed + SKU search + soft-archive + audit logs + RSC plain-object prototype check) | **PASS** |
| 3 | **Local DB Migration & Synthetic Seed** | `db:migrate:local` และ `db:seed:synthetic` สร้างตารางและข้อมูลจำลอง 6 รายการใน `.local-data/sowess-dev.sqlite` | **PASS** |
| 4 | **Next.js Standalone Build (`npm run build`)** | Next.js `15.5.29` compile ผ่านใน `2.8s`, First Load JS `103–114 kB` ครบทั้ง 13 routes | **PASS** |
| 5 | **OpenNext Cloudflare Build + Wrangler Dry-Run** | `@opennextjs/cloudflare 1.20.19` + `wrangler 4.170.0` สร้าง `.open-next/worker.js` สำเร็จ; **`Total Upload: 4591.84 KiB (4.48 MiB uncompressed) / gzip: 913.31 KiB`** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก) — พบคำเตือน OpenNext แนะนำ Linux/WSL สำหรับ Production CI (รองรับบน GitHub Actions Linux ฟรี) | **PASS** |
| 6 | **Live HTTP Smoke Tests (Local SQLite)** | ทุกเส้นทางหน้าร้าน 7 หน้า (`/th`, `/en`, `/th/shop`, `/en/shop?availability=pre_order`, `/th/products/sample-washed-heavyweight-tee`, `/en/products/sample-distressed-zip-hoodie-preorder`, `/th/policies/privacy`) คืน `200 OK` ครบทุกหน้าพร้อมสโลแกนทางการ; `/admin` คืน `307 -> /admin/setup` (พบและแก้บั๊ก `node:sqlite` null-prototype object บนหน้า PDP เรียบร้อย) | **PASS** |
| 7 | **Live Cloudflare D1 / Miniflare SSR Check** | ทดสอบโหมด `USE_LOCAL_SQLITE=false` เชื่อมต่อ Local D1 binding (`cloudflare-internal:d1-api`) สำเร็จ — Auto-migration ทำงานถูกต้อง `/th` คืน `200`, `/admin` คืน `307 -> /admin/setup` | **PASS** |
