# เอกสารความปลอดภัยและแบบจำลองภัยคุกคาม (Security & Threat Model)

**สถานะเอกสาร:** Phase 0 Baseline  
**หลักการหลัก:** บังคับใช้การตรวจสอบสิทธิ์และการคำนวณทั้งหมดฝั่งเซิร์ฟเวอร์ (Server-side enforcement) ห้ามเชื่อข้อมูลจากเบราว์เซอร์

---

## 1. แบบจำลองภัยคุกคาม (Threat Model)

| รหัส | ภัยคุกคาม | ระดับความรุนแรง | มาตรการป้องกันเชิงสถาปัตยกรรม |
| :---: | :--- | :---: | :--- |
| T-01 | แก้ไขราคา สต็อก ส่วนลด หรือค่าส่งจากฝั่ง Client | Critical | เซิร์ฟเวอร์ดึงราคาจาก `product_variants.price_satang` และคำนวณยอดรวมใหม่ทั้งหมดทุกครั้งที่ Checkout |
| T-02 | สั่งซื้อพร้อมกันจนสต็อกติดลบ (Race Condition / Overselling) | High | ใช้ Conditional Atomic SQL Update (`ready_stock_qty - reserved_qty >= qty`) ภายใน Transaction และบังคับ `CHECK (reserved_qty <= ready_stock_qty)` *(ผ่านการทดสอบ Spike แล้ว)* |
| T-03 | ส่งคำสั่งซื้อซ้ำจากปุ่มกดเบิ้ลหรือ Network Retry | High | บังคับ `Idempotency-Key` แบบ Unique บนตาราง `orders` *(ผ่านการทดสอบ Spike แล้ว)* |
| T-04 | สลิปโอนเงินปลอม / ใช้สลิปเดิมซ้ำ | Critical | สลิปเป็นเพียงหลักฐานรอตรวจ (`payment_review`) มีเพียงแอดมินที่ได้รับสิทธิ์เท่านั้นที่เปลี่ยนเป็น `paid` หลังเช็กยอดเงินจริงในบัญชีธนาคาร พร้อม Audit Log |
| T-05 | อัปโหลดไฟล์อันตรายแทนสลิป (SVG XSS, Script, ไฟล์ขนาดใหญ่เกิน) | High | ตรวจ MIME allowlist (`image/jpeg`, `image/png`, `image/webp`) + ตรวจ **Magic Bytes** จริง + จำกัดขนาดสูงสุด 5 MB + เก็บนอก Public folder + ส่งออกพร้อม `X-Content-Type-Options: nosniff` และ `Content-Disposition: attachment` *(ผ่านการทดสอบ Spike แล้ว)* |
| T-06 | คาดเดาเลขออเดอร์เพื่อเข้าถึงข้อมูลลูกค้าอื่น (IDOR / Enumeration) | High | ใช้ `order_ref` แบบสุ่มไม่เรียงลำดับ ร่วมกับ Access Token ความยาวสูง (เก็บเฉพาะ SHA-256 hash ใน DB) และใส่ Rate Limiting |
| T-07 | เข้าถึงหน้าหรือ API แอดมินโดยไม่มีสิทธิ์ / Privilege Escalation | Critical | ตรวจ Session + RBAC Permission ฝั่งเซิร์ฟเวอร์ทุก Admin Route/Server Action ใช้คุกกี้ `HttpOnly`, `Secure`, `SameSite=Lax` และ CSRF protection |
| T-08 | รหัสผ่านอ่อนแอ, ช่องโหว่ Session หรือการเข้าถึงข้อมูลข้ามลูกค้า (Customer IDOR) | Critical | เข้ารหัสรหัสผ่านด้วย Web Crypto `PBKDF2-SHA256` (100,000 iterations + random salt 16 bytes, ไม่เก็บ Plaintext), แยกคุกกี้ `sowess_customer_session` จาก `sowess_admin_session` (`HttpOnly`, `SameSite=Lax`, `Secure` ใน prod), บังคับ `WHERE customer_id = session.customerId` ทุก Query (โปรไฟล์/ที่อยู่/ออเดอร์/สลิป), ลิงก์รีเซ็ตรหัสผ่านเก็บเฉพาะ SHA-256 hash หมดอายุใน 15 นาทีและใช้ครั้งเดียว, เพิกถอน Session อื่นเมื่อเปลี่ยน/รีเซ็ตรหัสผ่าน และจำกัดอัตราการล็อกอิน |
| T-09 | ความลับ (Secrets) หรือข้อมูลลูกค้าจริงรั่วไหล | Critical | `.gitignore` บล็อก `.env*`, `.dev.vars`, `*.sqlite`, `backups/` เก็บ Secret ใน Platform Secret Store เท่านั้น และใช้ข้อมูลจำลอง (Synthetic data) ใน Dev/Test |

---

## 2. เมทริกซ์สิทธิ์ตามบทบาท (RBAC Foundation)

| Permission Code | Owner (เฟสแรก) | Store Manager *(อนาคต)* | Order Fulfilment *(อนาคต)* | Catalogue Editor *(อนาคต)* |
| :--- | :---: | :---: | :---: | :---: |
| `products:write` | อนุญาต | อนุญาต | — | อนุญาต |
| `inventory:adjust` | อนุญาต | อนุญาต | — | — |
| `orders:read` | อนุญาต | อนุญาต | อนุญาต | — |
| `payments:verify` | อนุญาต | อนุญาต | — | — |
| `fulfilment:update` | อนุญาต | อนุญาต | อนุญาต | — |
| `settings:payment_write` | อนุญาต | — | — | — |
| `data:export` | อนุญาต | — | — | — |
| `admins:manage` | อนุญาต | — | — | — |

---

## 3. รายการการกระทำที่ต้องบันทึกใน `audit_logs`

- การเปลี่ยนราคา, สต็อก, หรือสถานะสินค้า/พรีออเดอร์
- การเปลี่ยน `payment_status` (`paid`, `rejected`, `needs_review`, `refunded`)
- การเปลี่ยน `fulfilment_status` และการเพิ่ม/แก้เลขพัสดุ
- การคืนสต็อกอัตโนมัติเมื่อหมดเวลาจอง
- การแก้ไขข้อมูลบัญชีธนาคาร/QR และค่าจัดส่ง
- การเปลี่ยนสิทธิ์แอดมินและการ Export ข้อมูล

---

## 4. Rate Limiting เป้าหมาย (Endpoint Protection)

- Admin Login / Customer Login: จำกัดจำนวนครั้งต่อ IP และต่อบัญชี (เช่น 5–10 ครั้ง / 15 นาที)
- Guest Checkout (`POST`): จำกัดต่อ IP + บังคับ `Idempotency-Key`
- Guest Order Lookup: จำกัดต่อ IP เพื่อป้องกันการสุ่มโทเค็น
- Payment Slip Upload: จำกัดจำนวนครั้งต่อออเดอร์ (เช่น ไม่เกิน 5 ครั้ง/ออเดอร์) และต่อ IP เพื่อป้องกัน Storage Abuse
