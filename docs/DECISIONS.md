# บันทึกการตัดสินใจทางสถาปัตยกรรมและต้นทุน (ADRs & Cost Matrix)

**อัปเดตล่าสุด:** 2026-12-02  
**สถานะ:** Phase 0 — บันทึกข้อมูลจากเอกสารทางการและรายการที่รอการตัดสินใจจากเจ้าของแบรนด์

---

## 1. ตารางตรวจสอบโควต้า เงื่อนไขเชิงพาณิชย์ และต้นทุน (ตรวจสอบเมื่อ 2026-12-02)

| ผู้ให้บริการ / แผน | ใช้เชิงพาณิชย์ได้ | โควต้าหลัก (Free Tier) | ต้องผูกบัตร / ความเสี่ยงตัดเงิน | โดเมนฟรี | แหล่งอ้างอิงทางการ & หมายเหตุ |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **Cloudflare Workers Free** | ได้ | 100,000 req/วัน; **CPU 10 ms/req**; Bundle 64 MiB (uncompressed); 100 scripts | ไม่ต้องใช้บัตร; ตัดด้วย Error `1102` / Cap ไม่ตัดเงิน | `*.workers.dev` | `developers.cloudflare.com/workers/platform/limits/` — Next.js SSR อาจชน 10 ms CPU ต้องวัดใน Spike |
| **Cloudflare D1 Free** | ได้ | อ่าน 5M แถว/วัน; เขียน 100k แถว/วัน; 5 GB; 10 DB; Time Travel 7 วัน | ไม่ต้องใช้บัตร; มีเพดานรายวัน | ไม่มี | `developers.cloudflare.com/d1/platform/pricing/` — สำรองเพิ่มด้วย `wrangler d1 export` |
| **Cloudflare R2 Free** | ได้ | 10 GB-mo (Standard); Class A 1M/mo; Class B 10M/mo; Egress $0 | **ต้องผูกบัตรเครดิต; คิดเงินตามจริงทันทีเมื่อเกินโควต้า** | `r2.dev` (public เท่านั้น) | `developers.cloudflare.com/r2/pricing/` — **ต้องได้รับอนุมัติจากเจ้าของเรื่องบัตรเครดิต** |
| **GitHub Free (Private)** | ได้ | Private repo ไม่จำกัด; Actions 2,000 นาที/เดือน (Linux); 500 MB storage | ไม่ต้องใช้บัตร; ค่าเริ่มต้น spending limit = $0 | ไม่มี | `docs.github.com/en/billing/` — ปลอดภัยสำหรับงบ 0 บาท |
| **Supabase Free** *(ทางเลือก)* | ได้ | Postgres 500 MB; Storage 1 GB; Egress 5 GB/mo; Auth 50k MAU; 2 โปรเจกต์ | **ไม่ต้องผูกบัตร**; จำกัดเมื่อเกิน | ไม่มี | `supabase.com/pricing` — Pause หลังไม่ใช้งาน 7 วัน; Built-in SMTP จำกัด 2 ฉบับ/ชม. เฉพาะทีม |
| **Netlify Free** *(ทางเลือก)* | ได้ | Pooled credit (~300 credits/mo) สำหรับ bandwidth, build, functions | ไม่ต้องผูกบัตร; Pause เมื่อหมดโควต้า | `*.netlify.app` | `netlify.com/pricing/` — ใช้เป็นทางเลือกหาก Workers 10 ms CPU ไม่พอ |
| **Resend Free** *(อีเมล)* | ได้ | 3,000 อีเมล/เดือน; 100/วัน; 3 โดเมน | ไม่ต้องผูกบัตร; หยุดส่งเมื่อเต็ม | ไม่มี | `resend.com/docs` — `onboarding@resend.dev` ส่งได้เฉพาะอีเมลเจ้าของบัญชี; ส่งหาลูกค้าต้องมี Custom Domain |
| **Vercel Hobby** | **ไม่ได้** | 100 GB transfer; 1M invocations | — | `*.vercel.app` | `vercel.com/docs/limits` — **คัดออกเนื่องจากห้ามใช้เชิงพาณิชย์** |

---

## 2. Architecture Decision Records (ADRs)

### ADR-001: คัด Vercel Hobby ออกจากการพิจารณา
- **สถานะ:** Accepted (2026-12-02)
- **เหตุผล:** ข้อกำหนดการใช้งานของ Vercel Hobby ห้ามใช้งานเชิงพาณิชย์ จึงไม่สามารถใช้กับร้านค้าออนไลน์ที่ขายสินค้าจริงได้

### ADR-002: เก็บจำนวนเงินทุกฟิลด์เป็นหน่วยสตางค์ (Integer Minor Units)
- **สถานะ:** Accepted (2026-12-02)
- **เหตุผล:** ป้องกันความคลาดเคลื่อนของทศนิยม (Floating-point rounding error) เช่น `1290.00 THB = 129000` สตางค์ พร้อมบังคับ `CHECK` constraint บนฐานข้อมูล

### ADR-003: แยกสถานะการชำระเงิน (`payment_status`) ออกจากสถานะการจัดส่ง (`fulfilment_status`)
- **สถานะ:** Accepted (2026-12-02)
- **เหตุผล:** รองรับกรณีคืนเงิน, สลิปถูกปฏิเสธ, พรีออเดอร์, หรือจัดส่งบางส่วนโดยไม่ทำให้สถานะคำสั่งซื้อสับสน และสลิปที่อัปโหลดจะเปลี่ยนเป็น `payment_review` เท่านั้น ห้ามเปลี่ยนเป็น `paid` อัตโนมัติ

### ADR-004: เลือก Tailwind CSS เป็นระบบ Styling หลัก
- **สถานะ:** Proposed (รอตรวจสอบใน Phase 1)
- **เหตุผล:** จัดการ Design Tokens (สี, Typography, Spacing, Responsive Mobile-first) ได้สม่ำเสมอและเบาเมื่อ Build (Tree-shaken CSS)

### ADR-005: การเลือกที่เก็บไฟล์ (Cloudflare R2 vs Supabase Free Storage)
- **สถานะ:** **Deferred by Owner (D-01 — พักไว้ยังไม่ตัดสินใจในรอบนี้)**
- **บริบท:** เจ้าของแบรนด์แจ้งให้ยังไม่ต้องดำเนินการ D-01 ในขณะนี้ จะคงโครงสร้าง `MediaStorageProvider` Abstraction ไว้เพื่อให้เลือกเสียบ R2 หรือ Supabase Storage ได้ในภายหลังโดยไม่กระทบโครงสร้างระบบ

### ADR-006: แนวทางบัญชีลูกค้า (Customer Membership) และรีเซ็ตรหัสผ่านในงบ 0 บาท
- **สถานะ:** **Revised & Approved by Owner (2026-12-02 — D-05 Revision)**
- **การตัดสินใจ:** เพิ่มระบบ **Customer Membership (0 บาท)** ควบคู่กับ **Guest Checkout** (ไม่บังคับสมัครสมาชิก) โดยมีสมัคร/เข้าสู่ระบบ/ออกจากระบบด้วย Email+Password (`PBKDF2-SHA256`, คุกกี้ `sowess_customer_session` แยกจากแอดมิน), หน้า My Account, จัดการที่อยู่จัดส่งในไทย, ดูประวัติและรายละเอียดคำสั่งซื้อของตนเองเท่านั้น (Customer Isolation), เปลี่ยนรหัสผ่าน, ลบบัญชีตามสิทธิ PDPA และใช้ **Option A (15-minute single-use password reset link)** ที่ Owner Admin ออกลิงก์ผ่าน `/admin/customers` หลังยืนยันตัวตนทาง `@sowess.bkk` เพื่อคุมงบ 0 บาทโดยยังไม่ซื้อ Custom Domain หรือ Email Service เสียเงิน

### ADR-007: ผลการทดสอบ Next.js + OpenNext Cloudflare Spike (Local Build & D1)
- **สถานะ:** **Verified Locally (2026-12-02) — Live Remote 10 ms CPU Pending Deployment Phase**
- **ผลการวัดจริง:** Next.js `16.4.6` (Turbopack, `output: "standalone"`) + `@opennextjs/cloudflare 1.20.19` + `wrangler 4.170.0` สร้าง Worker Bundle ขนาด **5.02 MiB uncompressed / 1059.11 KiB gzip** (ต่ำกว่าเพดาน 64 MiB ของ Workers Free มาก), `npm audit --omit=dev` = **0 ช่องโหว่**, และเชื่อมต่อ Local Cloudflare D1 (Miniflare) ได้จริง
- **ข้อค้นพบเชิงปฏิบัติการ:** OpenNext แจ้งเตือนว่าไม่รองรับ Windows เต็มรูปแบบสำหรับ Production Build → แนะนำให้ใช้ **GitHub Actions Linux Runner (ฟรี 2,000 นาที/เดือน)** สำหรับ Production Build ในเฟสถัดไป และตั้ง `USE_LOCAL_SQLITE=true` สำหรับการพัฒนาในเครื่อง Windows (`node:sqlite` + แปลงเป็น plain object เพื่อรองรับ React Server Components)

### ADR-008: แนวทางออกแบบ SOWESS BKK (Minimal Luxury Streetwear + Vintage/Retro/Underground)
- **สถานะ:** **Approved by Owner (2026-12-02 — Phase 1 Approved)**
- **การตัดสินใจ:** ใช้ **Minimal Luxury Streetwear** เป็นโครงสร้างหลัก ผสม **Vintage / Retro / Underground** ผ่าน Typography (`Option T1` เป็นค่าตั้งต้น: `Space Grotesk` + `Inter` + `IBM Plex Sans Thai` + `IBM Plex Mono` ฟรี 0 บาท), Controlled Rawness Texture (เฉพาะพื้น Editorial/Footer) และ Photography โดยรักษาเอกลักษณ์ของโลโก้ `SOWESS` สีขาวแบบ Distressed บนพื้นดำ และสโลแกน `"Sow the thought. Wear the truth."` (รายละเอียดใน `docs/design/BRAND_GUIDELINES.md`)

### ADR-009: แนวทางการใช้โลโก้ Distressed `SOWESS` บน Header
- **สถานะ:** **Accepted & Implemented (2026-12-02 — Phase 6)**
- **การตัดสินใจ:** ใช้ไฟล์ **Official Primary Logo** ของเจ้าของแบรนด์ (`public/brand/sowess-logo-official.jpg`, `844×360 px` ไม่ดัดแปลงภาพ) โดยใช้ `mix-blend-screen` บนพื้นดำ (Manifesto Band / Footer) และวางในกรอบ **Signature Black Box (`L2`)** บน Header พื้นขาวเพื่อรักษา Distressed Texture 100% พร้อมเชื่อมต่อ Instagram ทางการ `https://www.instagram.com/sowess.bkk/`

### ADR-010: กฎการแก้ไขย้อนหลังและ Git Checkpoint (Phase Revision & Change Management)
- **สถานะ:** **Accepted by Owner (2026-12-02)**
- **การตัดสินใจ:** เจ้าของแบรนด์สามารถย้อนกลับไปแก้ไขงานในเฟสที่ผ่านการอนุมัติแล้วได้ทุกเมื่อ โดยก่อนเปลี่ยนแปลงที่มีความเสี่ยงต้องตรวจสถานะปัจจุบัน วิเคราะห์ผลกระทบ เสนอแผนและรายการไฟล์ที่กระทบ สร้าง Local Git Checkpoint (หรือสำรองข้อมูล) และรอเจ้าของอนุมัติแผนก่อนลงมือแก้ไขทุกครั้ง

---

## 3. สถานะการตัดสินใจของเจ้าของแบรนด์ (Decisions Log)

| รหัส | หัวข้อการตัดสินใจ | มติ / ตัวเลือก | สถานะ |
| :---: | :--- | :--- | :---: |
| **D-01** | Storage & นโยบายบัตรเครดิต | พักไว้ก่อนตามคำสั่งเจ้าของ *(ยังไม่เลือก R2 หรือ Supabase)* | **Deferred (พักไว้)** |
| **D-02** | โดเมนช่วงเปิดร้าน | พักไว้ก่อนตามคำสั่งเจ้าของ *(ยังไม่ล็อกโดเมน)* | **Deferred (พักไว้)** |
| **D-03** | เวลาหมดอายุการจองสต็อกที่ยังไม่ชำระเงิน | **2 ชั่วโมง (120 นาที)** | **Confirmed (2026-12-02)** |
| **D-04** | กติกาตะกร้าผสม (พร้อมส่ง + พรีออเดอร์) | **ส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อม** | **Confirmed (2026-12-02)** |
| **D-05** | แนวทางบัญชีลูกค้า (Customer Membership) | **เปิดใช้งาน Customer Membership (0 บาท) + Option A (ลิงก์รีเซ็ต 15 นาทีโดย Owner Admin) ควบคู่กับ Guest Checkout** *(แก้ไขจากมติเดิมตามอนุมัติเจ้าของแบรนด์)* | **Revised & Implemented (2026-12-02)** |
