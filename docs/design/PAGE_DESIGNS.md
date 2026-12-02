# SOWESS BKK — Phase 1: Mobile & Desktop Page Designs (All 7 Concepts)

**สถานะ:** Phase 1 — UX / UI Page Design Concepts *(รอเจ้าของแบรนด์อนุมัติ — ยังไม่มีการเขียนโค้ดหรือใช้ข้อมูลสินค้า/บัญชีธนาคารจริง)*  
**หมายเหตุ:** ช่องที่มีข้อความ `[PLACEHOLDER]` คือจุดที่รอไฟล์โลโก้ ภาพถ่ายสินค้า ข้อความแบรนด์ และข้อมูลบัญชีธนาคาร/QR จริงจากเจ้าของแบรนด์

---

## 1. Homepage — Brand Identity & Editorial Campaign

**เป้าหมายของหน้า:** สร้างความประทับใจแรกแบบ **Minimal Luxury Streetwear** ด้วยภาพถ่าย Editorial ขนาดใหญ่ สลับจังหวะพื้นที่ว่างสะอาดตา และนำเข้าสู่การเลือกซื้อพร้อมส่ง/พรีออเดอร์ได้ภายใน 1 คลิก

### Desktop (`1440px`)
```text
+----------------------------------------------------------------------------------+
| [SHOP]  [NEW]  [PRE-ORDER]  [ABOUT]     SOWESS BKK       [SEARCH] [TH|EN] BAG(0) |
+----------------------------------------------------------------------------------+
|                                                                                  |
|                [ PLACEHOLDER: FULL-BLEED HERO CAMPAIGN 16:9 ]                    |
|                    (Dark/Moody or Clean Studio Streetwear)                       |
|                                                                                  |
|   [PLACEHOLDER: DROP / CAMPAIGN TITLE]                                           |
|   [PLACEHOLDER: 1-line Bilingual Subtitle]                                       |
|   [ EXPLORE DROP ]    [ SHOP ALL ]                                               |
|                                                                                  |
+----------------------------------------------------------------------------------+
| (Section BG: #FFFFFF | Padding Y: 96px)                                          |
|                                                                                  |
|  NEW ARRIVALS                                                      VIEW ALL ->   |
|  +-----------------+  +-----------------+  +-----------------+  +--------------+ |
|  | [PLACEHOLDER]   |  | [PRE-ORDER]     |  | [PLACEHOLDER]   |  | [SOLD OUT]   | |
|  |  3:4 Portrait   |  |  3:4 Portrait   |  |  3:4 Portrait   |  |  3:4 Portrait| |
|  |  (Hover: Img 2) |  |  (Hover: Img 2) |  |  (Hover: Img 2) |  |              | |
|  +-----------------+  +-----------------+  +-----------------+  +--------------+ |
|  [Item Title]         [Item Title]         [Item Title]         [Item Title]     |
|  THB X,XXX            THB X,XXX            THB X,XXX            THB X,XXX        |
|  ● Ready to Ship      Pre-Order (ETA TBD)  ● Ready to Ship      Sold Out         |
+----------------------------------------------------------------------------------+
| (Section BG: #F7F6F3 | 2-Column Editorial Split 50/50)                           |
|  +------------------------------------+  +------------------------------------+  |
|  | [PLACEHOLDER: EDITORIAL 4:5]       |  | [PLACEHOLDER: EDITORIAL 4:5]       |  |
|  | READY TO SHIP                      |  | PRE-ORDER CAPSULE                  |  |
|  | [ SHOP READY TO SHIP -> ]          |  | [ EXPLORE PRE-ORDER -> ]           |  |
|  +------------------------------------+  +------------------------------------+  |
+----------------------------------------------------------------------------------+
| (Section BG: #141414 + Subtle 3% Grain | Text: #FAFAFA | Spacious Statement)     |
|                                                                                  |
|                [ WHITE DISTRESSED "SOWESS" LOGO — >= 36px ]                      |
|                    "Sow the thought. Wear the truth."                            |
|                             [ ABOUT SOWESS BKK ]                                 |
+----------------------------------------------------------------------------------+
| (Footer BG: #0A0A0A + Subtle Grain | Text: #FAFAFA / #A3A3A3)                    |
| [SOWESS Distressed White]| SHOP       | POLICIES                  | CONNECT      |
| "Sow the thought.        | Shop All   | Privacy Policy (PDPA)     | [IG TBD]     |
|  Wear the truth."        | Ready      | Terms of Service          | [LINE TBD]   |
|                          | Pre-Order  | Shipping & Pre-Order      | [TikTok TBD] |
|                          | Track Order| Returns & Refunds         |              |
| -------------------------------------------------------------------------------- |
| © 2026 SOWESS BKK                                                Language: TH|EN |
+----------------------------------------------------------------------------------+
```

### Mobile (`390px`)
```text
+-----------------------------------+
| [=]        SOWESS BKK   [Q] [B:0] |
+-----------------------------------+
| [ PLACEHOLDER: HERO 4:5 (76vh) ]  |
|                                   |
| [CAMPAIGN TITLE]                  |
| [ SHOP NOW ]                      |
+-----------------------------------+
| NEW ARRIVALS            ALL ->    |
| +--------------+ +--------------+ |
| | 3:4 Portrait | | [PRE-ORDER]  | |
| |              | | 3:4 Portrait | |
| +--------------+ +--------------+ |
| [Item Title]     [Item Title]     |
| THB X,XXX        THB X,XXX        |
+-----------------------------------+
| [ SPLIT CARD 1: READY TO SHIP ]   |
| [ SPLIT CARD 2: PRE-ORDER ]       |
+-----------------------------------+
| DARK BRAND STATEMENT (#161616)    |
+-----------------------------------+
| DARK FOOTER (#0A0A0A, Accordions) |
+-----------------------------------+
```

---

## 2. Shop / Collection Page — Clean Product Grid

**เป้าหมายของหน้า:** ค้นหา กรอง และเปรียบเทียบสินค้าได้เร็วบนพื้น `#FFFFFF` สะอาดตา แยก Ready-to-Ship กับ Pre-Order ชัดตั้งแต่หน้า Grid

### Desktop (`1440px`)
```text
+----------------------------------------------------------------------------------+
| STICKY HEADER (BG: #FFFFFF, Border-bottom: 1px #E2E1DD)                          |
+----------------------------------------------------------------------------------+
|  SHOP ALL (หรือชื่อ Collection)                                      XX ITEMS     |
|----------------------------------------------------------------------------------|
|  [ ALL ]  [ READY TO SHIP ]  [ PRE-ORDER ]  |  [ TOPS ]  [ BOTTOMS ]  [ ACCS ]   |
|  [ Q Search product name / SKU... ]                           [ SORT: NEWEST v ] |
|----------------------------------------------------------------------------------|
|                                                                                  |
|  +-----------------+  +-----------------+  +-----------------+  +--------------+ |
|  | 3:4 Product Img |  | [PRE-ORDER]     |  | 3:4 Product Img |  | [SOLD OUT]   | |
|  |                 |  | 3:4 Product Img |  |                 |  | 3:4 Img      | |
|  +-----------------+  +-----------------+  +-----------------+  +--------------+ |
|  Product Title        Product Title        Product Title        Product Title    |
|  THB X,XXX            THB X,XXX            THB X,XXX            THB X,XXX        |
|  ● Ready to Ship      Pre-Order            ● Ready to Ship      Sold Out         |
|  (• Black  ◦ White)   (• Charcoal)         (• Washed Grey)                       |
+----------------------------------------------------------------------------------+
```

### Mobile (`390px`)
- ด้านบน: ชื่อหน้า + จำนวนสินค้า + แถบ Pill เลื่อนแนวนอน (`ALL` / `READY TO SHIP` / `PRE-ORDER` / หมวดหมู่) + ปุ่ม `FILTER & SORT` (เปิด Bottom Sheet เต็มความสะอาด)
- กริดสินค้า: `2 คอลัมน์` สัดส่วนภาพ `3:4` ช่องว่าง `12px`

---

## 3. Product Detail Page (PDP) — Editorial Gallery + Sticky Purchase Panel

**เป้าหมายของหน้า:** แสดงรายละเอียดเนื้อผ้า/ทรงเสื้อขนาดใหญ่เต็มตา ควบคู่แผงเลือกไซส์ สี และเงื่อนไข Ready-to-Ship / Pre-Order ที่อ่านจบใน 5 วินาที

### Desktop (`1440px` — ซ้าย 60% Gallery เรียงแนวตั้ง / ขวา 40% Sticky Panel)
```text
+----------------------------------------------------------------------------------+
| HOME / SHOP / [CATEGORY] / [PRODUCT TITLE]                                       |
|                                                                                  |
|  +-------------------------------------------+  +------------------------------+ |
|  | [PLACEHOLDER: PRIMARY PHOTO 3:4]          |  | [ ● READY TO SHIP ] หรือ     | |
|  |                                           |  | [ PRE-ORDER ] (Solid Dark)   | |
|  |                                           |  |                              | |
|  +-------------------------------------------+  | [PRODUCT TITLE TH / EN]      | |
|  | [PLACEHOLDER: BACK / FIT SHOT 3:4]        |  | SKU: [PLACEHOLDER]           | |
|  |                                           |  | THB X,XXX                    | |
|  |                                           |  |------------------------------| |
|  +-------------------------------------------+  | COLOR: Washed Black          | |
|  | [PLACEHOLDER: FABRIC / DETAIL SHOT 3:4]   |  | [■ Black] [□ White]          | |
|  |                                           |  |                              | |
|  |                                           |  | SIZE            SIZE GUIDE > | |
|  +-------------------------------------------+  | [ S ] [ M ] [ L ] [/XL/]     | |
|                                                 |  (*XL = Sold Out / Disabled) | |
|                                                 |                              | |
|                                                 | +--------------------------+ | |
|                                                 | | (ถ้าเป็น Pre-Order)      | | |
|                                                 | | PRE-ORDER NOTICE         | | |
|                                                 | | รอบจัดส่งโดยประมาณ: [TBD] | | |
|                                                 | | เงื่อนไข: [จากเจ้าของ]     | | |
|                                                 | +--------------------------+ | |
|                                                 |                              | |
|                                                 | [        ADD TO BAG        ] | |
|                                                 |  (BG: #0A0A0A | Text: #FFF)  | |
|                                                 |                              | |
|                                                 | + DETAILS & FABRIC       [+] | |
|                                                 | + SIZE & FIT             [+] | |
|                                                 | + SHIPPING & PAYMENT     [+] | |
|                                                 | + PRE-ORDER & RETURNS    [+] | |
|                                                 +------------------------------+ |
+----------------------------------------------------------------------------------+
```

### Mobile (`390px`)
- Swipe Gallery (`3:4`, แสดงตัวเลข `1 / 4`, แตะเพื่อ Zoom) → ป้ายสถานะ + ชื่อ + ราคา + SKU → เลือกสี/ไซส์ + ปุ่มเปิด **Size Guide Drawer** → กล่องเงื่อนไข Ready/Pre-Order → Accordions
- **Sticky Bottom Bar (`56px`):** แสดงราคาด้านซ้าย + ปุ่ม `ADD TO BAG` สีดำคมเต็มพื้นที่ด้านขวา (พื้นที่กด >= 48px)

---

## 4. Slide-Over Cart Drawer & Cart Page

**เป้าหมายของหน้า:** ตรวจสอบรายการ แก้จำนวน และเห็นกติกา **ตะกร้าผสม (D-04)** กับ **จองสต็อก 2 ชั่วโมง (D-03)** ก่อนเข้า Checkout

### Desktop Drawer (`440px` ด้านขวา) / Mobile Full-Width Sheet
```text
+---------------------------------------------+
|  YOUR BAG (2)                           [X] |
+---------------------------------------------+
|  [!] MIXED CART NOTICE (แสดงเมื่อมีทั้ง 2 แบบ)|
|  BG: #F7F6F3 | Border-left: 2px #111111     |
|  "ออเดอร์นี้มีสินค้าพรีออเดอร์ สินค้าทั้งหมดจะ  |
|   จัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง" |
+---------------------------------------------+
|  [Img]  [Item 1 Title]             [Remove] |
|  3:4    Washed Black / L                    |
|         ● Ready to Ship                     |
|         [-] 1 [+]                THB X,XXX  |
|---------------------------------------------|
|  [Img]  [Item 2 Title]             [Remove] |
|  3:4    Charcoal / M                        |
|         [PRE-ORDER] Est. Dispatch: [TBD]    |
|         [-] 1 [+]                THB X,XXX  |
+---------------------------------------------+
|  Subtotal                        THB X,XXX  |
|  Shipping            Calculated at checkout |
|  * Unpaid ready-to-ship stock reserved 2h   |
|                                             |
|  [          PROCEED TO CHECKOUT           ] |
|  [            CONTINUE SHOPPING           ] |
+---------------------------------------------+
```

---

## 5. Guest Checkout (`/checkout`) — Minimal Single-Page Flow

**เป้าหมายของหน้า:** จบการสั่งซื้อได้เร็ว ไม่บังคับสมัครสมาชิก (ตาม `D-05`), คำนวณราคา/ค่าส่งจากเซิร์ฟเวอร์ และแจ้งเงื่อนไขครบถ้วนก่อนกดยืนยัน

### Desktop (`1440px` — ซ้าย 58% Form / ขวา 42% Order Summary on `#F7F6F3`)
```text
+----------------------------------------------------------------------------------+
|  <- BACK TO BAG                 SOWESS BKK                             [TH | EN] |
+----------------------------------------------------------------------------------+
|  CHECKOUT (GUEST)                            |  ORDER SUMMARY (BG: #F7F6F3)      |
|                                              |  +------------------------------+ |
|  1. CONTACT INFORMATION                      |  | [Img] Item 1 (Ready)   X,XXX | |
|  [ Full Name *                             ] |  | [Img] Item 2 (Pre)     X,XXX | |
|  [ Phone Number *   ] [ Email (Optional)   ] |  |------------------------------| |
|                                              |  | Subtotal           THB X,XXX | |
|  2. SHIPPING ADDRESS (THAILAND)              |  | Shipping           THB   XXX | |
|  [ Address Line (House No., Road, Soi) *   ] |  |------------------------------| |
|  [ Subdistrict *    ] [ District *         ] |  | GRAND TOTAL        THB X,XXX | |
|  [ Province *       ] [ Postal Code *      ] |  | (Server-validated THB)       | |
|  [ Delivery Note / Order Note (Optional)   ] |  +------------------------------+ |
|                                              |                                   |
|  3. PAYMENT METHOD                           |  [!] RESERVATION & POLICY NOTICE  |
|  (●) Bank Transfer / PromptPay QR            |  • จองสต็อกพร้อมส่ง 2 ชั่วโมงหลัง   |
|      ชำระเงินและอัปโหลดสลิปในหน้าถัดไป          |    ยืนยันคำสั่งซื้อ (D-03)          |
|      (แอดมินตรวจยอดเงินจริงก่อนยืนยัน Paid)    |  • ตะกร้าผสมจัดส่งพร้อมกันเมื่อ     |
|                                              |    สินค้าพรีออเดอร์พร้อม (D-04)     |
|  [x] ยอมรับเงื่อนไขการสั่งซื้อ นโยบายพรีออเดอร์  |                                   |
|      และนโยบายความเป็นส่วนตัว (PDPA)          |                                   |
|                                              |                                   |
|  [             CONFIRM ORDER               ] |                                   |
+----------------------------------------------------------------------------------+
```

### Mobile (`390px`)
- ด้านบน: Collapsible `ORDER SUMMARY (2 items) — THB X,XXX [v]` → ฟอร์ม Contact & Address เรียงแนวตั้ง 1 คอลัมน์ → Payment Method → Notice Box (2h / Mixed Cart) → ปุ่ม `CONFIRM ORDER` เต็มความกว้าง

---

## 6. Order Confirmation, Bank/QR Payment, Private Slip Upload & Order Lookup (`/order/[ref]?token=...`)

**เป้าหมายของหน้า:** ลูกค้าได้เลขออเดอร์ + ลิงก์ติดตามส่วนตัวทันที เห็นข้อมูลโอนเงิน/QR ของเจ้าของร้าน อัปโหลดสลิปส่วนตัวได้ง่าย และกลับมาเช็กสถานะ/เลขพัสดุได้ตลอด

### Desktop & Mobile Layout Concept
```text
+----------------------------------------------------------------------------------+
|  ORDER CONFIRMED                                         ORDER REF: SW-8A4C91F2  |
|  [ COPY PRIVATE TRACKING LINK ]   * เก็บลิงก์นี้ไว้เพื่อเช็กสถานะและเลขพัสดุ         |
+----------------------------------------------------------------------------------+
|  STATUS STRIP (แยก 2 สถานะชัดเจน — ADR-003)                                       |
|  PAYMENT:    [ AWAITING PAYMENT ]  (หรือ PAYMENT REVIEW / PAID / NEEDS REVIEW)   |
|  FULFILMENT: [ UNFULFILLED ]       (หรือ PROCESSING / SHIPPED / COMPLETED)       |
|  * กรุณาชำระเงินและอัปโหลดสลิปภายใน: [ 01:59:42 ] (ครบกำหนด 2 ชั่วโมง)             |
+----------------------------------------------------------------------------------+
|  LEFT: PAYMENT INSTRUCTIONS (Owner-Supplied) |  RIGHT: UPLOAD PAYMENT SLIP       |
|  +-----------------------------------------+ |  +------------------------------+ |
|  | [PLACEHOLDER: OWNER PROMPTPAY / BANK QR]| |  | Private Encrypted Upload     | |
|  |                                         | |  | [ Drop / Select Slip Image ] | |
|  | Bank: [OWNER BANK NAME]                 | |  | JPG / PNG / WebP (Max 5 MB)  | |
|  | Account Name: [OWNER ACCOUNT NAME]      | |  |                              | |
|  | Account No.:  [OWNER ACCOUNT NO.] [Copy]| |  | Transferred Time (Optional)  | |
|  | Exact Amount: THB X,XXX                 | |  | [ SUBMIT SLIP FOR REVIEW ]   | |
|  +-----------------------------------------+ |  | * สลิปถูกเก็บเป็นความลับ และ  | |
|                                              |  |   แอดมินจะตรวจยอดจริงก่อนกด   | |
|  (เมื่อ Fulfilment = SHIPPED จะแสดงกล่องนี้)  |  |   ยืนยันการชำระเงิน (Paid)    | |
|  +-----------------------------------------+ |  +------------------------------+ |
|  | TRACKING: [Carrier] — [Tracking #] [Copy]|                                    |
|  +-----------------------------------------+                                     |
+----------------------------------------------------------------------------------+
```

---

## 7. Admin Dashboard Concept (`/admin`)

**เป้าหมายของหน้า:** หน้าตาเรียบ ขาว-ดำ-เทา เหมือนเครื่องมือระดับ Boutique ทำงานไวบนทั้ง Desktop และ Mobile เน้นงานประจำวันของเจ้าของร้าน (ตรวจสลิป, อัปเดตสต็อก/พรีออเดอร์, ใส่เลขพัสดุ, Export CSV)

### Desktop Layout Concept (`1440px`)
```text
+------------------+---------------------------------------------------------------+
| SOWESS BKK       |  OPERATIONAL OVERVIEW                       [Owner] [Sign Out]|
| ADMIN            |  * ตัวเลขทั้งหมดเป็นยอดประมาณการเชิงปฏิบัติการ ไม่ใช่เอกสารบัญชี  |
|------------------|---------------------------------------------------------------|
| > Dashboard      |  +------------+ +------------+ +-------------+ +------------+ |
|   Products       |  | Pending    | | Today      | | Low Stock   | | Active     | |
|   Orders (3)     |  | Slips: 3   | | Orders: 12 | | Variants: 4 | | Pre-Order:8| |
|   Settings       |  +------------+ +------------+ +-------------+ +------------+ |
|   Admin Users    |                                                               |
|   (RBAC Ready)   |  RECENT ORDERS NEEDING ACTION                 [ EXPORT CSV ]  |
|                  |  -----------------------------------------------------------  |
|                  |  Ref       | Total   | Payment        | Fulfilment  | Action  |
|                  |  SW-8A4C91 | 2,580   | PAYMENT REVIEW | UNFULFILLED | Review> |
|                  |  SW-7F2B10 | 1,290   | PAID           | PROCESSING  | Ship  > |
+------------------+---------------------------------------------------------------+
```

### Admin Order & Private Slip Review Split-View (`/admin/orders/[id]`)
```text
+----------------------------------------------------------------------------------+
| <- BACK TO ORDERS   ORDER SW-8A4C91F2           [PAYMENT: REVIEW] [UNFULFILLED]  |
+----------------------------------------------------------------------------------+
| LEFT: ORDER DETAILS & FULFILMENT             | RIGHT: PRIVATE PAYMENT SLIP       |
| • Customer: Name / Phone / Thai Address      | +-------------------------------+ |
| • Items (Snapshot): SKU, Variant, Ready/Pre  | | [PRIVATE STREAMED SLIP IMAGE] | |
| • Server Totals: Subtotal + Ship = Grand     | | (Loaded via Auth Endpoint)    | |
|                                              | +-------------------------------+ |
| FULFILMENT & TRACKING                        | Uploaded: 2026-12-02 18:14        |
| Status: [ Unfulfilled / Processing / Shipped]| Expected Total: THB 2,580.00      |
| Carrier: [ e.g. Flash / Kerry / EMS        ] | Note: [ Optional review note ]    |
| Tracking #: [                              ] | [ MARK PAID ] *(Confirm Dialog)*  |
| [ SAVE FULFILMENT UPDATE ]                   | [ NEEDS REVIEW ]  [ REJECT ]      |
|                                              |                                   |
| AUDIT TIMELINE (Read-only)                   | * การกด Mark Paid จะยืนยันหลัง     |
| • 18:02 Order created (Guest)                |   ตรวจยอดเงินเข้าบัญชีจริงแล้ว      |
| • 18:14 Slip uploaded (Customer)             |   และบันทึก Audit Log ทุกครั้ง     |
+----------------------------------------------------------------------------------+
```
