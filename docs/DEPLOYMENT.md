# แนวทางการ Deploy, Launch Checklist และแผน Rollback (Phase 6 — Launch Readiness)

> **สถานะ:** **Phase 6 Launch Readiness Complete (Local Verified) — ยังไม่มีการสร้างบัญชีคลาวด์หรือ Deploy สู่สาธารณะ**  
> ห้าม Deploy สู่สาธารณะหรือเปิดใช้บัญชีรับเงินจริงจนกว่าเจ้าของแบรนด์จะตรวจสอบรายการที่เหลือและอนุมัติ **Go-Live** อย่างชัดเจน

---

## 1. Final Launch Readiness Checklist (อ้างอิง PRD Section 11)

### ส่วนวิศวกรรม ความปลอดภัย และคุณภาพ (Engineering & Security Gates)
| # | เกณฑ์การเปิดขาย (PRD §11) | สถานะ | หลักฐานการตรวจสอบ |
| :-: | :--- | :---: | :--- |
| 1 | Responsive Mobile (`390px`) & Desktop (`1440px`) | **PASS** | ตรวจผ่านเบราว์เซอร์จริง 0 console/network errors |
| 2 | Critical Customer Journeys (TH/EN, Shop, PDP, Cart, Checkout, Order Lookup, Slip Upload) | **PASS** | ผ่าน Unit/Integration (`tests/phase2–6.test.ts`) + Live HTTP E2E |
| 3 | Server Recalculates Prices & Totals (Integer Satang) | **PASS** | ไม่เชื่อยอดจาก Client; บังคับ `CHECK` constraint บนฐานข้อมูล |
| 4 | Atomic Inventory Reservation (ป้องกัน Overselling) | **PASS** | ทดสอบ 20 เธรดแย่งสต็อก 5 ชิ้น → สำเร็จ 5 ปฏิเสธ 15 (`reserved=5/5`) + หมดอายุ 2 ชม. (`D-03`) |
| 5 | Ready-to-Ship & Pre-Order Clarity + Mixed Cart (`D-04`) | **PASS** | แยกป้าย/รอบส่งชัดเจน, ตะกร้าผสมแสดงกติกาจัดส่งพร้อมกัน |
| 6 | Private Payment Slip & Manual Admin `Mark Paid` | **PASS** | สลิปอยู่นอก `public/`, ตรวจ Magic Bytes/MIME/5MB, ไม่เป็น Paid อัตโนมัติ, อ่านสลิปโดยไม่มีสิทธิ์คืน `403` |
| 7 | Server-Side Admin Auth & RBAC (`owner`, `store_manager`, `order_fulfilment`, `catalogue_editor`) | **PASS** | ไม่มีรหัสผ่านเริ่มต้น, ตรวจสิทธิ์ทุกหน้า/Action/API, ปิดบัญชีแล้วเพิกถอน Session ทันที |
| 8 | Secure Guest Order Lookup (Non-Sequential Ref + Hashed Token + Rate Limit) | **PASS** | `SW-XXXXXXXX` + SHA-256 32-byte token + `robots.txt` กัน Index |
| 9 | Audit Logs สำหรับการแก้ไขสำคัญทั้งหมด | **PASS** | บันทึกสินค้า, ราคา, สต็อก, ออเดอร์, สลิป, `Paid`, Tracking, สิทธิ์แอดมิน, CSV Export |
| 10 | Backup/Export (CSV + Snapshot) & Restore Tested | **PASS** | `npm run db:backup:local` + CSV Formula Injection protection + Restore 0 FK violations |
| 11 | Production Dependency Security (`npm audit --omit=dev`) | **PASS** | **0 vulnerabilities** (`next@16.4.6`, `zod@4.6.7`) + Security Headers (CSP, XFO, nosniff) + CSRF Origin guard |
| 12 | Bilingual TH/EN + Official Brand Logo & Instagram | **PASS** | ติดตั้ง `public/brand/sowess-logo-official.jpg` (`844×360`) + `https://www.instagram.com/sowess.bkk/` + SEO (`robots.txt`, `sitemap.xml`) |

### ส่วนที่รอเจ้าของแบรนด์ดำเนินการก่อนกด Go-Live (Owner Pre-Launch Gates)
| # | รายการที่รอเจ้าของแบรนด์ | สถานะ |
| :-: | :--- | :---: |
| A | ตัดสินใจ **`D-01`** (Cloudflare R2 ต้องผูกบัตร vs Supabase Free Storage 1 GB ไม่ผูกบัตร) | **PENDING OWNER** |
| B | ตัดสินใจ **`D-02`** (โดเมนฟรี `*.workers.dev` vs Custom Domain ของแบรนด์) | **PENDING OWNER** |
| C | ตรวจสอบและอนุมัติข้อความนโยบาย 5 หน้า (PDPA, Terms, Shipping, Pre-Order, Returns) ใน `src/app/[locale]/policies/[slug]/page.tsx` ร่วมกับผู้เชี่ยวชาญกฎหมาย/บัญชี | **PENDING OWNER** |
| D | ลบ/Archive ข้อมูลสินค้าจำลอง (`is_synthetic=1`) และเพิ่มสินค้าจริง + ภาพสินค้าจริง (`3:4`) + ภาพ Campaign Hero | **PENDING OWNER** |
| E | ตั้งค่า **ค่าจัดส่งจริง**, **บัญชีธนาคาร & PromptPay QR จริง** ใน `/admin/settings` และเปิดสวิตช์แสดงผลเมื่อพร้อมรับเงินจริง | **PENDING OWNER** |
| F | ทบทวน Free-Tier Quotas ล่าสุดก่อน Deploy และอนุมัติ **Go-Live** เป็นลายลักษณ์อักษร | **PENDING OWNER** |

---

## 2. Production Secrets & Environment Setup (เมื่อได้รับอนุมัติ Deploy)

ตั้งค่าเฉพาะใน Secret Store ของแพลตฟอร์ม (ห้ามใส่ใน Git):
- `APP_ENV=production`
- `APP_BASE_URL=https://<your-approved-domain>`
- `SESSION_SECRET=<32+ byte cryptographically random hex>`
- `GUEST_ORDER_TOKEN_PEPPER=<32+ byte cryptographically random hex>`
- Bindings บน Cloudflare Workers: `DB` (Cloudflare D1 Production) และ `PRIVATE_SLIPS_BUCKET` (ตามมติ `D-01`)
- **CI Build Recommendation (ADR-007):** ใช้ **GitHub Actions (Linux runner ฟรี 2,000 นาที/เดือน)** รัน `npm run build && npm run cf:build` เพื่อหลีกเลี่ยงข้อจำกัด OpenNext บน Windows

---

## 3. Incident Response & Rollback Runbook

1. **Application Bug / Bad Release:** Rollback กลับไปยัง Deployment เวอร์ชันก่อนหน้าทันทีผ่าน Cloudflare Workers / Netlify Deployment History
2. **Database Migration Failure:**
   - สำรองฐานข้อมูลก่อน Migration ทุกครั้ง (`wrangler d1 export <DB> --remote --output ./backups/...sql`)
   - กู้คืนผ่าน Cloudflare D1 Time Travel (ย้อนได้ 7 วันบน Free Tier) หรือนำเข้า SQL/Snapshot ตาม [BACKUP_RESTORE.md](./BACKUP_RESTORE.md) และตรวจ `PRAGMA foreign_key_check` (`0` violations)
3. **Free-Tier Quota Spike / Viral Drop:**
   - ปิดสวิตช์รับชำระเงินใน `/admin/settings` ชั่วคราวหากจำเป็น และห้ามเปิด paid auto-upgrade โดยไม่ได้รับอนุมัติจากเจ้าของแบรนด์
4. **Suspected Admin Compromise:**
   - ปิดบัญชีที่สงสัยใน `/admin/users` (ระบบเพิกถอน Session ทันที), ตรวจสอบ `audit_logs`, เปลี่ยนรหัสผ่านและหมุนเวียน `SESSION_SECRET`
