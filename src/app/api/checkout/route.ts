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

export async function POST(request: Request) {
  if (!isAllowedSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const ip = getClientIp(request);
  const limit = consumeRateLimit(`checkout:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many checkout attempts. Please retry in ${limit.retryAfterSec} seconds.`,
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

  const parsed = guestCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout form data" },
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
    return NextResponse.json(
      { error: res.message, code: res.code, failedSku: res.failedSku },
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
