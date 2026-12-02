import { type DbAdapter } from "@/lib/db/adapter";

/**
 * SYNTHETIC SAMPLE DATA ONLY (Phase 2 Local Storefront & Catalogue Verification).
 * Every record is explicitly flagged `is_synthetic = 1` and labeled as sample data.
 * Replace or archive before production launch once SOWESS BKK supplies real catalogue data.
 */
export async function seedSyntheticCatalogue(db: DbAdapter): Promise<{ insertedProducts: number }> {
  const existing = await db.get<{ cnt: number }>("SELECT COUNT(*) as cnt FROM products");
  if ((existing?.cnt ?? 0) > 0) {
    return { insertedProducts: 0 };
  }

  const baseTime = new Date("2026-12-01T10:00:00Z").getTime();

  const items = [
    {
      id: "syn-prod-01",
      slug: "sample-washed-heavyweight-tee",
      title_th: "[ตัวอย่าง] เสื้อยืดฟอกเฮฟวี่เวต — SOWESS BKK",
      title_en: "[SAMPLE] Washed Heavyweight Boxy Tee",
      description_th:
        "ข้อมูลสินค้าจำลองสำหรับทดสอบ Phase 2 — ทรง Boxy โอเวอร์ไซส์ คอฟิต ผ้าคอตตอนหนาฟอกโทนวินเทจ (รอรายละเอียดเนื้อผ้าจริงจากเจ้าของแบรนด์)",
      description_en:
        "Synthetic Phase 2 sample item — Boxy oversized silhouette with vintage enzyme-washed finish. Replace with official SOWESS BKK garment copy before launch.",
      category_slug: "tops",
      collection_slug: "drop-01",
      size_guide_th: "ตัวอย่างตารางไซส์ (นิ้ว): S อก 44 ยาว 27 | M อก 46 ยาว 28 | L อก 48 ยาว 29 | XL อก 50 ยาว 30 (รอขนาดจริงจากแบรนด์)",
      size_guide_en: "Sample size guide (in): S Chest 44 Length 27 | M Chest 46 Length 28 | L Chest 48 Length 29 | XL Chest 50 Length 30 (Awaiting exact brand measurements)",
      status: "active",
      images: [
        { key: "/placeholders/studio-front-dark.svg", th: "เสื้อยืดฟอกดำ ด้านหน้า (ภาพจำลอง)", en: "Washed Heavyweight Tee Front (Placeholder)" },
        { key: "/placeholders/studio-detail-dark.svg", th: "เสื้อยืดฟอกดำ ดีเทลเนื้อผ้า (ภาพจำลอง)", en: "Washed Heavyweight Tee Detail (Placeholder)" },
      ],
      variants: [
        { sku: "SYN-TEE-BLK-M", color_th: "ดำฟอก", color_en: "Washed Black", size: "M", price: 129000, ready: 8, pre: 0, cap: null, eta_th: "", eta_en: "" },
        { sku: "SYN-TEE-BLK-L", color_th: "ดำฟอก", color_en: "Washed Black", size: "L", price: 129000, ready: 5, pre: 0, cap: null, eta_th: "", eta_en: "" },
        { sku: "SYN-TEE-BLK-XL", color_th: "ดำฟอก", color_en: "Washed Black", size: "XL", price: 129000, ready: 0, pre: 0, cap: null, eta_th: "", eta_en: "" },
        { sku: "SYN-TEE-WHT-L", color_th: "ขาวออฟไวท์", color_en: "Off-White", size: "L", price: 129000, ready: 4, pre: 0, cap: null, eta_th: "", eta_en: "" },
      ],
    },
    {
      id: "syn-prod-02",
      slug: "sample-distressed-zip-hoodie-preorder",
      title_th: "[ตัวอย่าง] ฮู้ดดี้ซิปเฟดวินเทจ (พรีออเดอร์)",
      title_en: "[SAMPLE] Vintage Faded Zip Hoodie (Pre-Order)",
      description_th:
        "ข้อมูลสินค้าจำลองสำหรับทดสอบสถานะพรีออเดอร์ — ทรงครอปสตรีท ซิปโลหะทูเวย์ ฟอกเฟดโทนถ่าน (รอบจัดส่งเป็นตัวอย่างเพื่อทดสอบ UI เท่านั้น)",
      description_en:
        "Synthetic Phase 2 pre-order sample — Structured heavyweight zip hoodie in faded charcoal with two-way hardware. Dispatch window shown is synthetic placeholder data.",
      category_slug: "outerwear",
      collection_slug: "drop-01",
      size_guide_th: "ตัวอย่างตารางไซส์ (นิ้ว): M อก 48 ยาว 25.5 | L อก 50 ยาว 26.5 (รอขนาดจริงจากแบรนด์)",
      size_guide_en: "Sample size guide (in): M Chest 48 Length 25.5 | L Chest 50 Length 26.5 (Awaiting exact brand measurements)",
      status: "active",
      images: [
        { key: "/placeholders/studio-outerwear.svg", th: "ฮู้ดดี้ซิปเฟด ด้านหน้า (ภาพจำลอง)", en: "Vintage Faded Zip Hoodie Front (Placeholder)" },
        { key: "/placeholders/studio-detail-dark.svg", th: "ฮู้ดดี้ซิปเฟด ดีเทลซิป (ภาพจำลอง)", en: "Vintage Faded Zip Hoodie Detail (Placeholder)" },
      ],
      variants: [
        {
          sku: "SYN-HD-CHR-M",
          color_th: "เทาถ่านเฟด",
          color_en: "Faded Charcoal",
          size: "M",
          price: 269000,
          ready: 0,
          pre: 1,
          cap: 20,
          eta_th: "[ตัวอย่าง] คาดว่าจัดส่งภายใน 14–21 วันหลังปิดรอบ",
          eta_en: "[SAMPLE] Est. dispatch 14–21 days after pre-order close",
        },
        {
          sku: "SYN-HD-CHR-L",
          color_th: "เทาถ่านเฟด",
          color_en: "Faded Charcoal",
          size: "L",
          price: 269000,
          ready: 0,
          pre: 1,
          cap: 20,
          eta_th: "[ตัวอย่าง] คาดว่าจัดส่งภายใน 14–21 วันหลังปิดรอบ",
          eta_en: "[SAMPLE] Est. dispatch 14–21 days after pre-order close",
        },
      ],
    },
    {
      id: "syn-prod-03",
      slug: "sample-wide-tailored-cargo-trouser",
      title_th: "[ตัวอย่าง] กางเกงคาร์โก้ทรงกว้าง — สีดำด้าน",
      title_en: "[SAMPLE] Wide Architectural Cargo Trouser",
      description_th:
        "ข้อมูลสินค้าจำลอง — กางเกงทรงกว้างสตรีทมินิมอล กระเป๋าซ่อนเรียบหรู ผ้าคอตตอนทวิลสีดำด้าน (รอรายละเอียดจริงจากแบรนด์)",
      description_en:
        "Synthetic Phase 2 sample — Wide-leg minimal cargo trouser with concealed welt pockets in matte black twill.",
      category_slug: "bottoms",
      collection_slug: "drop-01",
      size_guide_th: "ตัวอย่างตารางไซส์: S เอว 30 ยาว 41 | M เอว 32 ยาว 42 | L เอว 34 ยาว 42.5",
      size_guide_en: "Sample size guide: S Waist 30 Length 41 | M Waist 32 Length 42 | L Waist 34 Length 42.5",
      status: "active",
      images: [
        { key: "/placeholders/studio-bottoms.svg", th: "กางเกงคาร์โก้ทรงกว้าง (ภาพจำลอง)", en: "Wide Cargo Trouser (Placeholder)" },
        { key: "/placeholders/studio-light-minimal.svg", th: "กางเกงคาร์โก้ มุมข้าง (ภาพจำลอง)", en: "Wide Cargo Trouser Side (Placeholder)" },
      ],
      variants: [
        { sku: "SYN-PNT-BLK-S", color_th: "ดำด้าน", color_en: "Matte Black", size: "S", price: 219000, ready: 3, pre: 0, cap: null, eta_th: "", eta_en: "" },
        { sku: "SYN-PNT-BLK-M", color_th: "ดำด้าน", color_en: "Matte Black", size: "M", price: 219000, ready: 6, pre: 0, cap: null, eta_th: "", eta_en: "" },
        {
          sku: "SYN-PNT-BLK-L",
          color_th: "ดำด้าน",
          color_en: "Matte Black",
          size: "L",
          price: 219000,
          ready: 0,
          pre: 1,
          cap: 15,
          eta_th: "[ตัวอย่าง] คาดว่าจัดส่งกลางเดือนหน้า",
          eta_en: "[SAMPLE] Est. dispatch mid next month",
        },
      ],
    },
    {
      id: "syn-prod-04",
      slug: "sample-monochrome-longsleeve-archive",
      title_th: "[ตัวอย่าง] เสื้อแขนยาวอาร์ไคฟ์ — ขาวออฟไวท์",
      title_en: "[SAMPLE] Monochrome Archive Longsleeve",
      description_th:
        "ข้อมูลสินค้าจำลอง — เสื้อแขนยาวคอตตอนคอมบ์น้ำหนักดี โทนขาวออฟไวท์สกรีนมินิมอล",
      description_en:
        "Synthetic Phase 2 sample — Heavy combed-cotton longsleeve in warm off-white with minimal archival print.",
      category_slug: "tops",
      collection_slug: "drop-01",
      size_guide_th: "ตัวอย่างตารางไซส์: M อก 45 ยาว 28 | L อก 47 ยาว 29",
      size_guide_en: "Sample size guide: M Chest 45 Length 28 | L Chest 47 Length 29",
      status: "active",
      images: [
        { key: "/placeholders/studio-light-minimal.svg", th: "เสื้อแขนยาวออฟไวท์ (ภาพจำลอง)", en: "Archive Longsleeve Off-White (Placeholder)" },
        { key: "/placeholders/studio-front-dark.svg", th: "เสื้อแขนยาว มุมหลัง (ภาพจำลอง)", en: "Archive Longsleeve Back (Placeholder)" },
      ],
      variants: [
        { sku: "SYN-LS-WHT-M", color_th: "ขาวออฟไวท์", color_en: "Warm Off-White", size: "M", price: 159000, ready: 7, pre: 0, cap: null, eta_th: "", eta_en: "" },
        { sku: "SYN-LS-WHT-L", color_th: "ขาวออฟไวท์", color_en: "Warm Off-White", size: "L", price: 159000, ready: 4, pre: 0, cap: null, eta_th: "", eta_en: "" },
      ],
    },
    {
      id: "syn-prod-05",
      slug: "sample-structured-canvas-cap",
      title_th: "[ตัวอย่าง] หมวกแคนวาสฟอก — สีเทาหม่น",
      title_en: "[SAMPLE] Washed Canvas 6-Panel Cap",
      description_th:
        "ข้อมูลสินค้าจำลอง — หมวกแคนวาสฟอกสีเทาหม่น ปรับสายโลหะด้านหลัง (รอรายละเอียดจริงจากแบรนด์)",
      description_en:
        "Synthetic Phase 2 sample — Garment-washed 6-panel canvas cap in muted slate grey with matte hardware.",
      category_slug: "accessories",
      collection_slug: "drop-01",
      size_guide_th: "ขนาดฟรีไซส์ ปรับรอบศีรษะได้ 55–61 ซม. (ข้อมูลจำลอง)",
      size_guide_en: "One size adjustable 55–61 cm (Synthetic placeholder)",
      status: "active",
      images: [
        { key: "/placeholders/studio-accessory.svg", th: "หมวกแคนวาสฟอก (ภาพจำลอง)", en: "Washed Canvas Cap (Placeholder)" },
      ],
      variants: [
        { sku: "SYN-CAP-GRY-OS", color_th: "เทาหม่นฟอก", color_en: "Washed Slate", size: "ONE SIZE", price: 89000, ready: 12, pre: 0, cap: null, eta_th: "", eta_en: "" },
      ],
    },
    {
      id: "syn-prod-06",
      slug: "sample-leather-trimmed-work-jacket-soldout",
      title_th: "[ตัวอย่าง] แจ็กเก็ตเวิร์กแวร์ลิมิเต็ด (สินค้าหมด)",
      title_en: "[SAMPLE] Archive Boxy Work Jacket (Sold Out)",
      description_th:
        "ข้อมูลสินค้าจำลองสำหรับทดสอบสถานะสินค้าหมด (Sold Out) — แสดงภาพและรายละเอียดได้โดยปิดปุ่มสั่งซื้อ",
      description_en:
        "Synthetic Phase 2 sample verifying the Sold Out UI state — editorial presentation remains accessible while purchase actions are disabled.",
      category_slug: "outerwear",
      collection_slug: "drop-01",
      size_guide_th: "ตัวอย่างตารางไซส์: L อก 50 ยาว 26",
      size_guide_en: "Sample size guide: L Chest 50 Length 26",
      status: "sold_out",
      images: [
        { key: "/placeholders/studio-outerwear.svg", th: "แจ็กเก็ตเวิร์กแวร์ (ภาพจำลอง)", en: "Archive Work Jacket (Placeholder)" },
      ],
      variants: [
        { sku: "SYN-JKT-BLK-L", color_th: "ดำออบซิเดียน", color_en: "Obsidian Black", size: "L", price: 389000, ready: 0, pre: 0, cap: null, eta_th: "", eta_en: "" },
      ],
    },
  ];

  let idx = 0;
  for (const item of items) {
    const createdAt = new Date(baseTime + idx * 60_000).toISOString();
    idx += 1;

    await db.run(
      `INSERT INTO products (
        id, slug, title_th, title_en, description_th, description_en,
        category_slug, collection_slug, size_guide_th, size_guide_en,
        seo_title_th, seo_title_en, seo_desc_th, seo_desc_en,
        status, is_synthetic, archived_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?)`,
      [
        item.id,
        item.slug,
        item.title_th,
        item.title_en,
        item.description_th,
        item.description_en,
        item.category_slug,
        item.collection_slug,
        item.size_guide_th,
        item.size_guide_en,
        `${item.title_th} | SOWESS BKK`,
        `${item.title_en} | SOWESS BKK`,
        item.description_th.slice(0, 150),
        item.description_en.slice(0, 150),
        item.status,
        createdAt,
        createdAt,
      ]
    );

    let imgOrder = 0;
    for (const img of item.images) {
      await db.run(
        `INSERT INTO product_images (id, product_id, variant_id, storage_key, alt_th, alt_en, sort_order, created_at)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?)`,
        [`${item.id}-img-${imgOrder}`, item.id, img.key, img.th, img.en, imgOrder, createdAt]
      );
      imgOrder += 1;
    }

    let vIdx = 0;
    for (const v of item.variants) {
      await db.run(
        `INSERT INTO product_variants (
          id, product_id, sku, color_th, color_en, size,
          price_satang, compare_at_satang, ready_stock_qty, reserved_qty,
          preorder_enabled, preorder_cap_qty, preorder_ordered_qty,
          preorder_eta_th, preorder_eta_en, preorder_terms_th, preorder_terms_en,
          is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, 0, ?, ?, 0, ?, ?, ?, ?, 1, ?, ?)`,
        [
          `${item.id}-var-${vIdx}`,
          item.id,
          v.sku,
          v.color_th,
          v.color_en,
          v.size,
          v.price,
          v.ready,
          v.pre,
          v.cap,
          v.eta_th,
          v.eta_en,
          v.pre ? "[ตัวอย่าง] สินค้าพรีออเดอร์ผลิตตามรอบ ออเดอร์ผสมจัดส่งพร้อมกันเมื่อพรีออเดอร์พร้อม" : "",
          v.pre ? "[SAMPLE] Made-to-batch pre-order. Mixed carts ship together once pre-order items are ready." : "",
          createdAt,
          createdAt,
        ]
      );
      vIdx += 1;
    }
  }

  return { insertedProducts: items.length };
}
