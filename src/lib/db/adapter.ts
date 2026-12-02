import fs from "node:fs";
import path from "node:path";
import { INITIAL_CATALOGUE_SQL } from "@/lib/db/schema-sql";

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

  async exec(sql: string): Promise<void> {
    this.db.exec(sql);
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
          await applyMigrationsAndBaseRoles(d1Adapter);
          initializedD1 = true;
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
