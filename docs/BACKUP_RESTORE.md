# แผนการสำรองข้อมูล การส่งออก และการกู้คืน (Backup, Export & Restore)

**สถานะเอกสาร:** Phase 0 Baseline — ผ่านการทดสอบ SQL Export & Restore บน SQLite ในเครื่องแล้ว (ดูบันทึกผลใน `docs/QA_TEST_PLAN.md`)

---

## 1. หลักการสำรองข้อมูลในงบ 0 บาท

- **ห้ามถือว่า Free Tier Database เป็นระบบ Backup ในตัว** แม้ Cloudflare D1 จะมี Time Travel 7 วัน แต่ต้องมีการ Export ข้อมูลออกมานอกระบบอย่างสม่ำเสมอ
- ห้าม Commit ไฟล์สำรองข้อมูล (`.sql`, `.sqlite`, `.csv` ที่มีข้อมูลลูกค้าจริง) ขึ้น Git Repository เด็ดขาด (ป้องกันไว้แล้วใน `.gitignore`)

---

## 2. ขั้นตอนการสำรองข้อมูล (Backup & Export)

### กรณีใช้ Cloudflare D1 (Option A / B1)
1. **Manual SQL Dump ผ่าน Wrangler CLI** (แนะนำทำอย่างน้อยสัปดาห์ละ 1 ครั้ง และก่อน Schema Migration ทุกครั้ง):
   ```bash
   npx wrangler d1 export <DATABASE_NAME> --remote --output ./backups/d1-backup-YYYY-MM-DD.sql
   ```
2. **D1 Time Travel (7 วันบน Free Tier):** ใช้กู้คืนกรณีฉุกเฉินระยะสั้นภายใน 7 วัน
3. **CSV Export ผ่านหน้า Admin Dashboard (P0):** เจ้าของร้านสามารถกด Export ตารางสินค้า (`/api/admin/export/products`) และคำสั่งซื้อ (`/api/admin/export/orders`) เป็น CSV พร้อม UTF-8 BOM และป้องกัน CSV Formula Injection ได้ตลอดเวลา
4. **Local Snapshot Backup & Restore Verification CLI:**
   ```bash
   npm run db:backup:local
   ```
   สคริปต์จะสร้างไฟล์สำรองใน `./backups/` (ถูกกันไว้ใน `.gitignore`) และทดสอบกู้คืนลงฐานข้อมูลใหม่พร้อมตรวจ `PRAGMA foreign_key_check` (`0` violations) ทันทีโดยอัตโนมัติ

### กรณีใช้ Supabase PostgreSQL (Option B2)
- ใช้ `pg_dump` (หรือ Supabase CLI dump) สำรองเป็นไฟล์ SQL แบบสม่ำเสมอ เนื่องจากแผน Free ของ Supabase ไม่มี Automated Daily Backups ในตัว

---

## 3. ขั้นตอนการกู้คืนฐานข้อมูล (Restore) และข้อควรระวังที่พบจากการทดสอบ Phase 0

> **ข้อค้นพบสำคัญจากการทดสอบจริงใน Phase 0:**  
> ไฟล์ SQL dump ที่สร้างจาก SQLite (`iterdump` / SQL dump) เรียงลำดับตารางตามตัวอักษร ทำให้คำสั่ง `INSERT` ของตารางลูกอาจรันก่อนการสร้างตารางแม่ หากเปิด `PRAGMA foreign_keys = ON` ไว้ขณะกู้คืนจะเกิด Error (`no such table`)

**ขั้นตอนกู้คืนที่ถูกต้อง (SQLite / D1):**
1. สร้างฐานข้อมูลปลายทางใหม่ที่ว่างเปล่า (ทดสอบใน Staging/Local ก่อนเสมอ ห้ามทับ Production โดยไม่ตรวจสอบ)
2. ครอบคำสั่งกู้คืนด้วย:
   - ปิด FK ชั่วคราวขณะนำเข้า: `PRAGMA foreign_keys = OFF;`
   - นำเข้าไฟล์ SQL dump
   - เปิด FK กลับ: `PRAGMA foreign_keys = ON;`
   - ตรวจสอบความสมบูรณ์ของ Foreign Key ทันที: `PRAGMA foreign_key_check;` (**ต้องได้ผลลัพธ์ 0 แถว**)
3. ตรวจสอบจำนวนแถว (`COUNT(*)`) ของตารางสำคัญ (`products`, `product_variants`, `orders`, `order_items`, `payment_submissions`, `audit_logs`) เทียบกับต้นทาง

---

## 4. การสำรองสื่อและสลิป (Media & Private Slips)

- รูปสินค้าสาธารณะ: เก็บไฟล์ต้นฉบับไว้ในเครื่องของเจ้าของแบรนด์ด้วยเสมอ (Source of truth ของภาพสินค้าอยู่ที่เจ้าของ)
- สลิปโอนเงินส่วนตัว: ส่งออกรายงานการตรวจสอบยอดคู่กับไฟล์สลิปตามรอบบัญชี ก่อนลบตามนโยบาย Retention ใน `docs/PRIVACY_DATA_MAP.md`
