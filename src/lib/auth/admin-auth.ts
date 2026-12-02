import { cookies } from "next/headers";
import { getDb, type DbAdapter } from "@/lib/db/adapter";

export const ADMIN_SESSION_COOKIE = "sowess_admin_session";
const SESSION_TTL_HOURS = 12;
const PBKDF2_ITERATIONS = 100_000;

// In-memory rate limiter for local/instance protection (5 failed attempts / 15 min per email)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

export function generateRandomHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

/**
 * Web Crypto PBKDF2-SHA256 password hashing (compatible with both Node.js and Cloudflare Workers).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 10_000) return false;
  const salt = hexToBytes(parts[2]);
  const expectedHex = parts[3];

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return timingSafeEqualHex(bytesToHex(new Uint8Array(bits)), expectedHex);
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now >= entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 5) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now >= entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearLoginRateLimit(key: string): void {
  loginAttempts.delete(key);
}

export interface AdminPrincipal {
  id: string;
  email: string;
  displayName: string;
  roleCode: string;
  permissions: string[];
}

export async function hasAnyAdminUser(dbArg?: DbAdapter): Promise<boolean> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ cnt: number }>("SELECT COUNT(*) as cnt FROM admin_users");
  return (row?.cnt ?? 0) > 0;
}

export async function createInitialOwnerAdmin(
  input: { email: string; displayName: string; password: string },
  dbArg?: DbAdapter
): Promise<{ id: string; email: string }> {
  const db = dbArg ?? (await getDb());
  const exists = await hasAnyAdminUser(db);
  if (exists) {
    throw new Error("Owner admin has already been initialized.");
  }
  const now = new Date().toISOString();
  const id = `adm-${generateRandomHex(8)}`;
  const passwordHash = await hashPassword(input.password);
  await db.run(
    `INSERT INTO admin_users (id, email, display_name, role_id, password_hash, is_active, created_at, updated_at)
     VALUES (?, ?, ?, 'role-owner', ?, 1, ?, ?)`,
    [id, input.email.toLowerCase(), input.displayName, passwordHash, now, now]
  );
  await recordAuditLog(
    {
      actorType: "admin",
      actorId: id,
      action: "ADMIN_OWNER_INITIALIZED",
      entityType: "admin_user",
      entityId: id,
      afterJson: JSON.stringify({ email: input.email.toLowerCase(), role: "owner" }),
    },
    db
  );
  return { id, email: input.email.toLowerCase() };
}

export async function authenticateAdmin(
  email: string,
  password: string,
  dbArg?: DbAdapter
): Promise<{ admin: AdminPrincipal; sessionToken: string } | null> {
  const db = dbArg ?? (await getDb());
  const normalizedEmail = email.trim().toLowerCase();
  const row = await db.get<{
    id: string;
    email: string;
    display_name: string;
    password_hash: string;
    is_active: number;
    role_id: string;
    role_code: string;
  }>(
    `SELECT u.id, u.email, u.display_name, u.password_hash, u.is_active, u.role_id, r.code as role_code
     FROM admin_users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?`,
    [normalizedEmail]
  );

  if (!row || row.is_active !== 1) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;

  const perms = await db.all<{ permission_code: string }>(
    "SELECT permission_code FROM role_permissions WHERE role_id = ?",
    [row.role_id]
  );

  const sessionToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(sessionToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();

  await db.run(
    `INSERT INTO admin_sessions (id, admin_user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [`ses-${generateRandomHex(8)}`, row.id, tokenHash, expiresAt, now.toISOString()]
  );
  await db.run("UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?", [
    now.toISOString(),
    now.toISOString(),
    row.id,
  ]);

  return {
    admin: {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      roleCode: row.role_code,
      permissions: perms.map((p) => p.permission_code),
    },
    sessionToken,
  };
}

export async function getAdminFromSessionToken(
  sessionToken: string | undefined,
  dbArg?: DbAdapter
): Promise<AdminPrincipal | null> {
  if (!sessionToken) return null;
  const db = dbArg ?? (await getDb());
  const tokenHash = await sha256Hex(sessionToken);
  const nowIso = new Date().toISOString();

  const row = await db.get<{
    id: string;
    email: string;
    display_name: string;
    role_id: string;
    role_code: string;
    is_active: number;
    expires_at: string;
  }>(
    `SELECT u.id, u.email, u.display_name, u.role_id, r.code as role_code, u.is_active, s.expires_at
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.admin_user_id
     JOIN roles r ON r.id = u.role_id
     WHERE s.token_hash = ?`,
    [tokenHash]
  );

  if (!row || row.is_active !== 1 || row.expires_at <= nowIso) {
    return null;
  }

  const perms = await db.all<{ permission_code: string }>(
    "SELECT permission_code FROM role_permissions WHERE role_id = ?",
    [row.role_id]
  );

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    roleCode: row.role_code,
    permissions: perms.map((p) => p.permission_code),
  };
}

export async function getCurrentAdmin(): Promise<AdminPrincipal | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return getAdminFromSessionToken(token);
}

export async function requireAdminPermission(
  permission: string,
  sessionTokenOverride?: string | null,
  dbArg?: DbAdapter
): Promise<AdminPrincipal> {
  const admin =
    sessionTokenOverride !== undefined
      ? await getAdminFromSessionToken(sessionTokenOverride ?? undefined, dbArg)
      : await getCurrentAdmin();

  if (!admin) {
    throw new Error("UNAUTHORIZED");
  }
  if (!admin.permissions.includes(permission)) {
    throw new Error("FORBIDDEN");
  }
  return admin;
}

export async function setAdminSessionCookie(sessionToken: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_HOURS * 3600,
  });
}

export async function revokeCurrentAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const tokenHash = await sha256Hex(token);
    await db.run("DELETE FROM admin_sessions WHERE token_hash = ?", [tokenHash]);
  }
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}

export async function recordAuditLog(
  input: {
    actorType: "admin" | "system" | "customer";
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    beforeJson?: string | null;
    afterJson?: string | null;
  },
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  await db.run(
    `INSERT INTO audit_logs (id, actor_type, actor_id, action, entity_type, entity_id, before_json, after_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `aud-${generateRandomHex(8)}`,
      input.actorType,
      input.actorId,
      input.action,
      input.entityType,
      input.entityId,
      input.beforeJson ?? null,
      input.afterJson ?? null,
      new Date().toISOString(),
    ]
  );
}
