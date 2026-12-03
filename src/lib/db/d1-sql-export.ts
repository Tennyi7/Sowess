import { INITIAL_CATALOGUE_SQL } from "@/lib/db/schema-sql";
import { createMemoryDbForTest, applyMigrationsAndBaseRoles } from "@/lib/db/adapter";
import { seedSyntheticCatalogue } from "@/lib/db/seed-data";

function sqlLiteral(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  return `'${String(value).replace(/'/g, "''")}'`;
}

/**
 * Generates idempotent Cloudflare D1 SQL for all 17 tables + base 4 RBAC roles.
 */
export async function buildD1SchemaAndRolesSql(): Promise<string> {
  const memDb = await createMemoryDbForTest();
  await applyMigrationsAndBaseRoles(memDb);

  const roles = await memDb.all<{ id: string; code: string; name: string }>(
    "SELECT id, code, name FROM roles ORDER BY id ASC"
  );
  const perms = await memDb.all<{ role_id: string; permission_code: string }>(
    "SELECT role_id, permission_code FROM role_permissions ORDER BY role_id ASC, permission_code ASC"
  );

  const lines: string[] = [
    "-- SOWESS BKK — Idempotent Cloudflare D1 Schema + Base RBAC Roles",
    INITIAL_CATALOGUE_SQL.trim(),
    "",
    "-- Customer orders index (safe on fresh D1 where orders.customer_id exists)",
    "CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);",
    "",
    "-- Base RBAC Roles",
  ];

  for (const r of roles) {
    lines.push(
      `INSERT OR IGNORE INTO roles (id, code, name) VALUES (${sqlLiteral(r.id)}, ${sqlLiteral(r.code)}, ${sqlLiteral(r.name)});`
    );
  }
  for (const p of perms) {
    lines.push(
      `INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES (${sqlLiteral(p.role_id)}, ${sqlLiteral(p.permission_code)});`
    );
  }

  return `${lines.join("\n")}\n`;
}

/**
 * Generates idempotent `INSERT OR IGNORE` SQL for the 6 synthetic sample products,
 * variants, and placeholder images (for Staging Preview only).
 */
export async function buildD1SyntheticSeedSql(): Promise<string> {
  const memDb = await createMemoryDbForTest();
  await applyMigrationsAndBaseRoles(memDb);
  await seedSyntheticCatalogue(memDb);

  const tables = ["products", "product_variants", "product_images"] as const;
  const lines: string[] = [
    "-- SOWESS BKK — Idempotent Synthetic Sample Catalogue Seed (Staging Preview Only)",
  ];

  for (const table of tables) {
    const rows = await memDb.all<Record<string, string | number | null>>(
      `SELECT * FROM ${table}`
    );
    for (const row of rows) {
      const cols = Object.keys(row);
      const values = cols.map((c) => sqlLiteral(row[c]));
      lines.push(
        `INSERT OR IGNORE INTO ${table} (${cols.join(", ")}) VALUES (${values.join(", ")});`
      );
    }
  }

  return `${lines.join("\n")}\n`;
}
