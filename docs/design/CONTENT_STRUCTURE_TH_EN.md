# SOWESS BKK — Phase 1: โครงสร้างเนื้อหา 2 ภาษา (Bilingual Content Structure TH / EN)

**สถานะ:** Phase 1 — โครงสร้างข้อความ UI สำหรับงานออกแบบ *(ข้อความทางกฎหมาย นโยบาย ข้อความแบรนด์ และรายละเอียดสินค้าจริงต้องได้รับ/ตรวจสอบจากเจ้าของแบรนด์ก่อนเปิดใช้งานจริง)*

---

## 1. หลักการจัดการ 2 ภาษา (TH / EN)

- **URL Routing:** แยกเส้นทางภาษาชัดเจน `/th/...` และ `/en/...` เพื่อให้ SEO ถูกต้องและไม่ปะปนภาษาในหน้าเดียวกัน
- **Currency & Date Formatting:**
  - ราคา: แสดง `THB 1,290` (EN) และ `฿1,290` หรือ `THB 1,290` (TH — เลือกให้สม่ำเสมอทั่วเว็บ แนะนำ `THB 1,290` เพื่อคุมบุคลิก Minimal Luxury Streetwear)
  - วันที่/เวลา: รูปแบบ locale ไทย (`2 ธ.ค. 2569 18:00 น.` หรือ ค.ศ. ตามที่เจ้าของต้องการ) และอังกฤษ (`2 Dec 2026, 18:00`)
- **Zero Untranslated Fallbacks:** ทุกหน้า P0, ป้ายสถานะ, ข้อความ Error, ออเดอร์ และฟอร์ม Checkout ต้องมีคู่คำ TH/EN ครบ 100%

---

## 2. ตารางข้อความหลักของอินเทอร์เฟซ (Core UI Copy Map)

| ตำแหน่ง / สถานะ | ภาษาอังกฤษ (EN) | ภาษาไทย (TH) |
| :--- | :--- | :--- |
| **Brand Signature (Official)** | `SOWESS BKK — "Sow the thought. Wear the truth."` | `SOWESS BKK — "Sow the thought. Wear the truth."` *(คงสโลแกนต้นฉบับภาษาอังกฤษ)* |
| **Navigation** | `SHOP` / `NEW ARRIVALS` / `PRE-ORDER` / `ABOUT` / `TRACK ORDER` | `สินค้าทั้งหมด` / `สินค้ามาใหม่` / `พรีออเดอร์` / `เกี่ยวกับเรา` / `ติดตามออเดอร์` |
| **Availability: Ready** | `READY TO SHIP` | `พร้อมส่ง` |
| **Availability: Pre-Order** | `PRE-ORDER` | `พรีออเดอร์` |
| **Availability: Sold Out** | `SOLD OUT` | `สินค้าหมด` |
| **Mixed Cart Notice (`D-04`)** | `This order includes pre-order items. All items will ship together once pre-order items are ready.` | `ออเดอร์นี้มีสินค้าพรีออเดอร์ สินค้าทั้งหมดจะจัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง` |
| **Reservation Notice (`D-03`)** | `Ready-to-ship stock is reserved for 2 hours after order confirmation.` | `ระบบจะจองสต็อกสินค้าพร้อมส่งไว้ให้เป็นเวลา 2 ชั่วโมงหลังยืนยันคำสั่งซื้อ` |
| **Slip Review Disclaimer** | `Uploading a slip submits it for manual verification. Your order will be marked Paid once our team confirms the bank transfer.` | `การอัปโหลดสลิปเป็นการส่งหลักฐานเพื่อตรวจสอบ ระบบจะเปลี่ยนสถานะเป็นชำระเงินแล้วเมื่อแอดมินตรวจสอบยอดเงินเข้าบัญชีเรียบร้อย` |
| **Payment: Awaiting** | `Awaiting Payment` | `รอชำระเงิน` |
| **Payment: Review** | `Payment Under Review` | `รอตรวจสอบการชำระเงิน` |
| **Payment: Paid** | `Paid` | `ชำระเงินแล้ว` |
| **Payment: Needs Review** | `Needs Additional Review` | `ต้องการข้อมูลตรวจสอบเพิ่มเติม` |
| **Payment: Rejected** | `Payment Rejected` | `การชำระเงินไม่ผ่านการตรวจสอบ` |
| **Payment: Refunded** | `Refunded` | `คืนเงินแล้ว` |
| **Fulfilment: Unfulfilled** | `Unfulfilled` | `ยังไม่จัดส่ง` |
| **Fulfilment: Processing** | `Preparing Order` | `กำลังเตรียมจัดส่ง` |
| **Fulfilment: Shipped** | `Shipped` | `จัดส่งแล้ว` |
| **Fulfilment: Completed** | `Completed` | `สำเร็จ` |
| **Fulfilment: Cancelled** | `Cancelled` | `ยกเลิกแล้ว` |
| **Expired Order Message** | `This order expired after the 2-hour payment window and reserved stock has been released.` | `คำสั่งซื้อนี้หมดเวลาชำระเงินภายใน 2 ชั่วโมงแล้ว และระบบได้คืนสต็อกสินค้าเรียบร้อย` |

---

## 3. ช่องเนื้อหาที่รอเจ้าของแบรนด์จัดส่ง (`[OWNER INPUT REQUIRED]`)

ห้ามสร้างหรือแต่งข้อความต่อไปนี้แทนเจ้าของแบรนด์:
1. **Extended Brand Story** (TH & EN) สำหรับหน้า About *(สโลแกนหลัก `"Sow the thought. Wear the truth."` ได้รับยืนยันจากเจ้าของแบรนด์แล้ว)*
2. **Product Titles, Descriptions, Fabric Details, Care Instructions & Size Charts** (TH & EN)
3. **Pre-Order Dispatch Windows & Pre-Order Terms** ของแต่ละรายการ
4. **Shipping Fees, Delivery Areas & Processing Times**
5. **Bank Account Details & PromptPay/Bank QR Image**
6. **Legal & Policy Pages (ต้องให้เจ้าของตรวจสอบก่อนเผยแพร่):**
   - Privacy Policy (PDPA) — TH & EN
   - Terms of Service — TH & EN
   - Shipping Policy — TH & EN
   - Pre-Order Policy — TH & EN
   - Returns & Refunds Policy — TH & EN
   - Official Customer Support Contact & Social Links
