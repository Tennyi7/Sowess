export const ADMIN_LOCALE_COOKIE = "sowess_admin_locale";
export type AdminLocale = "th" | "en";

export function normalizeAdminLocale(raw?: string | null): AdminLocale {
  return raw === "en" ? "en" : "th";
}

export function tAdmin(locale: AdminLocale, th: string, en: string): string {
  return locale === "th" ? th : en;
}

export function formatAdminRoleLabel(locale: AdminLocale, roleCode: string): string {
  if (locale !== "th") return roleCode;
  const map: Record<string, string> = {
    owner: "เจ้าของร้าน (Owner)",
    store_manager: "ผู้จัดการร้าน (Store Manager)",
    order_fulfilment: "ทีมจัดส่ง (Order Fulfilment)",
    catalogue_editor: "ทีมสินค้า (Catalogue Editor)",
  };
  return map[roleCode] ?? roleCode;
}

export function formatAdminPaymentStatus(locale: AdminLocale, status: string): string {
  const map: Record<string, { th: string; en: string }> = {
    awaiting_payment: { th: "รอโอนเงิน", en: "Awaiting Payment" },
    payment_review: { th: "รอตรวจสลิป", en: "Payment Review" },
    paid: { th: "ชำระเงินแล้ว", en: "Paid" },
    rejected: { th: "ปฏิเสธสลิป", en: "Rejected" },
    needs_review: { th: "ต้องตรวจเพิ่ม", en: "Needs Review" },
    refunded: { th: "คืนเงินแล้ว", en: "Refunded" },
  };
  const found = map[status];
  return found ? (locale === "th" ? found.th : found.en) : status.replaceAll("_", " ");
}

export function formatAdminFulfilmentStatus(locale: AdminLocale, status: string): string {
  const map: Record<string, { th: string; en: string }> = {
    unfulfilled: { th: "ยังไม่จัดส่ง", en: "Unfulfilled" },
    processing: { th: "กำลังเตรียมส่ง", en: "Processing" },
    partially_fulfilled: { th: "จัดส่งบางส่วน", en: "Partially Fulfilled" },
    shipped: { th: "จัดส่งแล้ว", en: "Shipped" },
    completed: { th: "สำเร็จ", en: "Completed" },
    cancelled: { th: "ยกเลิกแล้ว", en: "Cancelled" },
  };
  const found = map[status];
  return found ? (locale === "th" ? found.th : found.en) : status.replaceAll("_", " ");
}

export function formatAdminSlipReviewStatus(locale: AdminLocale, status: string): string {
  const map: Record<string, { th: string; en: string }> = {
    pending: { th: "รอตรวจสอบ", en: "Pending" },
    approved: { th: "อนุมัติแล้ว", en: "Approved" },
    rejected: { th: "ปฏิเสธสลิป", en: "Rejected" },
    needs_review: { th: "ต้องตรวจเพิ่ม", en: "Needs Review" },
  };
  const found = map[status];
  return found ? (locale === "th" ? found.th : found.en) : status.replaceAll("_", " ");
}

export function formatAdminProductStatus(locale: AdminLocale, status: string): string {
  const map: Record<string, { th: string; en: string }> = {
    draft: { th: "ฉบับร่าง (Draft)", en: "Draft" },
    active: { th: "เปิดขาย (Active)", en: "Active" },
    sold_out: { th: "สินค้าหมด (Sold Out)", en: "Sold Out" },
    archived: { th: "เก็บถาวร (Archived)", en: "Archived" },
  };
  const found = map[status];
  return found ? (locale === "th" ? found.th : found.en) : status;
}

export function formatAdminAvailability(locale: AdminLocale, availability: string): string {
  const map: Record<string, { th: string; en: string }> = {
    ready_to_ship: { th: "พร้อมส่ง", en: "Ready to Ship" },
    pre_order: { th: "พรีออเดอร์", en: "Pre-Order" },
    mixed: { th: "พร้อมส่ง + พรีออเดอร์", en: "Mixed" },
    sold_out: { th: "สินค้าหมด", en: "Sold Out" },
  };
  const found = map[availability];
  return found ? (locale === "th" ? found.th : found.en) : availability.replaceAll("_", " ");
}

/**
 * Translates known backend / Zod error strings for Thai admin users while keeping
 * backend English exceptions intact for server logs and unit tests.
 */
export function localizeAdminError(locale: AdminLocale, raw: string): string {
  if (locale !== "th") return raw;
  const msg = raw.trim();
  if (/already been initialized/i.test(msg)) return "ระบบมีบัญชีเจ้าของร้านอยู่แล้ว";
  if (/UNIQUE.*slug/i.test(msg)) return "ลิงก์สินค้า (Slug) นี้ถูกใช้งานแล้ว กรุณาตั้งชื่อใหม่";
  if (/UNIQUE.*sku/i.test(msg)) return "รหัส SKU นี้ถูกใช้งานแล้ว กรุณาใช้รหัสอื่น";
  if (/UNIQUE.*email/i.test(msg)) return "อีเมลนี้มีบัญชีผู้ดูแลระบบอยู่แล้ว";
  if (/Slug must contain lowercase/i.test(msg))
    return "Slug ต้องใช้ตัวพิมพ์เล็ก a-z ตัวเลข และขีดกลาง (-) เท่านั้น";
  if (/SKU must use uppercase/i.test(msg))
    return "รหัส SKU ต้องใช้ตัวอักษรภาษาอังกฤษ ตัวเลข และขีดกลาง (-) เท่านั้น";
  if (/Compare-at price must be greater/i.test(msg))
    return "ราคาก่อนลด (Compare-at) ต้องมากกว่าหรือเท่ากับราคาขายจริง";
  if (/Pre-order.*estimated dispatch/i.test(msg))
    return "สินค้าพรีออเดอร์ต้องระบุรอบจัดส่งโดยประมาณทั้งภาษาไทยและภาษาอังกฤษ";
  if (/Ready stock cannot be lower than currently reserved/i.test(msg))
    return "ไม่สามารถลดสต็อกพร้อมส่งให้ต่ำกว่าจำนวนที่ลูกค้ากำลังจองอยู่ได้";
  if (/Pre-order cap cannot be lower than already-ordered/i.test(msg))
    return "ไม่สามารถลดโควต้าพรีออเดอร์ให้ต่ำกว่าจำนวนที่ลูกค้าสั่งไปแล้วได้";
  if (/already finalized/i.test(msg))
    return "สถานะชำระเงินของออเดอร์นี้สรุปแล้ว (Paid/Refunded) ไม่สามารถแก้ไขผ่านการตรวจสลิปได้";
  if (/Cannot review payment for a cancelled order/i.test(msg))
    return "ไม่สามารถตรวจสลิปของออเดอร์ที่ยกเลิกแล้วได้";
  if (/Cancelled orders cannot be reopened/i.test(msg))
    return "ออเดอร์ที่ยกเลิกแล้วไม่สามารถเปิดกลับมาใหม่ได้";
  if (/Completed orders cannot change fulfilment/i.test(msg))
    return "ออเดอร์ที่เสร็จสมบูรณ์แล้วไม่สามารถเปลี่ยนสถานะจัดส่งได้";
  if (/verified as Paid before/i.test(msg))
    return "ต้องยืนยันสถานะชำระเงินเป็น Paid ก่อนจึงจะเปลี่ยนเป็นกำลังจัดส่งหรือใส่เลขพัสดุได้";
  if (/Cannot record shipment for a cancelled order/i.test(msg))
    return "ไม่สามารถบันทึกเลขพัสดุให้ออเดอร์ที่ยกเลิกแล้วได้";
  if (/changed concurrently/i.test(msg))
    return "สถานะออเดอร์เพิ่งถูกเปลี่ยนแปลงโดยผู้ดูแลท่านอื่น กรุณารีเฟรชหน้าแล้วลองใหม่";
  if (/Stock reservation state mismatch/i.test(msg))
    return "จำนวนสต็อกที่จองไว้ไม่ตรงกับฐานข้อมูล กรุณาตรวจสอบสต็อกของสินค้าในออเดอร์นี้";
  if (/last active Owner/i.test(msg))
    return "ไม่สามารถปิดใช้งานหรือลดสิทธิ์บัญชีเจ้าของร้าน (Owner) บัญชีสุดท้ายได้";
  if (/Current password is incorrect/i.test(msg)) return "รหัสผ่านปัจจุบันไม่ถูกต้อง";
  if (/Display name must be between 2 and 100/i.test(msg))
    return "ชื่อแสดงผลต้องมีความยาว 2–100 ตัวอักษร";
  if (/Password must be at least 12/i.test(msg)) return "รหัสผ่านต้องยาวอย่างน้อย 12 ตัวอักษร";
  if (/Must include an uppercase/i.test(msg)) return "รหัสผ่านต้องมีตัวพิมพ์ใหญ่อย่างน้อย 1 ตัว";
  if (/Must include a lowercase/i.test(msg)) return "รหัสผ่านต้องมีตัวพิมพ์เล็กอย่างน้อย 1 ตัว";
  if (/Must include a number/i.test(msg)) return "รหัสผ่านต้องมีตัวเลขอย่างน้อย 1 ตัว";
  if (/Enter 0 or a valid THB/i.test(msg))
    return "กรุณากรอก 0 หรือจำนวนเงินบาทที่ถูกต้อง (ทศนิยมไม่เกิน 2 ตำแหน่ง)";
  if (/Valid email address required/i.test(msg)) return "กรุณากรอกอีเมลให้ถูกต้อง";
  if (/Cannot permanently delete a product that has order history/i.test(msg))
    return "ไม่สามารถลบสินค้าที่มีประวัติคำสั่งซื้อแล้วได้ กรุณาใช้วิธี 'เก็บถาวร' แทน";
  if (/Cannot permanently delete a product with reserved or pre-ordered stock/i.test(msg))
    return "ไม่สามารถลบสินค้าที่มียอดจองสต็อกหรือยอดพรีออเดอร์ค้างอยู่ได้";
  if (/Product not found/i.test(msg)) return "ไม่พบข้อมูลสินค้าดังกล่าว (อาจถูกลบไปแล้ว)";
  if (/must start with https:\/\//i.test(msg))
    return "ลิงก์โซเชียลต้องขึ้นต้นด้วย https:// เท่านั้นเพื่อความปลอดภัย";
  if (/CTA link must start with a single/i.test(msg))
    return "ลิงก์ปุ่มบนหน้าแรกต้องเป็นเส้นทางภายในเว็บที่ขึ้นต้นด้วย / เช่น /shop หรือ /collections/drop-01";
  if (/Hero image must be a valid/i.test(msg))
    return "รูปภาพ Hero Banner ไม่ถูกต้อง รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 450 KB";
  return msg;
}
