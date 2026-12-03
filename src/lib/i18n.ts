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
    account: string;
    signIn: string;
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
  cart: {
    title: string;
    emptyTitle: string;
    emptySub: string;
    continueShopping: string;
    viewBag: string;
    proceedCheckout: string;
    subtotal: string;
    shipping: string;
    shippingTbd: string;
    grandTotal: string;
    remove: string;
    mixedNoticeTitle: string;
    mixedNoticeBody: string;
    reservationNote: string;
    unavailableWarning: string;
    addToBag: string;
    addedToBag: string;
    trackOrder: string;
  };
  checkout: {
    title: string;
    backToBag: string;
    contactHeading: string;
    addressHeading: string;
    paymentHeading: string;
    summaryHeading: string;
    fullName: string;
    phone: string;
    emailOptional: string;
    addressLine: string;
    subdistrict: string;
    district: string;
    province: string;
    postalCode: string;
    deliveryNote: string;
    orderNote: string;
    paymentMethodTitle: string;
    paymentMethodDesc: string;
    acceptPolicies: string;
    confirmOrder: string;
    submitting: string;
    serverTotalsNote: string;
    stagingNotice: string;
  };
  order: {
    confirmedTitle: string;
    orderRefLabel: string;
    copyLink: string;
    copied: string;
    keepLinkWarning: string;
    paymentStatusLabel: string;
    fulfilmentStatusLabel: string;
    reservationUntilLabel: string;
    expiredBanner: string;
    itemsHeading: string;
    shippingToHeading: string;
    paymentNextStepHeading: string;
    paymentPhase4Placeholder: string;
    notFoundTitle: string;
    notFoundBody: string;
    trackTitle: string;
    trackSubtitle: string;
    orderRefPlaceholder: string;
    tokenLabel: string;
    tokenPlaceholder: string;
    trackSubmit: string;
    paymentStatuses: Record<string, string>;
    fulfilmentStatuses: Record<string, string>;
  };
  account: {
    title: string;
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    resetTitle: string;
    resetSubtitle: string;
    email: string;
    fullName: string;
    phoneOptional: string;
    password: string;
    confirmPassword: string;
    currentPassword: string;
    newPassword: string;
    passwordHint: string;
    acceptPdpa: string;
    signInBtn: string;
    registerBtn: string;
    signOutBtn: string;
    noAccountPrompt: string;
    createAccountLink: string;
    haveAccountPrompt: string;
    signInLink: string;
    guestContinue: string;
    forgotPasswordTitle: string;
    forgotPasswordBody: string;
    resetSubmitBtn: string;
    profileTab: string;
    addressesTab: string;
    ordersTab: string;
    securityTab: string;
    saveProfileBtn: string;
    savedAddressesHeading: string;
    noAddresses: string;
    addAddressHeading: string;
    addressLabel: string;
    recipientName: string;
    setDefault: string;
    defaultBadge: string;
    editBtn: string;
    saveChangesBtn: string;
    cancelBtn: string;
    deleteBtn: string;
    addAddressBtn: string;
    changePasswordHeading: string;
    changePasswordBtn: string;
    deleteAccountHeading: string;
    deleteAccountWarning: string;
    deleteAccountPhrase: string;
    deleteAccountBtn: string;
    ordersHeading: string;
    noOrders: string;
    viewOrderDetail: string;
    backToAccount: string;
    backToOrders: string;
    checkoutSignedInBanner: (email: string) => string;
    checkoutGuestBanner: string;
    checkoutSignInOptional: string;
    checkoutUseSavedAddress: string;
  };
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
    account: "ACCOUNT",
    signIn: "SIGN IN",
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
    statementNote: "Minimal Luxury Streetwear — Bangkok Independent Label",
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
      "Flat-rate Thailand shipping is displayed clearly at checkout. Unpaid ready-to-ship stock is reserved for 2 hours upon order confirmation. Mixed Ready-to-Ship + Pre-Order carts ship together once pre-order items are ready.",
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
    "DRAFT FOR REVIEW — Official Thai/English legal and store policies must be reviewed and approved by the SOWESS BKK owner (and legal advisor where appropriate) before public launch.",
  cart: {
    title: "YOUR BAG",
    emptyTitle: "YOUR BAG IS EMPTY",
    emptySub: "Explore ready-to-ship pieces or limited pre-order drops.",
    continueShopping: "CONTINUE SHOPPING",
    viewBag: "VIEW FULL BAG",
    proceedCheckout: "PROCEED TO CHECKOUT",
    subtotal: "Subtotal",
    shipping: "Shipping",
    shippingTbd: "THB 0 (Owner to configure flat rate in Admin)",
    grandTotal: "Grand Total",
    remove: "Remove",
    mixedNoticeTitle: "MIXED CART — SHIP TOGETHER",
    mixedNoticeBody:
      "This order includes pre-order items. All items will ship together once pre-order items are ready.",
    reservationNote: "Unpaid ready-to-ship stock is reserved for 2 hours after order confirmation.",
    unavailableWarning: "Some items in your bag are out of stock or inactive. Remove or reduce quantity to continue.",
    addToBag: "ADD TO BAG",
    addedToBag: "ADDED TO BAG",
    trackOrder: "TRACK ORDER",
  },
  checkout: {
    title: "CHECKOUT",
    backToBag: "BACK TO BAG",
    contactHeading: "1. CONTACT INFORMATION",
    addressHeading: "2. SHIPPING ADDRESS (THAILAND)",
    paymentHeading: "3. PAYMENT METHOD",
    summaryHeading: "ORDER SUMMARY",
    fullName: "Full Name *",
    phone: "Phone Number *",
    emailOptional: "Email (Optional)",
    addressLine: "Address Line (House No., Building, Soi, Road) *",
    subdistrict: "Subdistrict (Khwaeng / Tambon) *",
    district: "District (Khet / Amphoe) *",
    province: "Province *",
    postalCode: "Postal Code (5 digits) *",
    deliveryNote: "Delivery Note (Optional)",
    orderNote: "Order Note (Optional)",
    paymentMethodTitle: "Manual Bank Transfer / PromptPay QR",
    paymentMethodDesc:
      "Your order enters Awaiting Payment with stock reserved for 2 hours. Upload your payment slip privately on the order page for manual admin verification.",
    acceptPolicies:
      "I acknowledge the 2-hour stock reservation rule, mixed-cart ship-together policy, pre-order terms, and privacy notice.",
    confirmOrder: "CONFIRM ORDER",
    submitting: "CONFIRMING ORDER...",
    serverTotalsNote: "Prices, stock, and totals are strictly recalculated on the server.",
    stagingNotice:
      "STAGING PREVIEW — Synthetic sample catalogue & test orders only. Real bank details remain disabled until official Go-Live.",
  },
  order: {
    confirmedTitle: "ORDER SUMMARY",
    orderRefLabel: "ORDER REF",
    copyLink: "COPY PRIVATE TRACKING LINK",
    copied: "COPIED",
    keepLinkWarning: "Save this private link to check order status and tracking updates.",
    paymentStatusLabel: "PAYMENT STATUS",
    fulfilmentStatusLabel: "FULFILMENT STATUS",
    reservationUntilLabel: "Stock reservation expires at (Thailand UTC+7)",
    expiredBanner:
      "This order expired after the 2-hour unpaid reservation window. Reserved stock has been released and the order is cancelled.",
    itemsHeading: "ORDER ITEMS (IMMUTABLE SNAPSHOT)",
    shippingToHeading: "SHIPPING DETAILS",
    paymentNextStepHeading: "PAYMENT INSTRUCTIONS & SLIP UPLOAD",
    paymentPhase4Placeholder:
      "Phase 3 Test Mode: Authentic SOWESS BKK bank account details, PromptPay QR image, and private payment slip upload will be integrated in Phase 4 after owner approval. Never send real money during staging tests.",
    notFoundTitle: "ORDER NOT FOUND OR INVALID TOKEN",
    notFoundBody:
      "Please check both your non-sequential order reference (SW-XXXXXXXX) and private access token.",
    trackTitle: "TRACK GUEST ORDER",
    trackSubtitle: "Enter your order reference and private access token from your order confirmation.",
    orderRefPlaceholder: "SW-XXXXXXXX",
    tokenLabel: "Private Access Token",
    tokenPlaceholder: "Paste your 64-character private token",
    trackSubmit: "VIEW ORDER STATUS",
    paymentStatuses: {
      awaiting_payment: "Awaiting Payment",
      payment_review: "Payment Under Review",
      paid: "Paid",
      needs_review: "Needs Additional Review",
      rejected: "Payment Rejected",
      refunded: "Refunded",
    },
    fulfilmentStatuses: {
      unfulfilled: "Unfulfilled",
      processing: "Preparing Order",
      partially_fulfilled: "Partially Fulfilled",
      shipped: "Shipped",
      completed: "Completed",
      cancelled: "Cancelled",
    },
  },
  account: {
    title: "MY ACCOUNT",
    loginTitle: "SIGN IN",
    loginSubtitle: "Access your order history, saved shipping addresses, and account settings.",
    registerTitle: "CREATE ACCOUNT",
    registerSubtitle: "Optional membership — save Thai shipping addresses and track all your orders in one place.",
    resetTitle: "RESET PASSWORD",
    resetSubtitle: "Set a new password using your single-use 15-minute reset link.",
    email: "Email Address *",
    fullName: "Full Name *",
    phoneOptional: "Phone Number (Optional)",
    password: "Password *",
    confirmPassword: "Confirm Password *",
    currentPassword: "Current Password *",
    newPassword: "New Password *",
    passwordHint: "At least 12 characters with uppercase, lowercase, and a number.",
    acceptPdpa: "I have read and accept the SOWESS BKK Privacy Policy (PDPA).",
    signInBtn: "SIGN IN",
    registerBtn: "CREATE ACCOUNT",
    signOutBtn: "SIGN OUT",
    noAccountPrompt: "New to SOWESS BKK?",
    createAccountLink: "Create an account",
    haveAccountPrompt: "Already have an account?",
    signInLink: "Sign in",
    guestContinue: "Or continue shopping & checkout as Guest without an account",
    forgotPasswordTitle: "Forgot your password?",
    forgotPasswordBody:
      "Message SOWESS BKK directly on official Instagram @sowess.bkk with your registered email. Our owner admin will verify your identity and issue a 15-minute single-use password reset link.",
    resetSubmitBtn: "UPDATE PASSWORD",
    profileTab: "PROFILE",
    addressesTab: "SHIPPING ADDRESSES",
    ordersTab: "ORDER HISTORY",
    securityTab: "SECURITY & PDPA",
    saveProfileBtn: "SAVE PROFILE",
    savedAddressesHeading: "SAVED THAILAND SHIPPING ADDRESSES",
    noAddresses: "No saved shipping addresses yet. Add one to pre-fill checkout automatically.",
    addAddressHeading: "ADD NEW ADDRESS",
    addressLabel: "Label (e.g. Home, Office) *",
    recipientName: "Recipient Name *",
    setDefault: "Set as default",
    defaultBadge: "DEFAULT",
    editBtn: "Edit",
    saveChangesBtn: "SAVE CHANGES",
    cancelBtn: "CANCEL",
    deleteBtn: "Delete",
    addAddressBtn: "SAVE ADDRESS",
    changePasswordHeading: "CHANGE PASSWORD",
    changePasswordBtn: "UPDATE PASSWORD",
    deleteAccountHeading: "DELETE ACCOUNT (PDPA ERASURE)",
    deleteAccountWarning:
      "Permanently removes your saved addresses and active sessions, unlinks past orders, and anonymizes your account. This cannot be undone.",
    deleteAccountPhrase: "Type DELETE to confirm *",
    deleteAccountBtn: "PERMANENTLY DELETE ACCOUNT",
    ordersHeading: "MY ORDERS",
    noOrders: "You have not placed any orders while signed in yet.",
    viewOrderDetail: "VIEW ORDER",
    backToAccount: "BACK TO MY ACCOUNT",
    backToOrders: "BACK TO ORDER HISTORY",
    checkoutSignedInBanner: (email) =>
      `Signed in as ${email} — this order will be saved to your My Account order history.`,
    checkoutGuestBanner: "Checking out as Guest — no account required.",
    checkoutSignInOptional: "Sign in (optional)",
    checkoutUseSavedAddress: "Select saved address",
  },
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
    account: "บัญชีของฉัน",
    signIn: "เข้าสู่ระบบ",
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
    statementNote: "Minimal Luxury Streetwear — แบรนด์เสื้อผ้าอิสระจากกรุงเทพฯ",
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
      "อัตราค่าจัดส่งในประเทศไทยแสดงชัดเจนที่หน้า Checkout ก่อนยืนยันคำสั่งซื้อ สต็อกพร้อมส่งจะถูกจองไว้ 2 ชั่วโมงหลังยืนยันคำสั่งซื้อ และตะกร้าผสมพร้อมส่ง+พรีออเดอร์จะจัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง",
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
    "ฉบับร่างรอตรวจสอบ — นโยบายทางกฎหมายและเงื่อนไขร้านค้าภาษาไทย/อังกฤษต้องได้รับการตรวจสอบและอนุมัติจากเจ้าของแบรนด์ SOWESS BKK (และผู้เชี่ยวชาญตามความเหมาะสม) ก่อนเปิดขายจริง",
  cart: {
    title: "ตะกร้าสินค้า",
    emptyTitle: "ยังไม่มีสินค้าในตะกร้า",
    emptySub: "เลือกชมสินค้าพร้อมส่งหรือคอลเลกชันพรีออเดอร์ของ SOWESS BKK",
    continueShopping: "เลือกซื้อสินค้าต่อ",
    viewBag: "ดูตะกร้าทั้งหมด",
    proceedCheckout: "ดำเนินการสั่งซื้อ",
    subtotal: "ยอดรวมสินค้า",
    shipping: "ค่าจัดส่ง",
    shippingTbd: "THB 0 (เจ้าของร้านตั้งค่าอัตราค่าส่งได้ในหน้าแอดมิน)",
    grandTotal: "ยอดรวมสุทธิ",
    remove: "ลบ",
    mixedNoticeTitle: "ตะกร้าผสม — จัดส่งพร้อมกัน",
    mixedNoticeBody:
      "ออเดอร์นี้มีสินค้าพรีออเดอร์ สินค้าทั้งหมดจะจัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมส่ง",
    reservationNote: "ระบบจะจองสต็อกสินค้าพร้อมส่งไว้ให้ 2 ชั่วโมงหลังยืนยันคำสั่งซื้อ",
    unavailableWarning: "มีสินค้าบางรายการในตะกร้าหมดสต็อกหรือไม่พร้อมขาย กรุณาลบหรือลดจำนวนก่อนดำเนินการต่อ",
    addToBag: "เพิ่มลงตะกร้า",
    addedToBag: "เพิ่มลงตะกร้าแล้ว",
    trackOrder: "ติดตามออเดอร์",
  },
  checkout: {
    title: "สั่งซื้อสินค้า",
    backToBag: "กลับไปที่ตะกร้า",
    contactHeading: "1. ข้อมูลติดต่อ",
    addressHeading: "2. ที่อยู่จัดส่ง (ประเทศไทย)",
    paymentHeading: "3. วิธีชำระเงิน",
    summaryHeading: "สรุปคำสั่งซื้อ",
    fullName: "ชื่อ-นามสกุล *",
    phone: "เบอร์โทรศัพท์ *",
    emailOptional: "อีเมล (ไม่บังคับ)",
    addressLine: "ที่อยู่ (บ้านเลขที่ อาคาร ซอย ถนน) *",
    subdistrict: "แขวง / ตำบล *",
    district: "เขต / อำเภอ *",
    province: "จังหวัด *",
    postalCode: "รหัสไปรษณีย์ (5 หลัก) *",
    deliveryNote: "หมายเหตุถึงผู้จัดส่ง (ไม่บังคับ)",
    orderNote: "หมายเหตุคำสั่งซื้อ (ไม่บังคับ)",
    paymentMethodTitle: "โอนเงินผ่านธนาคาร / PromptPay QR (ตรวจสลิปโดยแอดมิน)",
    paymentMethodDesc:
      "ออเดอร์จะเข้าสู่สถานะรอชำระเงินพร้อมจองสต็อกให้ 2 ชั่วโมง คุณสามารถอัปโหลดสลิปส่วนตัวได้ที่หน้าคำสั่งซื้อเพื่อให้แอดมินตรวจสอบยอดจริง",
    acceptPolicies:
      "รับทราบเงื่อนไขการจองสต็อก 2 ชั่วโมง กติกาตะกร้าผสมส่งพร้อมกัน เงื่อนไขพรีออเดอร์ และประกาศความเป็นส่วนตัว (PDPA)",
    confirmOrder: "ยืนยันคำสั่งซื้อ",
    submitting: "กำลังสร้างคำสั่งซื้อ...",
    serverTotalsNote: "ราคา สต็อก และยอดสุทธิถูกตรวจสอบและคำนวณใหม่ฝั่งเซิร์ฟเวอร์ทุกครั้ง",
    stagingNotice:
      "โหมดพรีวิว Staging — แสดงข้อมูลสินค้าจำลองและคำสั่งซื้อทดสอบเท่านั้น ยังไม่เปิดแสดงบัญชีรับเงินจริงจนกว่าจะอนุมัติ Go-Live",
  },
  order: {
    confirmedTitle: "รายละเอียดคำสั่งซื้อ",
    orderRefLabel: "เลขออเดอร์",
    copyLink: "คัดลอกลิงก์ติดตามส่วนตัว",
    copied: "คัดลอกแล้ว",
    keepLinkWarning: "เก็บรักษาลิงก์ส่วนตัวนี้ไว้สำหรับตรวจสอบสถานะคำสั่งซื้อและเลขพัสดุ",
    paymentStatusLabel: "สถานะการชำระเงิน",
    fulfilmentStatusLabel: "สถานะการจัดส่ง",
    reservationUntilLabel: "หมดเวลาจองสต็อก (เวลาไทย UTC+7)",
    expiredBanner:
      "คำสั่งซื้อนี้หมดเวลาชำระเงินภายใน 2 ชั่วโมงแล้ว ระบบได้คืนสต็อกและยกเลิกคำสั่งซื้อเรียบร้อย",
    itemsHeading: "รายการสินค้า (บันทึก Snapshot ณ เวลาสั่งซื้อ)",
    shippingToHeading: "ข้อมูลการจัดส่ง",
    paymentNextStepHeading: "ข้อมูลการชำระเงินและแนบสลิป",
    paymentPhase4Placeholder:
      "โหมดทดสอบ Phase 3: ข้อมูลบัญชีธนาคารจริง PromptPay QR ของ SOWESS BKK และระบบอัปโหลดสลิปส่วนตัวจะเชื่อมต่อใน Phase 4 หลังเจ้าของอนุมัติ ห้ามโอนเงินจริงในขั้นตอนทดสอบ",
    notFoundTitle: "ไม่พบคำสั่งซื้อ หรือโทเค็นไม่ถูกต้อง",
    notFoundBody: "กรุณาตรวจสอบเลขออเดอร์ (SW-XXXXXXXX) และโทเค็นส่วนตัวให้ถูกต้อง",
    trackTitle: "ติดตามคำสั่งซื้อ (Guest)",
    trackSubtitle: "กรอกเลขออเดอร์และโทเค็นส่วนตัวจากหน้ายืนยันคำสั่งซื้อ",
    orderRefPlaceholder: "SW-XXXXXXXX",
    tokenLabel: "โทเค็นส่วนตัว (Access Token)",
    tokenPlaceholder: "วางโทเค็นความยาว 64 ตัวอักษร",
    trackSubmit: "ตรวจสอบสถานะออเดอร์",
    paymentStatuses: {
      awaiting_payment: "รอชำระเงิน",
      payment_review: "รอตรวจสอบการชำระเงิน",
      paid: "ชำระเงินแล้ว",
      needs_review: "ต้องการข้อมูลตรวจสอบเพิ่มเติม",
      rejected: "การชำระเงินไม่ผ่านการตรวจสอบ",
      refunded: "คืนเงินแล้ว",
    },
    fulfilmentStatuses: {
      unfulfilled: "ยังไม่จัดส่ง",
      processing: "กำลังเตรียมจัดส่ง",
      partially_fulfilled: "จัดส่งบางส่วน",
      shipped: "จัดส่งแล้ว",
      completed: "สำเร็จ",
      cancelled: "ยกเลิกแล้ว",
    },
  },
  account: {
    title: "บัญชีของฉัน",
    loginTitle: "เข้าสู่ระบบสมาชิก",
    loginSubtitle: "ดูประวัติการสั่งซื้อย้อนหลัง จัดการที่อยู่จัดส่ง และตั้งค่าบัญชีของคุณ",
    registerTitle: "สมัครสมาชิก",
    registerSubtitle: "ทางเลือกสำหรับลูกค้า — บันทึกที่อยู่จัดส่งในไทยและติดตามทุกคำสั่งซื้อได้ในที่เดียว",
    resetTitle: "ตั้งรหัสผ่านใหม่",
    resetSubtitle: "ตั้งรหัสผ่านใหม่ด้วยลิงก์รีเซ็ตแบบใช้ครั้งเดียว (อายุ 15 นาที)",
    email: "อีเมล *",
    fullName: "ชื่อ-นามสกุล *",
    phoneOptional: "เบอร์โทรศัพท์ (ไม่บังคับ)",
    password: "รหัสผ่าน *",
    confirmPassword: "ยืนยันรหัสผ่าน *",
    currentPassword: "รหัสผ่านปัจจุบัน *",
    newPassword: "รหัสผ่านใหม่ *",
    passwordHint: "อย่างน้อย 12 ตัวอักษร ประกอบด้วยตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลข",
    acceptPdpa: "ฉันได้อ่านและยอมรับนโยบายความเป็นส่วนตัว (PDPA) ของ SOWESS BKK",
    signInBtn: "เข้าสู่ระบบ",
    registerBtn: "สมัครสมาชิก",
    signOutBtn: "ออกจากระบบ",
    noAccountPrompt: "ยังไม่มีบัญชีสมาชิก?",
    createAccountLink: "สมัครสมาชิกใหม่",
    haveAccountPrompt: "มีบัญชีสมาชิกอยู่แล้ว?",
    signInLink: "เข้าสู่ระบบ",
    guestContinue: "หรือเลือกซื้อและสั่งซื้อแบบ Guest Checkout โดยไม่ต้องสมัครสมาชิก",
    forgotPasswordTitle: "ลืมรหัสผ่าน?",
    forgotPasswordBody:
      "ติดต่อ SOWESS BKK ทาง Instagram ทางการ @sowess.bkk พร้อมแจ้งอีเมลที่สมัครไว้ เจ้าของร้านจะยืนยันตัวตนและออกลิงก์รีเซ็ตรหัสผ่านแบบใช้ครั้งเดียว (หมดอายุใน 15 นาที) ให้คุณ",
    resetSubmitBtn: "บันทึกรหัสผ่านใหม่",
    profileTab: "ข้อมูลส่วนตัว",
    addressesTab: "ที่อยู่จัดส่ง",
    ordersTab: "ประวัติการสั่งซื้อ",
    securityTab: "ความปลอดภัย & PDPA",
    saveProfileBtn: "บันทึกข้อมูลส่วนตัว",
    savedAddressesHeading: "ที่อยู่จัดส่งในประเทศไทยที่บันทึกไว้",
    noAddresses: "ยังไม่มีที่อยู่จัดส่งที่บันทึกไว้ เพิ่มที่อยู่เพื่อกรอกอัตโนมัติในหน้า Checkout",
    addAddressHeading: "เพิ่มที่อยู่ใหม่",
    addressLabel: "ชื่อเรียกที่อยู่ (เช่น บ้าน, ที่ทำงาน) *",
    recipientName: "ชื่อผู้รับ *",
    setDefault: "ตั้งเป็นค่าเริ่มต้น",
    defaultBadge: "ค่าเริ่มต้น",
    editBtn: "แก้ไข",
    saveChangesBtn: "บันทึกการแก้ไข",
    cancelBtn: "ยกเลิก",
    deleteBtn: "ลบ",
    addAddressBtn: "บันทึกที่อยู่",
    changePasswordHeading: "เปลี่ยนรหัสผ่าน",
    changePasswordBtn: "อัปเดตรหัสผ่าน",
    deleteAccountHeading: "ลบบัญชีสมาชิก (สิทธิ PDPA)",
    deleteAccountWarning:
      "ลบที่อยู่จัดส่งและเซสชันทั้งหมด ตัดการเชื่อมโยงบัญชีจากออเดอร์เดิม และทำให้ข้อมูลบัญชีไม่สามารถระบุตัวตนได้ถาวร การดำเนินการนี้ไม่สามารถย้อนกลับได้",
    deleteAccountPhrase: "พิมพ์คำว่า DELETE เพื่อยืนยัน *",
    deleteAccountBtn: "ลบบัญชีถาวร",
    ordersHeading: "ประวัติคำสั่งซื้อของฉัน",
    noOrders: "ยังไม่มีคำสั่งซื้อที่สั่งขณะเข้าสู่ระบบ",
    viewOrderDetail: "ดูรายละเอียด",
    backToAccount: "กลับไปหน้าบัญชีของฉัน",
    backToOrders: "กลับไปประวัติคำสั่งซื้อ",
    checkoutSignedInBanner: (email) =>
      `กำลังสั่งซื้อในนามสมาชิก (${email}) — คำสั่งซื้อนี้จะถูกบันทึกในหน้าบัญชีของฉันโดยอัตโนมัติ`,
    checkoutGuestBanner: "กำลังสั่งซื้อแบบ Guest — ไม่จำเป็นต้องสมัครสมาชิก",
    checkoutSignInOptional: "เข้าสู่ระบบ (ไม่บังคับ)",
    checkoutUseSavedAddress: "เลือกที่อยู่ที่บันทึกไว้",
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return locale === "th" ? TH : EN;
}
