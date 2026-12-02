import type { DbAdapter, SqlValue } from "@/lib/db/adapter";
import { INITIAL_CATALOGUE_SQL } from "@/lib/db/schema-sql";

/**
 * Ordered table list for full logical database backup & restore verification.
 * Parent tables appear before child tables, and restore still wraps with
 * PRAGMA foreign_keys = OFF -> import -> PRAGMA foreign_keys = ON -> PRAGMA foreign_key_check.
 */
export const BACKUP_TABLE_ORDER = [
  "roles",
  "role_permissions",
  "admin_users",
  "admin_sessions",
  "customers",
  "customer_sessions",
  "customer_addresses",
  "customer_password_resets",
  "store_settings",
  "products",
  "product_variants",
  "product_images",
  "orders",
  "order_items",
  "payment_submissions",
  "shipments",
  "audit_logs",
] as const;

export interface DatabaseBackupSnapshot {
  version: 1;
  exportedAt: string;
  tables: Record<string, Array<Record<string, SqlValue>>>;
}

export async function exportDatabaseSnapshot(db: DbAdapter): Promise<DatabaseBackupSnapshot> {
  const tables: Record<string, Array<Record<string, SqlValue>>> = {};
  for (const table of BACKUP_TABLE_ORDER) {
    tables[table] = await db.all<Record<string, SqlValue>>(`SELECT * FROM ${table}`);
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export async function restoreDatabaseSnapshot(
  targetDb: DbAdapter,
  snapshot: DatabaseBackupSnapshot
): Promise<{ restoredRows: number; fkViolations: number }> {
  await targetDb.exec(INITIAL_CATALOGUE_SQL);
  await targetDb.exec("PRAGMA foreign_keys = OFF;");

  let restoredRows = 0;
  try {
    for (const table of BACKUP_TABLE_ORDER) {
      const rows = snapshot.tables[table] ?? [];
      for (const row of rows) {
        const cols = Object.keys(row);
        if (cols.length === 0) continue;
        const placeholders = cols.map(() => "?").join(",");
        const values = cols.map((c) => row[c] ?? null);
        await targetDb.run(
          `INSERT OR REPLACE INTO ${table} (${cols.join(",")}) VALUES (${placeholders})`,
          values
        );
        restoredRows += 1;
      }
    }
  } finally {
    await targetDb.exec("PRAGMA foreign_keys = ON;");
  }

  const fkRows = await targetDb.all<Record<string, unknown>>("PRAGMA foreign_key_check;");
  return { restoredRows, fkViolations: fkRows.length };
}
