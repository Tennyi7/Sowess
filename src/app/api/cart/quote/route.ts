import { NextResponse } from "next/server";
import { cartQuoteSchema } from "@/lib/validation/checkout";
import { quoteCartServer } from "@/lib/db/orders";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = cartQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid cart payload" },
      { status: 400 }
    );
  }

  const quote = await quoteCartServer(parsed.data.items);
  return NextResponse.json(quote, { status: 200 });
}
