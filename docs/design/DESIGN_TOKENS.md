# SOWESS BKK — Phase 1: Design System & Token Specification

**สถานะ:** Phase 1 — ข้อเสนอ Design System ฉบับละเอียด *(อัปเดตให้สอดคล้องกับ Distressed Logo, สโลแกน `"Sow the thought. Wear the truth."` และมิติ Underground — รอเจ้าของแบรนด์อนุมัติ ยังไม่มีการเขียนโค้ด)*  
**ทิศทางหลัก:** โครงสร้าง **Minimal Luxury Streetwear** ผสม **Vintage / Retro / Underground** ผ่าน Typography, Texture และ Photography  
**งบประมาณฟอนต์และไอคอน:** **0 บาท** (Open-Source ฟรีเชิงพาณิชย์ 100%)

---

## 1. หลักการออกแบบภาพลักษณ์ (Visual Principles)

1. **Editorial First, Commerce Clear:** ภาพถ่ายแฟชั่นและโลโก้ Distressed `SOWESS` คือตัวสร้างอารมณ์แบรนด์ พื้นที่ว่างคือกรอบหรูหรา แต่ราคา ปุ่มเลือกไซส์ ป้าย Ready-to-Ship / Pre-Order และขั้นตอน Checkout ต้องชัดเจนในสายตาแรก
2. **Balanced Black & White Rhythm:** สลับจังหวะพื้นขาวสะอาด (`#FFFFFF` / `#F6F5F1`) กับ Section ดำเข้ม (`#141414` / `#0A0A0A`) อย่างสมดุล เพื่อขับพลังของโลโก้ขาวบนพื้นดำ และไม่เรียบจืดจนเสียความเป็น Streetwear
3. **Controlled Rawness (Vintage / Retro / Underground):** แทรกมิติความดิบอย่างมีชั้นเชิงผ่านโลโก้ Distressed ต้นฉบับ, Subtle Film Grain (`2–4% opacity` เฉพาะพื้น Dark Editorial/Footer), โทน Warm Off-White/Washed Charcoal, เส้น Hairline `1px` และ **Archival Monospace Metadata** (`SKU`, `DROP`, `BKK`) — โดย **ห้าม** ใส่ Texture ทับภาพสินค้า, ฟอร์ม Checkout หรือ QR ชำระเงิน
4. **Original Identity (Stüssy as Art-Direction Reference Only):** นำมาใช้เฉพาะหลักการจัดจังหวะภาพใหญ่ ความเรียบคมของ Product Grid และความโปร่งของ Navigation โดยสร้างเอกลักษณ์เฉพาะของ **SOWESS BKK** ควบคู่สโลแกน `"Sow the thought. Wear the truth."`

---

## 2. Color Tokens (WCAG AA Compliant)

### 2.1 Core Neutral Palette (Light & Dark Surfaces)

| Token | Hex | การใช้งาน | Contrast Reference |
| :--- | :---: | :--- | :--- |
| `color.bg.white` | `#FFFFFF` | พื้นหลังหลัก Shop Grid, PDP, Cart, Checkout (สีสินค้าไม่เพี้ยน) | พื้นฐาน Light |
| `color.bg.offwhite` | `#F7F6F3` | พื้นหลังสลับ Editorial Block, Image Canvas, Notice Box (กลิ่น Vintage เบา ๆ) | ตัดกับ White อย่างนุ่มนวล |
| `color.bg.subtle` | `#ECEBE8` | Hover Surface, Disabled Size Box, Image Loading Skeleton | โทนเทาอุ่น |
| `color.bg.charcoal` | `#161616` | Dark Editorial Section, Pre-Order Banner, Admin Sidebar | ดำนุ่มลึก พรีเมียม |
| `color.bg.obsidian` | `#0A0A0A` | Primary CTA Button (บนพื้นขาว), Footer, Active Size Chip | ดำสนิทคมชัด |
| `color.text.primary` | `#111111` | หัวข้อหลัก, ชื่อสินค้า, ราคา (บนพื้นสว่าง) | `18.8:1` บน `#FFFFFF` (AAA) |
| `color.text.secondary` | `#595959` | คำอธิบายรอง, SKU, Metadata, Caption | `7.0:1` บน `#FFFFFF` (AAA) |
| `color.text.muted` | `#8C8C8C` | Placeholder, ไซส์หมด, Helper text รอง | ใช้คู่ข้อความหรือขีดฆ่า |
| `color.text.inverse` | `#FAFAFA` | ตัวอักษรหลักบนพื้น Charcoal / Obsidian | `17.5:1` บน `#161616` (AAA) |
| `color.text.inverseMuted` | `#A3A3A3` | ตัวอักษรรองบน Footer / Dark Section | `7.2:1` บน `#0A0A0A` (AAA) |
| `color.border.hairline` | `#E2E1DD` | เส้นแบ่ง Section, กรอบฟอร์ม, ขอบปุ่มรอง (`1px`) | เนี้ยบสะอาด |
| `color.border.strong` | `#111111` | ขอบปุ่ม Active / Focus Ring / ป้าย Ready-to-Ship | คมชัด |

### 2.2 Restrained Semantic Status Tokens (ไม่ฉูดฉาด แต่แยกสถานะได้ทันที)

| สถานะ | Surface / Border | Text Color | รูปแบบการแสดงผล |
| :--- | :---: | :---: | :--- |
| **Ready to Ship** | `#FFFFFF` + Border `1px #111111` | `#111111` | กรอบโปร่งขอบดำบาง + จุดทึบเล็ก (`● READY TO SHIP`) |
| **Pre-Order** | `#161616` (Solid Charcoal) | `#FAFAFA` | ป้ายทึบเข้มตัวอักษรขาว (`PRE-ORDER`) + บรรทัดรอบจัดส่ง |
| **Sold Out** | `#ECEBE8` | `#6E6E6E` | ป้ายเทาอ่อน (`SOLD OUT`) + ขีดเส้นทแยงบนปุ่มไซส์ |
| **Error / Rejected** | `#F9F2F2` + Border `#8F2D2D` | `#8F2D2D` | แดงเข้มหม่น (Muted Crimson) ผ่านเกณฑ์ WCAG AA |
| **Success / Paid** | `#F1F6F3` + Border `#244D36` | `#244D36` | เขียวเข้มหม่น (Muted Forest) ไม่ฉูดฉาด |
| **Pending / Review** | `#F7F6F3` + Border `#595959` | `#333333` | เทาเข้ม + ไอคอนนาฬิกา (เช่น `Awaiting Payment`, `Payment Review`) |

---

## 3. Typography Tokens (Bilingual EN + TH — 0 THB Open-Source)

**ชุดแนะนำตั้งต้นสำหรับ Phase 1 (Option T1 — 3-Layer Typography):**
- **EN Display / Headings:** `Space Grotesk` (Weights: `500`, `600`, `700`) — โมเดิร์น คม มีเอกลักษณ์แบบ Streetwear/Underground
- **EN UI / Body / Prices:** `Inter` (Weights: `400`, `500`, `600`) + `tabular-nums` สำหรับตัวเลขราคา `THB`
- **TH Headings & Body:** `IBM Plex Sans Thai` (Weights: `400`, `500`, `600`, `700`) — เข้าคู่กับ Neo-grotesque ได้ลงตัว อ่านคมทั้งหัวข้อและข้อความยาว
- **Archival Monospace Accent:** `IBM Plex Mono` (Weight: `400`, `500`) — ใช้เฉพาะ Metadata เล็ก ๆ (`SKU`, `DROP 01`, `PRE-ORDER`, `SW-XXXX`, ป้ายสโลแกนขนาดเล็ก) เพื่อเชื่อมอารมณ์ Retro / Underground เข้ากับโลโก้ Distressed

*(ทางเลือกสำรองพร้อมสลับได้ก่อน Phase 2 โดยไม่ต้องเปลี่ยนเลย์เอาต์: **Option T2** `Archivo` + `Inter` + `Anuphan` + `Space Mono` หรือ **Option T3** `Plus Jakarta Sans` + `Noto Sans Thai` + `IBM Plex Mono`)*

| Token | Mobile Size | Desktop Size | Weight | Line-Height (EN / TH) | Tracking (EN / TH) | การใช้งาน |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `type.display` | `32px` | `56px` | `600` | `1.06` / `1.22` | `-0.02em` / `0` | หัวข้อ Hero Campaign |
| `type.h1` | `24px` | `36px` | `600` | `1.15` / `1.28` | `-0.01em` / `0` | หัวข้อหน้า Shop / About / Checkout |
| `type.h2` | `20px` | `26px` | `600` | `1.22` / `1.35` | `0.02em` / `0` | หัวข้อ Section / ชื่อสินค้าบน PDP |
| `type.h3` | `16px` | `18px` | `500` | `1.30` / `1.45` | `0.01em` / `0` | หัวข้อย่อย, ชื่อโมดูล Admin |
| `type.body` | `14px` | `15px` | `400` | `1.60` / `1.75` | `0` / `0` | คำอธิบายสินค้า, นโยบาย, ฟอร์ม |
| `type.cardTitle` | `13px` | `14px` | `500` | `1.35` / `1.50` | `0.01em` / `0` | ชื่อสินค้าบน Product Card |
| `type.price` | `13px` | `15px` | `500` | `1.30` / `1.30` | `0.02em` / `0` | ราคา `THB 1,290` (`tabular-nums`) |
| `type.micro` | `11px` | `12px` | `500` | `1.20` / `1.40` | `0.08em` / `0.01em` | ป้าย `PRE-ORDER`, SKU, Breadcrumb, Nav |

---

## 4. Spacing, Grid, Radius & Elevation Tokens

- **Spacing Scale (8pt Base):** `space.1 = 4px`, `space.2 = 8px`, `space.3 = 12px`, `space.4 = 16px`, `space.6 = 24px`, `space.8 = 32px`, `space.12 = 48px`, `space.16 = 64px`, `space.24 = 96px`, `space.32 = 128px`
- **Breakpoints:** Mobile `< 768px` (`390px` baseline) | Tablet `768px–1023px` | Desktop `>= 1024px` (`1440px` baseline)
- **Container & Gutter:**
  - Full-bleed Hero / Editorial Strip: `100%` width
  - Content Container: `max-width: 1360px`, padding ซ้าย-ขวา `16px` (Mobile), `32px` (Tablet), `48px` (Desktop)
  - Product Grid: Mobile `2 cols` (`gap: 12px`, row-gap `28px`) | Tablet `3 cols` (`gap: 20px`) | Desktop `4 cols` (`gap: 20px`, row-gap `40px`)
- **Border Radius:** `radius.none = 0px` (ปุ่มหลัก, การ์ดสินค้า, อินพุต — คมสไตล์ Luxury Streetwear) | `radius.xs = 2px` (Badge/Tag เล็ก) | `radius.full = 9999px` (เฉพาะจุดสี/Dot indicator)
- **Elevation:** ไม่ใช้เงาฟุ้งหนัก — ใช้เส้น `1px solid #E2E1DD` และความต่างสีพื้นผิวเป็นหลัก ยกเว้น Drawer/Modal ใช้ Backdrop Blur/Scrim สีดำโปร่ง (`rgba(10,10,10,0.45)`)
- **Motion (Subtle & Fast):** Transition `150ms–220ms ease-out` สำหรับ Hover สลับภาพสินค้า, เปิด Cart Drawer และ Accordion (เคารพ `prefers-reduced-motion`)

---

## 5. ข้อกำหนดการจัดวางอัตลักษณ์ โลโก้ Distressed และ Texture (Brand Asset Placement Rules)

- **Distressed Logo Placement (ดูคู่มือเต็มใน `docs/design/BRAND_GUIDELINES.md`):**
  - พื้นดำ / Hero เข้ม / Footer: ใช้ไฟล์ **White Distressed `SOWESS`** (พื้นโปร่งใส) ที่ความสูง `>= 24px` (Mobile), `>= 28px` (Desktop Header), `>= 36px` (Footer/Editorial) เพื่อให้ Texture คมชัดไม่แตกเบลอ
  - Header พื้นขาว (หน้า Shop / PDP / Checkout): รอเจ้าของเลือก 1 แนวทาง — **L1 (Black Distressed Variant พื้นโปร่งใส)** หรือ **L2 (Signature Black Box Badge หุ้มโลโก้ขาวต้นฉบับ)**
  - ห้ามแทนที่โลโก้ด้วยฟอนต์เว็บธรรมดา ห้ามยืด บีบ หรือใส่เงา
- **Texture Tokens (`Controlled Rawness`):**
  - `texture.editorialGrain`: Subtle monochrome film grain `2–4% opacity` — ใช้ได้เฉพาะ Dark Statement Band, Footer และ Editorial Backdrop
  - `texture.commerceSurface`: `none` — ห้ามใส่ Texture ทับภาพสินค้า, หน้า Checkout, เลขออเดอร์ หรือ QR ชำระเงิน
- **Official Slogan Placement:** `"Sow the thought. Wear the truth."` ใช้ภาษาอังกฤษต้นฉบับใน Homepage Dark Statement Band, Footer Signature และ Order Confirmation Sub-caption
- **Photography Ratios:**
  - **Product Cards & PDP:** บังคับสัดส่วน **`3:4`** สม่ำเสมอทั้งเว็บ (`object-cover`) เพื่อให้ Grid สะอาดเป็นระเบียบ
  - **Hero Banner:** Desktop `16:9` (`min-h-[82vh]`) | Mobile `4:5` (`min-h-[76vh]`) พร้อมจัดจุดโฟกัสนางแบบ/นายแบบให้อยู่โซนกลาง-บน และเว้นพื้นที่ด้านล่างสำหรับวางข้อความ
- **Placeholders:** ระหว่างรอไฟล์โลโก้ความละเอียดสูงและภาพจริงจากเจ้าของแบรนด์ ทุกพื้นที่ภาพจะแสดงป้าย `[PLACEHOLDER — SOWESS BKK ASSET]` บนพื้น `#ECEBE8` พร้อมระบุขนาดและสัดส่วนที่แนะนำอย่างชัดเจน

---

## 6. มาตรฐานการเข้าถึง (Accessibility — WCAG 2.1 AA)

- องค์ประกอบที่คลิกได้บนมือถือทุกตัว (ปุ่มไซส์, ปิด Drawer, สลับภาษา, กดเพิ่มจำนวน) มีขนาดพื้นที่สัมผัสอย่างน้อย **`44px x 44px`**
- ทุกปุ่ม/ลิงก์/อินพุตมี `:focus-visible` ขอบชัดเจน (`2px solid #111111` offset `2px` บนพื้นขาว และ `#FFFFFF` บนพื้นดำ)
- รูปสินค้าทุกภาพมีฟิลด์ `alt_th` และ `alt_en`
- ป้ายสถานะไม่พึ่งพาสีอย่างเดียว — ใช้ข้อความและรูปแบบกรอบควบคู่เสมอ
