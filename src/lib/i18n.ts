export const SUPPORTED_LOCALES = ["th", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export function isLocale(value: string): value is Locale {
  return value === "th" || value === "en";
}

export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && isLocale(segments[0])) {
    segments[0] = targetLocale;
    return `/${segments.join("/")}`;
  }
  return `/${targetLocale}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

export const BRAND_NAME = "SOWESS BKK";
export const BRAND_SLOGAN = "Sow the thought. Wear the truth.";

export interface Dictionary {
  nav: {
    shop: string;
    newArrivals: string;
    readyToShip: string;
    preOrder: string;
    about: string;
    search: string;
    bag: string;
    admin: string;
    menu: string;
    close: string;
  };
  availability: {
    readyToShip: string;
    preOrder: string;
    soldOut: string;
    mixedAvailability: string;
  };
  home: {
    syntheticBanner: string;
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    exploreDrop: string;
    shopAll: string;
    newArrivalsTitle: string;
    viewAll: string;
    splitReadyTitle: string;
    splitReadySub: string;
    splitReadyCta: string;
    splitPreTitle: string;
    splitPreSub: string;
    splitPreCta: string;
    statementLabel: string;
    statementNote: string;
  };
  shop: {
    title: string;
    itemsCount: (count: number) => string;
    searchPlaceholder: string;
    all: string;
    categories: Record<string, string>;
    sortLabel: string;
    sortNewest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    emptyTitle: string;
    emptySubtitle: string;
    clearFilters: string;
  };
  pdp: {
    home: string;
    shop: string;
    sku: string;
    color: string;
    size: string;
    sizeGuide: string;
    sizeGuideTitle: string;
    sizeGuideEmpty: string;
    readyNoticeTitle: string;
    readyNoticeBody: string;
    preOrderNoticeTitle: string;
    preOrderEtaLabel: string;
    preOrderCapLabel: string;
    mixedCartRule: string;
    reservationRule: string;
    addToBagPhase2: string;
    addToBagPhase2Note: string;
    soldOutBtn: string;
    selectVariantPrompt: string;
    detailsHeading: string;
    shippingHeading: string;
    shippingBody: string;
    preOrderTermsHeading: string;
    relatedHeading: string;
  };
  footer: {
    shopHeading: string;
    policiesHeading: string;
    connectHeading: string;
    privacy: string;
    terms: string;
    shipping: string;
    preOrderPolicy: string;
    returns: string;
    socialPlaceholder: string;
    rights: string;
    languageLabel: string;
  };
  policyPlaceholderNotice: string;
}

const EN: Dictionary = {
  nav: {
    shop: "SHOP",
    newArrivals: "NEW ARRIVALS",
    readyToShip: "READY TO SHIP",
    preOrder: "PRE-ORDER",
    about: "ABOUT",
    search: "SEARCH",
    bag: "BAG",
    admin: "ADMIN",
    menu: "MENU",
    close: "CLOSE",
  },
  availability: {
    readyToShip: "READY TO SHIP",
    preOrder: "PRE-ORDER",
    soldOut: "SOLD OUT",
    mixedAvailability: "READY / PRE-ORDER",
  },
  home: {
    syntheticBanner:
      "PHASE 2 LOCAL PREVIEW — Displaying clearly marked synthetic sample catalogue data. Logo & campaign imagery are placeholders awaiting official SOWESS BKK assets.",
    heroEyebrow: "ARCHIVE / DROP 01 — BANGKOK",
    heroTitle: "SOWESS BKK",
    heroSubtitle: "Minimal Luxury Streetwear — Editorial Campaign Placeholder",
    exploreDrop: "EXPLORE DROP",
    shopAll: "SHOP ALL",
    newArrivalsTitle: "NEW ARRIVALS",
    viewAll: "VIEW ALL",
    splitReadyTitle: "READY TO SHIP",
    splitReadySub: "In-stock studio pieces ready for dispatch. Unpaid stock reserved for 2 hours at checkout.",
    splitReadyCta: "SHOP READY TO SHIP",
    splitPreTitle: "PRE-ORDER CAPSULE",
    splitPreSub: "Limited-run pieces with transparent dispatch windows. Mixed carts ship together when ready.",
    splitPreCta: "EXPLORE PRE-ORDER",
    statementLabel: "BRAND MANIFESTO — SOWESS BKK",
    statementNote: "Official SOWESS BKK distressed logo file will be placed here upon delivery by the brand owner.",
  },
  shop: {
    title: "SHOP ALL",
    itemsCount: (count) => `${count} ${count === 1 ? "ITEM" : "ITEMS"}`,
    searchPlaceholder: "Search product name or SKU...",
    all: "ALL",
    categories: {
      tops: "TOPS",
      outerwear: "OUTERWEAR",
      bottoms: "BOTTOMS",
      accessories: "ACCESSORIES",
    },
    sortLabel: "SORT",
    sortNewest: "NEWEST",
    sortPriceAsc: "PRICE: LOW TO HIGH",
    sortPriceDesc: "PRICE: HIGH TO LOW",
    emptyTitle: "NO PIECES MATCH YOUR FILTER",
    emptySubtitle: "Try clearing your search keyword or switching availability filter.",
    clearFilters: "RESET FILTERS",
  },
  pdp: {
    home: "HOME",
    shop: "SHOP",
    sku: "SKU",
    color: "COLOR",
    size: "SIZE",
    sizeGuide: "SIZE GUIDE",
    sizeGuideTitle: "SIZE & FIT GUIDE",
    sizeGuideEmpty: "Exact brand measurements will be supplied by SOWESS BKK before launch.",
    readyNoticeTitle: "READY TO SHIP",
    readyNoticeBody: "Available in studio stock. Ready-to-ship stock is reserved for 2 hours after checkout confirmation.",
    preOrderNoticeTitle: "PRE-ORDER ITEM",
    preOrderEtaLabel: "Estimated dispatch",
    preOrderCapLabel: "Allocation",
    mixedCartRule: "Mixed carts (Ready to Ship + Pre-Order) ship together once pre-order items are ready.",
    reservationRule: "Unpaid ready-to-ship stock is reserved for 2 hours.",
    addToBagPhase2: "CART & CHECKOUT — COMING IN PHASE 3",
    addToBagPhase2Note:
      "Phase 2 verifies storefront, bilingual catalogue, variants, and admin product management. Cart, guest checkout, and atomic stock reservation unlock in Phase 3 after owner approval.",
    soldOutBtn: "SOLD OUT",
    selectVariantPrompt: "Select an available color and size.",
    detailsHeading: "DETAILS & DESCRIPTION",
    shippingHeading: "SHIPPING & RESERVATION RULES",
    shippingBody:
      "Shipping fees and carrier details will be confirmed by SOWESS BKK in Phase 3–4. Ready-to-ship stock is reserved for 2 hours upon order confirmation. Mixed Ready-to-Ship + Pre-Order carts ship together once pre-order items are ready.",
    preOrderTermsHeading: "PRE-ORDER TERMS",
    relatedHeading: "YOU MAY ALSO LIKE",
  },
  footer: {
    shopHeading: "SHOP",
    policiesHeading: "POLICIES",
    connectHeading: "CONNECT",
    privacy: "Privacy Policy (PDPA)",
    terms: "Terms of Service",
    shipping: "Shipping Policy",
    preOrderPolicy: "Pre-Order Terms",
    returns: "Returns & Refunds",
    socialPlaceholder: "Official social links awaiting owner input",
    rights: "© 2026 SOWESS BKK. All rights reserved.",
    languageLabel: "LANGUAGE",
  },
  policyPlaceholderNotice:
    "DRAFT PLACEHOLDER — Official Thai/English legal and store policies must be provided and reviewed by the SOWESS BKK owner before Phase 6 public launch.",
};

const TH: Dictionary = {
  nav: {
    shop: "สินค้าทั้งหมด",
    newArrivals: "สินค้ามาใหม่",
    readyToShip: "พร้อมส่ง",
    preOrder: "พรีออเดอร์",
    about: "เกี่ยวกับเรา",
    search: "ค้นหา",
    bag: "ตะกร้า",
    admin: "แอดมิน",
    menu: "เมนู",
    close: "ปิด",
  },
  availability: {
    readyToShip: "พร้อมส่ง",
    preOrder: "พรีออเดอร์",
    soldOut: "สินค้าหมด",
    mixedAvailability: "พร้อมส่ง / พรีออเดอร์",
  },
  home: {
    syntheticBanner:
      "ตัวอย่าง Phase 2 แบบ Local — แสดงข้อมูลสินค้าจำลอง (Synthetic) ที่ระบุชัดเจน โลโก้และภาพแคมเปญเป็น Placeholder รอไฟล์จริงจากเจ้าของแบรนด์ SOWESS BKK",
    heroEyebrow: "ARCHIVE / DROP 01 — BANGKOK",
    heroTitle: "SOWESS BKK",
    heroSubtitle: "Minimal Luxury Streetwear — พื้นที่ภาพแคมเปญหลัก (รอภาพจริงจากแบรนด์)",
    exploreDrop: "ดูคอลเลกชัน",
    shopAll: "เลือกซื้อทั้งหมด",
    newArrivalsTitle: "สินค้ามาใหม่",
    viewAll: "ดูทั้งหมด",
    splitReadyTitle: "สินค้าพร้อมส่ง",
    splitReadySub: "สินค้าพร้อมจัดส่งจากสต็อกจริง ระบบจองสต็อกค้างชำระให้ 2 ชั่วโมงหลังยืนยันออเดอร์",
    splitReadyCta: "ดูสินค้าพร้อมส่ง",
    splitPreTitle: "คอลเลกชันพรีออเดอร์",
    splitPreSub: "สินค้าผลิตจำนวนจำกัดพร้อมระบุรอบจัดส่งโดยประมาณ ตะกร้าผสมจัดส่งพร้อมกันเมื่อพรีออเดอร์พร้อม",
    splitPreCta: "ดูสินค้าพรีออเดอร์",
    statementLabel: "อัตลักษณ์แบรนด์ — SOWESS BKK",
    statementNote: "ไฟล์โลโก้ Distressed SOWESS อย่างเป็นทางการจะถูกนำมาวางในตำแหน่งนี้เมื่อเจ้าของแบรนด์จัดส่งไฟล์จริง",
  },
  shop: {
    title: "สินค้าทั้งหมด",
    itemsCount: (count) => `${count} รายการ`,
    searchPlaceholder: "ค้นหาชื่อสินค้า หรือ SKU...",
    all: "ทั้งหมด",
    categories: {
      tops: "เสื้อ",
      outerwear: "เสื้อคลุม",
      bottoms: "กางเกง",
      accessories: "แอ็กเซสซอรี",
    },
    sortLabel: "เรียงตาม",
    sortNewest: "ใหม่ล่าสุด",
    sortPriceAsc: "ราคา: ต่ำไปสูง",
    sortPriceDesc: "ราคา: สูงไปต่ำ",
    emptyTitle: "ไม่พบสินค้าตามเงื่อนไขที่เลือก",
    emptySubtitle: "ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองสถานะสินค้า",
    clearFilters: "ล้างตัวกรอง",
  },
  pdp: {
    home: "หน้าแรก",
    shop: "สินค้าทั้งหมด",
    sku: "รหัส SKU",
    color: "สี",
    size: "ไซส์",
    sizeGuide: "ตารางไซส์",
    sizeGuideTitle: "ตารางวัดไซส์และทรงเสื้อ",
    sizeGuideEmpty: "ขนาดวัดจริงของแบรนด์จะถูกอัปเดตโดย SOWESS BKK ก่อนเปิดขายจริง",
    readyNoticeTitle: "สินค้าพร้อมส่ง",
    readyNoticeBody: "มีสินค้าในสต็อกพร้อมส่ง ระบบจะจองสต็อกไว้ให้ 2 ชั่วโมงหลังยืนยันคำสั่งซื้อ",
    preOrderNoticeTitle: "สินค้าพรีออเดอร์",
    preOrderEtaLabel: "รอบจัดส่งโดยประมาณ",
    preOrderCapLabel: "โควต้าพรีออเดอร์",
    mixedCartRule: "ออเดอร์ที่มีสินค้าพร้อมส่งและพรีออเดอร์รวมกัน จะจัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง",
    reservationRule: "สต็อกพร้อมส่งที่ยังไม่ชำระเงินจะถูกจองไว้ 2 ชั่วโมง",
    addToBagPhase2: "ตะกร้าและการสั่งซื้อ — เปิดใช้ใน Phase 3",
    addToBagPhase2Note:
      "Phase 2 ครอบคลุมหน้าร้าน แคตตาล็อก 2 ภาษา ตัวเลือกสินค้า และแอดมินจัดการสินค้า ระบบตะกร้า Guest Checkout และการจองสต็อกจะเปิดใช้ใน Phase 3 หลังคุณอนุมัติ",
    soldOutBtn: "สินค้าหมด",
    selectVariantPrompt: "กรุณาเลือกสีและไซส์ที่มีสินค้า",
    detailsHeading: "รายละเอียดสินค้า",
    shippingHeading: "การจัดส่งและกติกาการจองสต็อก",
    shippingBody:
      "อัตราค่าจัดส่งและรายชื่อขนส่งจะยืนยันโดย SOWESS BKK ใน Phase 3–4 สต็อกพร้อมส่งจะถูกจองไว้ 2 ชั่วโมงหลังยืนยันคำสั่งซื้อ และตะกร้าผสมพร้อมส่ง+พรีออเดอร์จะจัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง",
    preOrderTermsHeading: "เงื่อนไขสินค้าพรีออเดอร์",
    relatedHeading: "สินค้าอื่นที่อาจถูกใจ",
  },
  footer: {
    shopHeading: "เลือกซื้อ",
    policiesHeading: "นโยบายร้านค้า",
    connectHeading: "ช่องทางติดต่อ",
    privacy: "นโยบายความเป็นส่วนตัว (PDPA)",
    terms: "เงื่อนไขการใช้งาน",
    shipping: "นโยบายการจัดส่ง",
    preOrderPolicy: "เงื่อนไขพรีออเดอร์",
    returns: "นโยบายการคืนและเปลี่ยนสินค้า",
    socialPlaceholder: "รอลิงก์โซเชียลทางการจากเจ้าของแบรนด์",
    rights: "© 2026 SOWESS BKK. สงวนลิขสิทธิ์",
    languageLabel: "ภาษา",
  },
  policyPlaceholderNotice:
    "ข้อความร่าง Placeholder — นโยบายทางกฎหมายและเงื่อนไขร้านค้าภาษาไทย/อังกฤษต้องได้รับและตรวจสอบโดยเจ้าของแบรนด์ SOWESS BKK ก่อนเปิดขายจริงใน Phase 6",
};

export function getDictionary(locale: Locale): Dictionary {
  return locale === "th" ? TH : EN;
}
