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

export async function timingSafeEqualString(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([sha256Hex(a), sha256Hex(b)]);
  return timingSafeEqualHex(hashA, hashB);
}

export const DUMMY_PBKDF2_HASH =
  "pbkdf2_sha256$100000$00112233445566778899aabbccddeeff$0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const MAX_LOGIN_ATTEMPT_KEYS = 2000;

function pruneLoginAttempts(now: number): void {
  if (loginAttempts.size < MAX_LOGIN_ATTEMPT_KEYS) return;
  for (const [k, v] of loginAttempts.entries()) {
    if (now >= v.resetAt) loginAttempts.delete(k);
  }
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneLoginAttempts(now);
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
  pruneLoginAttempts(now);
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
  // Atomic single-winner bootstrap sentinel (safe on Cloudflare D1 under concurrent POSTs)
  const lock = await db.run(
    `INSERT OR IGNORE INTO store_settings (key, value_json, updated_at)
     VALUES ('owner_bootstrap_lock', ?, ?)`,
    [JSON.stringify({ initialized_at: now }), now]
  );
  if (lock.changes !== 1) {
    throw new Error("Owner admin has already been initialized.");
  }

  const id = `adm-${generateRandomHex(8)}`;
  const passwordHash = await hashPassword(input.password);
  try {
    await db.run(
      `INSERT INTO admin_users (id, email, display_name, role_id, password_hash, is_active, created_at, updated_at)
       VALUES (?, ?, ?, 'role-owner', ?, 1, ?, ?)`,
      [id, input.email.toLowerCase(), input.displayName, passwordHash, now, now]
    );
  } catch (err) {
    await db.run("DELETE FROM store_settings WHERE key = 'owner_bootstrap_lock'");
    throw err;
  }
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

  if (!row || row.is_active !== 1) {
    // Run dummy PBKDF2 verification to mitigate timing-based account enumeration
    await verifyPassword(password, DUMMY_PBKDF2_HASH);
    return null;
  }
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;

  const perms = await db.all<{ permission_code: string }>(
    "SELECT permission_code FROM role_permissions WHERE role_id = ?",
    [row.role_id]
  );

  const sessionToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(sessionToken);
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();

  await db.run("DELETE FROM admin_sessions WHERE expires_at <= ?", [nowIso]);
  await db.run(
    `INSERT INTO admin_sessions (id, admin_user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [`ses-${generateRandomHex(8)}`, row.id, tokenHash, expiresAt, nowIso]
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

export async function getCurrentAdminSessionToken(): Promise<string | undefined> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  } catch {
    return undefined;
  }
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

export const STAFF_ROLE_CODES = [
  "owner",
  "store_manager",
  "order_fulfilment",
  "catalogue_editor",
] as const;
export type AdminRoleCode = (typeof STAFF_ROLE_CODES)[number];

export interface AdminUserSummary {
  id: string;
  email: string;
  display_name: string;
  role_code: AdminRoleCode;
  role_name: string;
  is_active: number;
  last_login_at: string | null;
  created_at: string;
}

export async function listAdminUsers(dbArg?: DbAdapter): Promise<AdminUserSummary[]> {
  const db = dbArg ?? (await getDb());
  return db.all<AdminUserSummary>(
    `SELECT u.id, u.email, u.display_name, r.code as role_code, r.name as role_name,
            u.is_active, u.last_login_at, u.created_at
     FROM admin_users u
     JOIN roles r ON r.id = u.role_id
     ORDER BY u.created_at ASC`
  );
}

export async function createStaffAdminUser(
  actorAdminId: string,
  input: { email: string; displayName: string; roleCode: AdminRoleCode; password: string },
  dbArg?: DbAdapter
): Promise<{ id: string; email: string; roleCode: AdminRoleCode }> {
  const db = dbArg ?? (await getDb());
  const role = await db.get<{ id: string; code: AdminRoleCode }>(
    "SELECT id, code FROM roles WHERE code = ?",
    [input.roleCode]
  );
  if (!role) throw new Error("Invalid role code");

  const normalizedEmail = input.email.trim().toLowerCase();
  const id = `adm-${generateRandomHex(8)}`;
  const now = new Date().toISOString();
  const passwordHash = await hashPassword(input.password);

  await db.run(
    `INSERT INTO admin_users (id, email, display_name, role_id, password_hash, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
    [id, normalizedEmail, input.displayName.trim(), role.id, passwordHash, now, now]
  );

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: actorAdminId,
      action: "ADMIN_USER_CREATED",
      entityType: "admin_user",
      entityId: id,
      afterJson: JSON.stringify({ email: normalizedEmail, role: role.code }),
    },
    db
  );

  return { id, email: normalizedEmail, roleCode: role.code };
}

export async function setAdminUserActiveStatus(
  actorAdminId: string,
  targetAdminId: string,
  isActive: boolean,
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  if (!isActive && actorAdminId === targetAdminId) {
    throw new Error("You cannot deactivate your own active admin account.");
  }

  const target = await db.get<{ id: string; is_active: number; role_code: string }>(
    `SELECT u.id, u.is_active, r.code as role_code
     FROM admin_users u JOIN roles r ON r.id = u.role_id
     WHERE u.id = ?`,
    [targetAdminId]
  );
  if (!target) throw new Error("Admin user not found.");

  if (!isActive && target.role_code === "owner") {
    const activeOwners = await db.get<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM admin_users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.code = 'owner' AND u.is_active = 1`
    );
    if ((activeOwners?.cnt ?? 0) <= 1) {
      throw new Error("Cannot deactivate the last active Owner account.");
    }
  }

  const now = new Date().toISOString();
  await db.run("UPDATE admin_users SET is_active = ?, updated_at = ? WHERE id = ?", [
    isActive ? 1 : 0,
    now,
    targetAdminId,
  ]);

  // Immediately revoke all sessions on deactivation
  if (!isActive) {
    await db.run("DELETE FROM admin_sessions WHERE admin_user_id = ?", [targetAdminId]);
  }

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: actorAdminId,
      action: isActive ? "ADMIN_USER_ACTIVATED" : "ADMIN_USER_DEACTIVATED",
      entityType: "admin_user",
      entityId: targetAdminId,
      beforeJson: JSON.stringify({ is_active: target.is_active }),
      afterJson: JSON.stringify({ is_active: isActive ? 1 : 0 }),
    },
    db
  );
}

export async function updateAdminUserRole(
  actorAdminId: string,
  targetAdminId: string,
  newRoleCode: AdminRoleCode,
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  const target = await db.get<{ id: string; role_code: string; is_active: number }>(
    `SELECT u.id, r.code as role_code, u.is_active
     FROM admin_users u JOIN roles r ON r.id = u.role_id
     WHERE u.id = ?`,
    [targetAdminId]
  );
  if (!target) throw new Error("Admin user not found.");
  if (target.role_code === newRoleCode) return;

  if (target.role_code === "owner" && target.is_active === 1 && newRoleCode !== "owner") {
    const activeOwners = await db.get<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM admin_users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.code = 'owner' AND u.is_active = 1`
    );
    if ((activeOwners?.cnt ?? 0) <= 1) {
      throw new Error("Cannot demote the last active Owner account.");
    }
  }

  const role = await db.get<{ id: string }>("SELECT id FROM roles WHERE code = ?", [newRoleCode]);
  if (!role) throw new Error("Invalid role.");

  const now = new Date().toISOString();
  await db.run("UPDATE admin_users SET role_id = ?, updated_at = ? WHERE id = ?", [
    role.id,
    now,
    targetAdminId,
  ]);

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: actorAdminId,
      action: "ADMIN_ROLE_CHANGED",
      entityType: "admin_user",
      entityId: targetAdminId,
      beforeJson: JSON.stringify({ role: target.role_code }),
      afterJson: JSON.stringify({ role: newRoleCode }),
    },
    db
  );
}

/**
 * Lets an authenticated admin change their own password after verifying their current password.
 * Revokes all OTHER active sessions for that admin and records an audit event.
 */
export async function changeOwnAdminPassword(
  adminId: string,
  currentPassword: string,
  newPassword: string,
  keepSessionToken?: string,
  dbArg?: DbAdapter
): Promise<{ ok: true } | { ok: false; message: string }> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ password_hash: string; is_active: number }>(
    "SELECT password_hash, is_active FROM admin_users WHERE id = ?",
    [adminId]
  );
  if (!row || row.is_active !== 1) {
    return { ok: false, message: "Admin account not found or inactive." };
  }

  const valid = await verifyPassword(currentPassword, row.password_hash);
  if (!valid) {
    return { ok: false, message: "Current password is incorrect." };
  }

  const newHash = await hashPassword(newPassword);
  const now = new Date().toISOString();
  const keepHash = keepSessionToken ? await sha256Hex(keepSessionToken) : null;

  await db.withTransaction(async (tx) => {
    await tx.run(
      "UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?",
      [newHash, now, adminId]
    );
    if (keepHash) {
      await tx.run(
        "DELETE FROM admin_sessions WHERE admin_user_id = ? AND token_hash != ?",
        [adminId, keepHash]
      );
    } else {
      await tx.run("DELETE FROM admin_sessions WHERE admin_user_id = ?", [adminId]);
    }
    await recordAuditLog(
      {
        actorType: "admin",
        actorId: adminId,
        action: "ADMIN_PASSWORD_CHANGED",
        entityType: "admin_user",
        entityId: adminId,
      },
      tx
    );
  });

  return { ok: true };
}

/**
 * Lets an Owner Admin (`admins:manage`) set a new strong password for a staff admin account,
 * immediately revoking all of that target admin's active sessions.
 */
export async function resetStaffAdminPassword(
  actorOwnerId: string,
  targetAdminId: string,
  newPassword: string,
  dbArg?: DbAdapter
): Promise<void> {
  const db = dbArg ?? (await getDb());
  const target = await db.get<{ id: string }>(
    "SELECT id FROM admin_users WHERE id = ?",
    [targetAdminId]
  );
  if (!target) throw new Error("Admin user not found.");

  const newHash = await hashPassword(newPassword);
  const now = new Date().toISOString();

  await db.withTransaction(async (tx) => {
    await tx.run(
      "UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?",
      [newHash, now, targetAdminId]
    );
    await tx.run("DELETE FROM admin_sessions WHERE admin_user_id = ?", [targetAdminId]);
    await recordAuditLog(
      {
        actorType: "admin",
        actorId: actorOwnerId,
        action: "ADMIN_PASSWORD_RESET_BY_OWNER",
        entityType: "admin_user",
        entityId: targetAdminId,
      },
      tx
    );
  });
}

/**
 * Lets an Owner Admin (`admins:manage`) update their own display name or any staff admin's display name.
 */
export async function updateAdminUserDisplayName(
  actorOwnerId: string,
  targetAdminId: string,
  newDisplayName: string,
  dbArg?: DbAdapter
): Promise<void> {
  const cleaned = newDisplayName.trim();
  if (cleaned.length < 2 || cleaned.length > 100) {
    throw new Error("Display name must be between 2 and 100 characters.");
  }

  const db = dbArg ?? (await getDb());
  const target = await db.get<{ id: string; display_name: string }>(
    "SELECT id, display_name FROM admin_users WHERE id = ?",
    [targetAdminId]
  );
  if (!target) throw new Error("Admin user not found.");
  if (target.display_name === cleaned) return;

  const now = new Date().toISOString();
  await db.run(
    "UPDATE admin_users SET display_name = ?, updated_at = ? WHERE id = ?",
    [cleaned, now, targetAdminId]
  );

  await recordAuditLog(
    {
      actorType: "admin",
      actorId: actorOwnerId,
      action: "ADMIN_NAME_UPDATED",
      entityType: "admin_user",
      entityId: targetAdminId,
      beforeJson: JSON.stringify({ display_name: target.display_name }),
      afterJson: JSON.stringify({ display_name: cleaned }),
    },
    db
  );
}
