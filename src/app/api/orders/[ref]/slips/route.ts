import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { isAllowedSameOrigin } from "@/lib/security/origin-guard";
import { MAX_IMAGE_UPLOAD_BYTES } from "@/lib/security/upload-validation";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { submitGuestPaymentSlip } from "@/lib/db/payments";

function getClientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  if (!isAllowedSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin upload blocked." }, { status: 403 });
  }
  const { ref } = await context.params;
  const ip = getClientIp(request);

  const rate = consumeRateLimit(`slip-upload:${ip}:${ref.toUpperCase()}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many upload attempts. Retry in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
  }

  const token = String(formData.get("token") ?? "").trim();
  const transferredAtNote = String(formData.get("transferred_at_note") ?? "").trim();
  const file = formData.get("slip");
  const customer = await getCurrentCustomer();

  if (!token && !customer) {
    return NextResponse.json({ error: "Missing order access token or active member session." }, { status: 401 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please attach a payment slip image." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 5 MB.", code: "FILE_TOO_LARGE" },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const result = await submitGuestPaymentSlip({
    orderRef: ref,
    guestToken: token || null,
    customerId: customer?.id ?? null,
    fileBytes: new Uint8Array(arrayBuffer),
    declaredMime: file.type,
    transferredAtNote,
  });

  if (!result.ok) {
    const status =
      result.code === "UNAUTHORIZED_ORDER"
        ? 403
        : result.code === "TOO_MANY_SLIPS"
          ? 429
          : result.code === "STORAGE_UNCONFIGURED"
            ? 503
            : 400;
    return NextResponse.json({ error: result.message, code: result.code }, { status });
  }

  return NextResponse.json(
    {
      submissionId: result.submission.id,
      reviewStatus: result.submission.review_status,
      paymentStatus: "payment_review",
    },
    { status: 201 }
  );
}
