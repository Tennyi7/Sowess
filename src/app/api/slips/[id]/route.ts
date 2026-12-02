import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth/admin-auth";
import { getCurrentCustomer } from "@/lib/auth/customer-auth";
import { getAuthorizedPaymentSlipObject } from "@/lib/db/payments";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const guestOrderRef = url.searchParams.get("ref");
  const guestToken = url.searchParams.get("token");

  const [admin, customer] = await Promise.all([
    getCurrentAdmin(),
    getCurrentCustomer(),
  ]);
  const result = await getAuthorizedPaymentSlipObject({
    submissionId: id,
    admin,
    customerId: customer?.id ?? null,
    guestOrderRef,
    guestToken,
  });

  if (!result) {
    return NextResponse.json({ error: "Forbidden or not found" }, { status: 403 });
  }

  return new Response(result.object.bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": result.object.contentType,
      "Content-Disposition": `inline; filename="slip-${result.submission.id}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
