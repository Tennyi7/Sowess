import { listAdminProducts } from "@/lib/db/catalogue";
import { listAdminOrders } from "@/lib/db/orders";
import { satangToThbString } from "@/lib/money";
import type { DbAdapter } from "@/lib/db/adapter";

/**
 * Escapes a CSV cell per RFC-4180 and neutralizes spreadsheet formula injection
 * (cells starting with =, +, -, @, Tab, or CR are prefixed with a single quote).
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[\t\r\n]|^\s*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDocument(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(","));
  }
  // UTF-8 BOM ensures Thai text opens cleanly in Microsoft Excel
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export async function exportProductsCsv(dbArg?: DbAdapter): Promise<string> {
  const products = await listAdminProducts(dbArg);
  const headers = [
    "product_id",
    "slug",
    "title_th",
    "title_en",
    "category",
    "collection",
    "status",
    "is_synthetic",
    "sku",
    "color_th",
    "color_en",
    "size",
    "price_thb",
    "price_satang",
    "ready_stock_qty",
    "reserved_qty",
    "preorder_enabled",
    "preorder_cap_qty",
    "preorder_ordered_qty",
    "preorder_eta_th",
    "preorder_eta_en",
    "variant_active",
  ];

  const rows: Array<Array<string | number | null>> = [];
  for (const p of products) {
    if (p.variants.length === 0) {
      rows.push([
        p.id,
        p.slug,
        p.title_th,
        p.title_en,
        p.category_slug,
        p.collection_slug,
        p.status,
        p.is_synthetic,
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
      ]);
      continue;
    }
    for (const v of p.variants) {
      rows.push([
        p.id,
        p.slug,
        p.title_th,
        p.title_en,
        p.category_slug,
        p.collection_slug,
        p.status,
        p.is_synthetic,
        v.sku,
        v.color_th,
        v.color_en,
        v.size,
        satangToThbString(v.price_satang),
        v.price_satang,
        v.ready_stock_qty,
        v.reserved_qty,
        v.preorder_enabled,
        v.preorder_cap_qty,
        v.preorder_ordered_qty,
        v.preorder_eta_th,
        v.preorder_eta_en,
        v.is_active,
      ]);
    }
  }

  return buildCsvDocument(headers, rows);
}

export async function exportOrdersCsv(dbArg?: DbAdapter): Promise<string> {
  // Pass limit=null so CSV export includes ALL orders without silent truncation
  const orders = await listAdminOrders(dbArg, null);
  const headers = [
    "order_ref",
    "created_at_utc",
    "payment_status",
    "fulfilment_status",
    "is_mixed_cart",
    "subtotal_thb",
    "shipping_thb",
    "grand_total_thb",
    "grand_total_satang",
    "customer_name",
    "customer_phone",
    "customer_email",
    "province",
    "postal_code",
    "item_count",
    "skus",
    "order_note",
  ];

  const rows = orders.map((o) => [
    o.order_ref,
    o.created_at,
    o.payment_status,
    o.fulfilment_status,
    o.is_mixed_cart,
    satangToThbString(o.subtotal_satang),
    satangToThbString(o.shipping_satang),
    satangToThbString(o.grand_total_satang),
    o.grand_total_satang,
    o.customer_name,
    o.customer_phone,
    o.customer_email,
    o.province,
    o.postal_code,
    o.items.length,
    o.items.map((i) => `${i.sku}x${i.quantity}`).join("; "),
    o.order_note,
  ]);

  return buildCsvDocument(headers, rows);
}
