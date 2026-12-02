import { NextResponse } from "next/server";
import { recordAuditLog, requireAdminPermission } from "@/lib/auth/admin-auth";
import { exportProductsCsv } from "@/lib/export/csv";

export async function GET() {
  let admin;
  try {
    admin = await requireAdminPermission("data:export");
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: code === 403 ? "Forbidden" : "Unauthorized" }, { status: code });
  }

  const csv = await exportProductsCsv();
  const dateStamp = new Date().toISOString().slice(0, 10);

  await recordAuditLog({
    actorType: "admin",
    actorId: admin.id,
    action: "DATA_EXPORTED_PRODUCTS_CSV",
    entityType: "export",
    entityId: `products-${dateStamp}`,
  });

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sowess-products-${dateStamp}.csv"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
