import { NextResponse } from "next/server";
import { guestCheckoutSchema } from "@/lib/validation/checkout";
import { createGuestOrderAtomic } from "@/lib/db/orders";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { isAllowedSameOrigin } from "@/lib/security/origin-guard";

function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

function localizeCheckoutValidation(isTh: boolean, raw: string): string {
  if (!isTh) return raw;
  if (/Cart cannot be empty/i.test(raw)) return "ตะกร้าสินค้าว่างเปล่า กรุณาเลือกสินค้าก่อนสั่งซื้อ";
  if (/Full name is required/i.test(raw)) return "กรุณากรอกชื่อ-นามสกุลผู้รับ (อย่างน้อย 2 ตัวอักษร)";
  if (/Valid phone number|Invalid phone/i.test(raw))
    return "กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง (8–24 หลัก)";
  if (/Invalid email/i.test(raw)) return "รูปแบบอีเมลไม่ถูกต้อง";
  if (/Shipping address is required/i.test(raw)) return "กรุณากรอกที่อยู่สำหรับจัดส่ง";
  if (/Subdistrict is required/i.test(raw)) return "กรุณากรอกแขวง / ตำบล";
  if (/District is required/i.test(raw)) return "กรุณากรอกเขต / อำเภอ";
  if (/Province is required/i.test(raw)) return "กรุณากรอกจังหวัด";
  if (/postal code must be 5 digits/i.test(raw)) return "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก";
  if (/accept the store, pre-order, and privacy/i.test(raw))
    return "กรุณาติ๊กยอมรับนโยบายร้านค้า พรีออเดอร์ และความเป็นส่วนตัวก่อนยืนยันคำสั่งซื้อ";
  return "ข้อมูลฟอร์มสั่งซื้อไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
}

export async function POST(request: Request) {
  if (!isAllowedSameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked. / บล็อกคำขอข้ามโดเมน" },
      { status: 403 }
    );
  }
  const ip = getClientIp(request);
  const limit = consumeRateLimit(`checkout:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `พยายามสั่งซื้อบ่อยเกินไป กรุณารออีก ${limit.retryAfterSec} วินาที / Too many checkout attempts. Retry in ${limit.retryAfterSec}s.`,
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const reqLocale =
    typeof body === "object" && body !== null && "locale" in body && (body as { locale?: unknown }).locale === "en"
      ? "en"
      : "th";
  const isTh = reqLocale === "th";

  const parsed = guestCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    const rawMsg = parsed.error.issues[0]?.message ?? "Invalid checkout form data";
    return NextResponse.json(
      { error: localizeCheckoutValidation(isTh, rawMsg) },
      { status: 400 }
    );
  }

  // Server-derived customer identity (never trust client-supplied customer_id)
  const currentCustomer = await getCurrentCustomer();

  const res = await createGuestOrderAtomic({
    idempotencyKey: parsed.data.idempotencyKey,
    locale: parsed.data.locale,
    customer_id: currentCustomer?.id ?? null,
    items: parsed.data.items,
    customer_name: parsed.data.customer_name,
    customer_phone: parsed.data.customer_phone,
    customer_email: parsed.data.customer_email,
    shipping_address_line: parsed.data.shipping_address_line,
    subdistrict: parsed.data.subdistrict,
    district: parsed.data.district,
    province: parsed.data.province,
    postal_code: parsed.data.postal_code,
    delivery_note: parsed.data.delivery_note,
    order_note: parsed.data.order_note,
  });

  if (!res.ok) {
    let localizedError = res.message;
    if (parsed.data.locale === "th") {
      if (res.code === "INSUFFICIENT_STOCK") {
        localizedError = res.failedSku
          ? `สต็อกหรือโควต้าพรีออเดอร์ของรหัส ${res.failedSku} ไม่เพียงพอ กรุณาปรับจำนวนในตะกร้าแล้วลองใหม่`
          : "สต็อกสินค้าบางรายการไม่เพียงพอ กรุณาปรับจำนวนในตะกร้าแล้วลองใหม่";
      } else if (res.code === "PRODUCT_INACTIVE") {
        localizedError = res.failedSku
          ? `สินค้าหรือตัวเลือกรหัส ${res.failedSku} ปิดการจำหน่ายแล้ว กรุณาลบออกจากตะกร้า`
          : "สินค้าบางรายการปิดการจำหน่ายแล้ว กรุณาตรวจสอบตะกร้าอีกครั้ง";
      } else if (res.code === "EMPTY_CART") {
        localizedError = "ตะกร้าสินค้าว่างเปล่า";
      } else if (res.code === "INVALID_CART") {
        localizedError = "สามารถสั่งซื้อได้สูงสุด 20 ชิ้นต่อ 1 ตัวเลือกในหนึ่งคำสั่งซื้อ";
      }
    }
    return NextResponse.json(
      { error: localizedError, code: res.code, failedSku: res.failedSku },
      { status: 409 }
    );
  }

  return NextResponse.json(
    {
      orderRef: res.orderRef,
      guestToken: res.guestToken,
      idempotentHit: res.idempotentHit,
      grandTotalSatang: res.order.grand_total_satang,
      reservationExpiresAt: res.order.reservation_expires_at,
    },
    { status: res.idempotentHit ? 200 : 201 }
  );
}
