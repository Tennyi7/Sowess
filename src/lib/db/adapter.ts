import fs from "node:fs";
import path from "node:path";
import { INITIAL_CATALOGUE_SQL } from "@/lib/db/schema-sql";
import { shouldSkipRuntimeD1Migration } from "@/lib/runtime-config";

interface SqliteStatementLike {
  all(...params: SqlValue[]): unknown[];
  get(...params: SqlValue[]): unknown;
  run(...params: SqlValue[]): { changes?: number | bigint };
}

interface SqliteDatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatementLike;
}

export type SqlValue = string | number | null;

export interface DbAdapter {
  all<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T | null>;
  run(sql: string, params?: SqlValue[]): Promise<{ changes: number }>;
  exec(sql: string): Promise<void>;
  /**
   * Serializes multi-statement atomic operations (BEGIN IMMEDIATE on local SQLite,
   * serialized conditional updates with compensation rollback on D1).
   */
  withTransaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T>;
}

interface D1PreparedStatementLike {
  bind(...values: SqlValue[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

interface D1DatabaseLike {
  prepare(sql: string): D1PreparedStatementLike;
  exec(sql: string): Promise<unknown>;
}

class LocalSqliteAdapter implements DbAdapter {
  private db: SqliteDatabaseLike;

  constructor(filename: string, DatabaseSyncCtor: new (f: string) => SqliteDatabaseLike) {
    if (filename !== ":memory:") {
      fs.mkdirSync(path.dirname(filename), { recursive: true });
    }
    this.db = new DatabaseSyncCtor(filename);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA busy_timeout = 5000;");
  }

  async all<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params) as Record<string, unknown>[];
    return rows.map((r) => ({ ...r }) as T);
  }

  async get<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<T | null> {
    const stmt = this.db.prepare(sql);
    const row = stmt.get(...params) as Record<string, unknown> | undefined;
    return row ? ({ ...row } as T) : null;
  }

  async run(sql: string, params: SqlValue[] = []): Promise<{ changes: number }> {
    const stmt = this.db.prepare(sql);
    const res = stmt.run(...params);
    return { changes: Number(res.changes ?? 0) };
  }

  private txQueue: Promise<unknown> = Promise.resolve();

  async exec(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async withTransaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T> {
    let release!: () => void;
    const prev = this.txQueue;
    this.txQueue = new Promise<void>((r) => {
      release = r;
    });
    await prev;
    this.db.exec("BEGIN IMMEDIATE;");
    try {
      const result = await fn(this);
      this.db.exec("COMMIT;");
      return result;
    } catch (err) {
      try {
        this.db.exec("ROLLBACK;");
      } catch {
        // already rolled back
      }
      throw err;
    } finally {
      release();
    }
  }
}

class CloudflareD1Adapter implements DbAdapter {
  constructor(private d1: D1DatabaseLike) {}

  async all<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    const stmt = params.length ? this.d1.prepare(sql).bind(...params) : this.d1.prepare(sql);
    const res = await stmt.all<T>();
    return res.results ?? [];
  }

  async get<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<T | null> {
    const stmt = params.length ? this.d1.prepare(sql).bind(...params) : this.d1.prepare(sql);
    return (await stmt.first<T>()) ?? null;
  }

  async run(sql: string, params: SqlValue[] = []): Promise<{ changes: number }> {
    const stmt = params.length ? this.d1.prepare(sql).bind(...params) : this.d1.prepare(sql);
    const res = await stmt.run();
    return { changes: Number(res.meta?.changes ?? 0) };
  }

  async exec(sql: string): Promise<void> {
    const statements = sql
      .split(";")
      .map((s) =>
        s
          .split("\n")
          .filter((line) => !line.trim().startsWith("--"))
          .join("\n")
          .trim()
      )
      .filter(Boolean);
    for (const stmt of statements) {
      await this.d1.prepare(stmt).run();
    }
  }

  async withTransaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T> {
    // D1 enforces atomic per-statement conditional UPDATEs; checkout engine also
    // applies explicit compensation rollback if a multi-item reservation partially fails.
    return fn(this);
  }
}

const DEFAULT_ROLES: Array<{ id: string; code: string; name: string; permissions: string[] }> = [
  {
    id: "role-owner",
    code: "owner",
    name: "Owner",
    permissions: [
      "products:write",
      "inventory:adjust",
      "orders:read",
      "payments:verify",
      "fulfilment:update",
      "settings:payment_write",
      "data:export",
      "admins:manage",
    ],
  },
  {
    id: "role-store-manager",
    code: "store_manager",
    name: "Store Manager",
    permissions: ["products:write", "inventory:adjust", "orders:read", "payments:verify", "fulfilment:update"],
  },
  {
    id: "role-order-fulfilment",
    code: "order_fulfilment",
    name: "Order Fulfilment",
    permissions: ["orders:read", "fulfilment:update"],
  },
  {
    id: "role-catalogue-editor",
    code: "catalogue_editor",
    name: "Catalogue Editor",
    permissions: ["products:write"],
  },
];

export async function applyMigrationsAndBaseRoles(db: DbAdapter): Promise<void> {
  await db.exec(INITIAL_CATALOGUE_SQL);

  // Safe non-breaking column migration for existing SQLite/D1 databases created before Migration 0004
  const orderCols = await db.all<{ name: string }>("PRAGMA table_info(orders)");
  if (!orderCols.some((c) => c.name === "customer_id")) {
    await db.exec("ALTER TABLE orders ADD COLUMN customer_id TEXT REFERENCES customers(id);");
  }
  await db.exec("CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);");

  for (const role of DEFAULT_ROLES) {
    await db.run("INSERT OR IGNORE INTO roles (id, code, name) VALUES (?, ?, ?)", [
      role.id,
      role.code,
      role.name,
    ]);
    for (const perm of role.permissions) {
      await db.run(
        "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES (?, ?)",
        [role.id, perm]
      );
    }
  }
}

let cachedLocalDb: DbAdapter | null = null;
let initializedLocal = false;
let initializedD1 = false;
let d1InitPromise: Promise<void> | null = null;

/**
 * Executes an `IN (...)` query in safe batches (default 50) so Cloudflare D1's
 * hard 100-bound-parameter limit is never exceeded regardless of row count.
 */
export async function queryInChunks<T>(
  db: DbAdapter,
  ids: readonly string[],
  buildSql: (placeholders: string) => string,
  chunkSize = 50
): Promise<T[]> {
  if (ids.length === 0) return [];
  const results: T[] = [];
  for (let i = 0; i < ids.length; i += chunkSize) {
    const slice = ids.slice(i, i + chunkSize);
    const placeholders = slice.map(() => "?").join(",");
    const rows = await db.all<T>(buildSql(placeholders), slice as SqlValue[]);
    results.push(...rows);
  }
  return results;
}

async function loadNodeSqliteCtor(): Promise<new (f: string) => SqliteDatabaseLike> {
  const modName = "node:" + "sqlite";
  const mod = (await import(/* webpackIgnore: true */ modName)) as {
    DatabaseSync: new (f: string) => SqliteDatabaseLike;
  };
  return mod.DatabaseSync;
}

export async function createMemoryDbForTest(): Promise<DbAdapter> {
  const Ctor = await loadNodeSqliteCtor();
  return new LocalSqliteAdapter(":memory:", Ctor);
}

export async function getDb(): Promise<DbAdapter> {
  // Prefer Cloudflare D1 binding if running inside OpenNext / Workers / Miniflare context
  if (process.env.USE_LOCAL_SQLITE !== "true") {
    try {
      const cf = await import("@opennextjs/cloudflare");
      const ctx = await cf.getCloudflareContext({ async: true });
      const env = ctx?.env as { DB?: D1DatabaseLike } | undefined;
      if (env?.DB) {
        const d1Adapter = new CloudflareD1Adapter(env.DB);
        if (!initializedD1) {
          if (!shouldSkipRuntimeD1Migration()) {
            if (!d1InitPromise) {
              d1InitPromise = applyMigrationsAndBaseRoles(d1Adapter)
                .then(() => {
                  initializedD1 = true;
                })
                .finally(() => {
                  d1InitPromise = null;
                });
            }
            await d1InitPromise;
          } else {
            initializedD1 = true;
          }
        }
        return d1Adapter;
      }
    } catch {
      // Running in local Node.js / Vitest outside Cloudflare Workers context
    }
  }

  if (!cachedLocalDb) {
    const dbPath =
      process.env.LOCAL_SQLITE_PATH ||
      path.resolve(process.cwd(), ".local-data/sowess-dev.sqlite");
    const Ctor = await loadNodeSqliteCtor();
    cachedLocalDb = new LocalSqliteAdapter(dbPath, Ctor);
  }

  if (!initializedLocal) {
    await applyMigrationsAndBaseRoles(cachedLocalDb);
    initializedLocal = true;
  }

  return cachedLocalDb;
}
