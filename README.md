# SOWESS BKK — Fashion Brand E-commerce Website

> **สถานะโปรเจกต์:** **Phase 6 Launch Readiness + Customer Membership Revision เสร็จสิ้นฝั่งวิศวกรรม (รองรับทั้ง Guest Checkout และ Customer Membership 0 THB + Official Logo + IG `@sowess.bkk` + SEO + นโยบายร่าง TH/EN — Local Verified, ยังไม่ได้ Deploy สู่สาธารณะ)**  
> **แบรนด์:** **SOWESS BKK** — *"Sow the thought. Wear the truth."*  
> **ทิศทางงานออกแบบ:** โครงสร้าง Minimal Luxury Streetwear ผสม Vintage / Retro / Underground + Distressed `SOWESS` Logo (ดู `docs/design/BRAND_GUIDELINES.md` และ `docs/DESIGN_DIRECTION.md`)  
> **งบประมาณเป้าหมาย:** 0 THB (ใช้เฉพาะ Free Tier ที่อนุญาตเชิงพาณิชย์ และไม่มีค่าใช้จ่ายแอบแฝง)  
> **ภาษา:** ไทย (TH) / อังกฤษ (EN)

## ภาพรวมโปรเจกต์

เว็บไซต์อีคอมเมิร์ซทางการของแบรนด์ **SOWESS BKK** (สไตล์ Minimal Luxury Streetwear ผสมรายละเอียด Vintage / Retro) รองรับมือถือและเดสก์ท็อป พร้อมทั้ง **Guest Checkout** และ **Customer Membership** (My Account, บันทึกที่อยู่จัดส่งในไทย, ประวัติ/สถานะคำสั่งซื้อ, เปลี่ยนรหัสผ่าน, ลบบัญชีตามสิทธิ PDPA และลิงก์รีเซ็ต 15 นาทีแบบใช้ครั้งเดียวโดย Owner Admin), สต็อกพร้อมส่งและพรีออเดอร์ (จองสต็อกค้างชำระ 2 ชั่วโมง, ตะกร้าผสมส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อม), ชำระเงินโอนผ่านธนาคาร/QR แบบตรวจสลิปโดยแอดมิน และแดชบอร์ดแอดมินที่รองรับการขยายสิทธิ์พนักงาน (RBAC) ในอนาคต

## ความพร้อมของเครื่องพัฒนา (ตรวจสอบเมื่อ 2026-12-02)

| เครื่องมือ | สถานะบนเครื่องปัจจุบัน | หมายเหตุ |
| :--- | :--- | :--- |
| Git | ติดตั้งแล้ว (`2.56.1`) | พร้อมใช้งาน |
| Python | ติดตั้งแล้ว (`3.14`) | ใช้รันทดสอบ Phase 0 แล้ว |
| **Node.js (LTS)** | **ติดตั้งแล้ว (`v26.14.0` / `npm 11.21.3`)** | พร้อมรัน Next.js, Vitest และ OpenNext Spike |

## คำสั่งรันในเครื่อง (Local Development — 0 THB)

```powershell
# 1. สร้างฐานข้อมูลและเติมข้อมูลสินค้าจำลอง (Synthetic Sample Data)
npm run db:migrate:local
npm run db:seed:synthetic

# 2. รันเว็บในโหมด Local SQLite (แนะนำบน Windows)
$env:USE_LOCAL_SQLITE="true"
npm run dev
# เปิด http://localhost:3000/th (ภาษาไทย), /en (ภาษาอังกฤษ), /admin (แอดมิน)

# 3. รันการทดสอบและตรวจสอบ Type
npm run typecheck
npm test
```

> **วิธีใส่โลโก้จริงของแบรนด์:** นำไฟล์โลโก้ Distressed `SOWESS` (`.svg` หรือ `.png` พื้นโปร่งใส) มาวางใน `public/brand/` แล้วสลับใน `src/components/BrandLogo.tsx` (ดูคำแนะนำใน `public/brand/README.md`)

## เอกสารโครงการ (`docs/`)

- `docs/PRD.md` — ความต้องการผลิตภัณฑ์และลำดับความสำคัญ (P0 / P1 / P2)
- `docs/DESIGN_DIRECTION.md` — แนวทางออกแบบ SOWESS BKK และผลวิเคราะห์ความสอดคล้องกับ PRD
- `docs/design/BRAND_GUIDELINES.md` — *(Phase 1)* Brand Identity, คู่มือใช้โลโก้ Distressed `SOWESS`, กติกา Texture และ Typography 3 ชั้น
- `docs/design/SITEMAP_AND_FLOWS.md` — *(Phase 1)* Sitemap 2 ภาษา, โครงสร้าง Navigation และ User Flows หลัก
- `docs/design/DESIGN_TOKENS.md` — *(Phase 1)* ระบบสี, Typography TH/EN (0 THB), Spacing/Grid, Asset Placement และ WCAG AA
- `docs/design/PAGE_DESIGNS.md` — *(Phase 1)* แบบหน้าจอ Mobile & Desktop ครบทั้ง 7 คอนเซปต์ (Homepage, Shop, PDP, Cart, Checkout, Order/Slip, Admin)
- `docs/design/CONTENT_STRUCTURE_TH_EN.md` — *(Phase 1)* คู่คำ UI 2 ภาษา (TH/EN) และรายการข้อความรอเจ้าของแบรนด์
- `docs/ARCHITECTURE.md` — สถาปัตยกรรมที่เสนอ ทางเลือกสำรอง และแบบร่างฐานข้อมูล
- `docs/DECISIONS.md` — บันทึกการตัดสินใจ (ADRs), ตารางโควต้า/ต้นทุนจากเอกสารทางการ และคำถามรอเจ้าของตัดสินใจ
- `docs/SECURITY.md` — แบบจำลองภัยคุกคาม มาตรการความปลอดภัย RBAC และการตรวจไฟล์อัปโหลด
- `docs/PRIVACY_DATA_MAP.md` — บัญชีข้อมูลส่วนบุคคล วัตถุประสงค์ และการเก็บรักษา (รอตรวจสอบ PDPA)
- `docs/BACKUP_RESTORE.md` — ขั้นตอนการสำรองข้อมูล Export CSV และกู้คืนฐานข้อมูล
- `docs/QA_TEST_PLAN.md` — แผนการทดสอบและบันทึกผลการทดสอบจริงของ Phase 0
- `docs/DEPLOYMENT.md` — แนวทางการ Deploy และแผน Rollback *(ฉบับร่าง — ยังไม่ได้ Deploy)*

## นโยบายการควบคุมแต่ละเฟส (Approval Gates)

ห้ามเริ่มพัฒนาโค้ด ติดตั้งบริการภายนอก หรือเผยแพร่เว็บไซต์จนกว่าเจ้าของแบรนด์จะอนุมัติแต่ละเฟสอย่างชัดเจนตามแผน Phase 0–7 ใน `docs/PRD.md`
