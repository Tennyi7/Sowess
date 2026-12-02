import { NextResponse } from "next/server";
import { getPaymentInstructionsConfig } from "@/lib/db/payments";
import { getPrivateStorage } from "@/lib/storage/private-storage";

export async function GET() {
  const config = await getPaymentInstructionsConfig();
  if (!config.enabled || !config.qrStorageKey) {
    return NextResponse.json({ error: "QR not configured" }, { status: 404 });
  }
  const storage = await getPrivateStorage();
  const obj = await storage.get(config.qrStorageKey);
  if (!obj) {
    return NextResponse.json({ error: "QR file missing" }, { status: 404 });
  }
  return new Response(obj.bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": obj.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=60",
    },
  });
}
