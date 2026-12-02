# SOWESS BKK — Phase 1: Sitemap & Core User Flows

**สถานะ:** Phase 1 — UX / UI Design *(รอเจ้าของแบรนด์อนุมัติงานออกแบบ — ยังไม่มีการเขียนโค้ดระบบหรือ Backend)*  
**แบรนด์:** **SOWESS BKK**  
**ภาษาที่รองรับ:** ไทย (`/th/...`) และ อังกฤษ (`/en/...`)  
**มติธุรกิจที่ผูกเข้ากับการออกแบบแล้ว:**
- `D-03`: จองสต็อกพร้อมส่งสำหรับออเดอร์ค้างชำระ **2 ชั่วโมง (120 นาที)**
- `D-04`: ตะกร้าผสม (พร้อมส่ง + พรีออเดอร์) **จัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อม**
- `D-05`: **เลื่อนระบบบัญชีลูกค้าจนกว่าจะมี Custom Domain** (เฟสแรกเน้น Guest Checkout + Secure Guest Order Lookup)

---

## 1. โครงสร้างเว็บไซต์ฉบับสมบูรณ์ (Full Sitemap)

```mermaid
flowchart TD
    ROOT["SOWESS BKK (/[locale]: /th หรือ /en)"]

    ROOT --> HOME["/ — Homepage\n(Brand Identity & Campaign)"]
    ROOT --> SHOP["/shop — Shop All\n(Clean Product Grid)"]
    SHOP --> COLL["/collections/[slug]\n(New Arrivals / Ready to Ship / Pre-Order / Capsules)"]
    SHOP --> PDP["/products/[slug]\n(Product Detail + Size Guide)"]

    ROOT --> CART["Cart Drawer (Global) & /cart\n(Ready-to-Ship / Pre-Order / Mixed Notice)"]
    CART --> CHECKOUT["/checkout\n(Guest Checkout — Single Page)"]
    CHECKOUT --> ORDER["/order/[ref]?token=...\n(Order Confirmation + Bank/QR + Slip Upload + Tracking)"]
    ROOT --> LOOKUP["/track-order\n(Guest Order Lookup Entry)"]

    ROOT --> BRAND["/about — Brand Story (P1)\n/lookbook — Campaign Lookbook (P1)"]
    ROOT --> POLICIES["/policies/*\nprivacy | terms | shipping | preorder | returns"]

    ADMIN["/admin (Protected — Server-side Auth + RBAC)"]
    ADMIN --> AD_DASH["/admin — Operational Overview"]
    ADMIN --> AD_PROD["/admin/products — Products, Variants & Pre-Order"]
    ADMIN --> AD_ORD["/admin/orders — Orders, Private Slip Review & Tracking"]
    ADMIN --> AD_SET["/admin/settings — Bank/QR, Shipping, 2h TTL, TH/EN Copy, CSV Export"]
    ADMIN --> AD_USR["/admin/users — RBAC Foundation (Future Staff)"]
```

---

## 2. โครงสร้างการนำทาง (Navigation Architecture)

### Desktop Header (`1440px`, ความสูง `64px`, Sticky Minimal)
- **ฝั่งซ้าย (Primary Nav):** `SHOP` | `NEW ARRIVALS` | `PRE-ORDER` | `ABOUT` *(P1 ซ่อนได้จนกว่าเจ้าของจะมีเนื้อหา)*
- **ตรงกลาง (Brand Mark):** โลโก้ **SOWESS BKK** (คลิกกลับ `/[locale]`)
- **ฝั่งขวา (Utilities):**
  - `SEARCH` (เปิด Minimal Full-width Search Overlay)
  - `TH | EN` (สลับภาษาโดยคงหน้าเดิมและ URL path เดิม)
  - `BAG (N)` (เปิด Slide-over Cart Drawer — ไม่มีปุ่ม Login/Account ในเฟสแรกตาม `D-05` ทำให้ Header สะอาดมาก)

### Mobile Header (`390px`, ความสูง `56px`, Sticky)
- **ซ้าย:** Hamburger Menu (`=`) เปิด Full-height Minimal Navigation Drawer (มีลิงก์ Shop, Ready to Ship, Pre-Order, Track Order, Policies และปุ่มสลับ `TH | EN` ด้านล่าง)
- **กลาง:** โลโก้ **SOWESS BKK**
- **ขวา:** Search Icon (`Q`) + Bag Icon พร้อมตัวเลขจำนวนชิ้น (`BAG (N)`)

---

## 3. เส้นทางผู้ใช้หลัก (Core User Flows)

### Flow 1: ค้นพบสินค้า → เลือกตัวเลือก → ตะกร้า (รองรับพร้อมส่ง / พรีออเดอร์ / ตะกร้าผสม)

```mermaid
flowchart LR
    A["Homepage / Shop"] --> B["Product Detail (PDP)"]
    B --> C{"ประเภทสินค้า"}
    C -->|"Ready to Ship"| D["เลือกสี/ไซส์\nแสดงสถานะพร้อมส่ง"]
    C -->|"Pre-Order"| E["เลือกสี/ไซส์\nแสดงรอบจัดส่งโดยประมาณ + เงื่อนไขพรีออเดอร์"]
    D --> F["กด ADD TO BAG"]
    E --> F
    F --> G["เปิด Slide-over Cart Drawer"]
    G --> H{"มีทั้งพร้อมส่ง\nและพรีออเดอร์?"}
    H -->|"ใช่ (Mixed Cart)"| I["แสดงแถบแจ้งเตือน D-04:\nส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อม"]
    H -->|"ไม่ใช่"| J["แสดงสรุปยอดเบื้องต้น"]
    I --> K["กด PROCEED TO CHECKOUT"]
    J --> K
```

### Flow 2: Guest Checkout → จองสต็อก 2 ชม. → โอนเงิน/QR → อัปโหลดสลิปส่วนตัว

```mermaid
flowchart TD
    A["หน้า /checkout (Guest Checkout)"] --> B["กรอกชื่อ, เบอร์โทร, อีเมล(ไม่บังคับ), ที่อยู่จัดส่งไทย"]
    B --> C["ตรวจสอบยอดรวม (ราคา + ค่าส่งจากเซิร์ฟเวอร์)\nและรับทราบเวลาจองสต็อก 2 ชั่วโมง (D-03)"]
    C --> D["กด CONFIRM ORDER (ส่งพร้อม Idempotency-Key)"]
    D --> E{"เซิร์ฟเวอร์ตรวจสต็อก\nและจองแบบ Atomic"}
    E -->|"สต็อกหมดระหว่างทำรายการ"| F["แจ้งเตือนชัดเฉพาะรายการที่หมด\nให้กลับไปแก้ไขตะกร้า"]
    E -->|"สำเร็จ"| G["สร้างออเดอร์สถานะ:\nPayment: awaiting_payment\nFulfilment: unfulfilled\nExpiry: +2 ชั่วโมง"]
    G --> H["แสดงหน้า /order/[ref]?token=...\n1) เลขออเดอร์ + ปุ่มคัดลอกลิงก์ติดตาม\n2) ข้อมูลบัญชีธนาคาร & QR ของ SOWESS BKK\n3) นาฬิกานับถอยหลัง 2 ชม.\n4) กล่องอัปโหลดสลิปส่วนตัว"]
    H --> I["ลูกค้าโอนเงินและอัปโหลดสลิป\n(JPG/PNG/WebP <= 5 MB)"]
    I --> J["Payment เปลี่ยนเป็น: payment_review\n(ยังไม่เปลี่ยนเป็น paid อัตโนมัติ)"]
```

### Flow 3: แอดมินตรวจสลิป → ยืนยันยอด → จัดส่งและใส่เลขพัสดุ

```mermaid
flowchart LR
    A["Admin Login\n(/admin)"] --> B["รายการออเดอร์รอตรวจ\n(Payment: payment_review)"]
    B --> C["เปิดดูรายละเอียดออเดอร์ +\nสลิปจาก Private Storage"]
    C --> D{"เทียบยอดเงินเข้าจริง\nในแอปธนาคารของร้าน"}
    D -->|"ยอดตรงจริง"| E["กด Mark Paid\nPayment -> paid\n(บันทึก Audit Log)"]
    D -->|"ยอดไม่ตรง/สลิปไม่ชัด"| F["กด Needs Review / Rejected\nพร้อมระบุเหตุผล (Audit Log)"]
    E --> G["แพ็กสินค้า\nFulfilment -> processing"]
    G --> H["จัดส่งแล้ว\nกรอกชื่อขนส่ง + เลขพัสดุ\nFulfilment -> shipped"]
    H --> I["ลูกค้าดูสถานะ + เลขพัสดุได้ทันที\nผ่านลิงก์ /order/[ref]?token=..."]
```

---

## 4. สถานะขอบเขต Edge Cases ที่ออกแบบรองรับใน UX

- **ออเดอร์หมดอายุ 2 ชั่วโมง:** หน้า `/order/[ref]` แสดงสถานะชัดเจนว่า *"หมดเวลาชำระเงินตามรอบจองสต็อก 2 ชั่วโมง — ออเดอร์ถูกยกเลิกและคืนสต็อกแล้ว"* พร้อมปุ่มกลับไปหน้า Shop เพื่อสั่งซื้อใหม่
- **สลิปถูกขอตรวจสอบเพิ่ม (`needs_review` / `rejected`):** หน้า `/order/[ref]` แสดงข้อความแนะนำให้ลูกค้าอัปโหลดสลิปใหม่หรือติดต่อช่องทางซัพพอร์ตของ SOWESS BKK
- **สินค้าหมดทุกไซส์ (`SOLD OUT`):** ปุ่ม `ADD TO BAG` ปรับเป็น `SOLD OUT` (Disabled, โทนเทาเรียบ) โดยยังคงเปิดให้ลูกค้าดูภาพ Editorial และรายละเอียดสินค้าได้
