import { cookies } from "next/headers";
import { getDb, type DbAdapter } from "@/lib/db/adapter";
import {
  DUMMY_PBKDF2_HASH,
  generateRandomHex,
  hashPassword,
  recordAuditLog,
  sha256Hex,
  verifyPassword,
} from "@/lib/auth/admin-auth";

/** Separate HttpOnly session cookie — strictly isolated from `sowess_admin_session`. */
export const CUSTOMER_SESSION_COOKIE = "sowess_customer_session";
const CUSTOMER_SESSION_TTL_DAYS = 7;
export const PASSWORD_RESET_TTL_MINUTES = 15;

export interface CustomerPrincipal {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  createdAt: string;
}

interface CustomerDbRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  phone: string;
  is_active: number;
  deleted_at: string | null;
  created_at: string;
}

export async function registerCustomer(
  input: { email: string; fullName: string; phone?: string; password: string },
  dbArg?: DbAdapter
): Promise<
  | { ok: true; customer: CustomerPrincipal; sessionToken: string }
  | { ok: false; code: "EMAIL_EXISTS"; message: string }
> {
  const db = dbArg ?? (await getDb());
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await db.get<{ id: string }>(
    "SELECT id FROM customers WHERE email = ?",
    [normalizedEmail]
  );
  if (existing) {
    return {
      ok: false,
      code: "EMAIL_EXISTS",
      message: "An account with this email already exists.",
    };
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const id = `cus-${generateRandomHex(8)}`;
  const passwordHash = await hashPassword(input.password);
  const fullName = input.fullName.trim();
  const phone = (input.phone ?? "").trim();

  const sessionToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(sessionToken);
  const expiresAt = new Date(
    now.getTime() + CUSTOMER_SESSION_TTL_DAYS * 24 * 3600 * 1000
  ).toISOString();

  try {
    await db.withTransaction(async (tx) => {
      await tx.run(
        `INSERT INTO customers (id, email, password_hash, full_name, phone, is_active, last_login_at, deleted_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, NULL, ?, ?)`,
        [id, normalizedEmail, passwordHash, fullName, phone, nowIso, nowIso, nowIso]
      );

      await tx.run(
        `INSERT INTO customer_sessions (id, customer_id, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [`cses-${generateRandomHex(8)}`, id, tokenHash, expiresAt, nowIso]
      );

      await recordAuditLog(
        {
          actorType: "customer",
          actorId: id,
          action: "CUSTOMER_REGISTERED",
          entityType: "customer",
          entityId: id,
          afterJson: JSON.stringify({ registered: true }),
        },
        tx
      );
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE") || msg.includes("customers.email")) {
      return {
        ok: false,
        code: "EMAIL_EXISTS",
        message: "An account with this email already exists.",
      };
    }
    throw err;
  }

  return {
    ok: true,
    customer: {
      id,
      email: normalizedEmail,
      fullName,
      phone,
      createdAt: nowIso,
    },
    sessionToken,
  };
}

export async function authenticateCustomer(
  email: string,
  password: string,
  dbArg?: DbAdapter
): Promise<{ customer: CustomerPrincipal; sessionToken: string } | null> {
  const db = dbArg ?? (await getDb());
  const normalizedEmail = email.trim().toLowerCase();

  const row = await db.get<CustomerDbRow>(
    `SELECT id, email, password_hash, full_name, phone, is_active, deleted_at, created_at
     FROM customers
     WHERE email = ?`,
    [normalizedEmail]
  );

  if (!row || row.is_active !== 1 || row.deleted_at !== null) {
    // Run dummy PBKDF2 verification to mitigate timing-based account enumeration
    await verifyPassword(password, DUMMY_PBKDF2_HASH);
    return null;
  }

  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;

  const now = new Date();
  const nowIso = now.toISOString();
  const sessionToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(sessionToken);
  const expiresAt = new Date(
    now.getTime() + CUSTOMER_SESSION_TTL_DAYS * 24 * 3600 * 1000
  ).toISOString();

  await db.run("DELETE FROM customer_sessions WHERE expires_at <= ?", [nowIso]);
  await db.run("DELETE FROM customer_password_resets WHERE expires_at <= ?", [nowIso]);
  await db.run(
    `INSERT INTO customer_sessions (id, customer_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [`cses-${generateRandomHex(8)}`, row.id, tokenHash, expiresAt, nowIso]
  );
  await db.run(
    "UPDATE customers SET last_login_at = ?, updated_at = ? WHERE id = ?",
    [nowIso, nowIso, row.id]
  );

  return {
    customer: {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      phone: row.phone,
      createdAt: row.created_at,
    },
    sessionToken,
  };
}

export async function getCustomerFromSessionToken(
  sessionToken: string | undefined,
  dbArg?: DbAdapter
): Promise<CustomerPrincipal | null> {
  if (!sessionToken) return null;
  const db = dbArg ?? (await getDb());
  const tokenHash = await sha256Hex(sessionToken);
  const nowIso = new Date().toISOString();

  const row = await db.get<{
    id: string;
    email: string;
    full_name: string;
    phone: string;
    is_active: number;
    deleted_at: string | null;
    created_at: string;
    expires_at: string;
  }>(
    `SELECT c.id, c.email, c.full_name, c.phone, c.is_active, c.deleted_at, c.created_at, s.expires_at
     FROM customer_sessions s
     JOIN customers c ON c.id = s.customer_id
     WHERE s.token_hash = ?`,
    [tokenHash]
  );

  if (!row || row.is_active !== 1 || row.deleted_at !== null || row.expires_at <= nowIso) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    createdAt: row.created_at,
  };
}

export async function getCurrentCustomer(): Promise<CustomerPrincipal | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
    return getCustomerFromSessionToken(token);
  } catch {
    return null;
  }
}

export async function getCurrentCustomerSessionToken(): Promise<string | undefined> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  } catch {
    return undefined;
  }
}

export async function requireCustomerSession(
  sessionTokenOverride?: string | null,
  dbArg?: DbAdapter
): Promise<CustomerPrincipal> {
  const customer =
    sessionTokenOverride !== undefined
      ? await getCustomerFromSessionToken(sessionTokenOverride ?? undefined, dbArg)
      : await getCurrentCustomer();

  if (!customer) {
    throw new Error("UNAUTHORIZED_CUSTOMER");
  }
  return customer;
}

export async function setCustomerSessionCookie(sessionToken: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CUSTOMER_SESSION_TTL_DAYS * 24 * 3600,
  });
}

export async function revokeCurrentCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const tokenHash = await sha256Hex(token);
    await db.run("DELETE FROM customer_sessions WHERE token_hash = ?", [tokenHash]);
  }
  cookieStore.delete(CUSTOMER_SESSION_COOKIE);
}

/**
 * Verifies current password, updates PBKDF2-SHA256 hash, and revokes all OTHER sessions.
 */
export async function changeCustomerPassword(
  customerId: string,
  currentPassword: string,
  newPassword: string,
  keepSessionToken?: string,
  dbArg?: DbAdapter
): Promise<{ ok: true } | { ok: false; message: string }> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ password_hash: string; is_active: number; deleted_at: string | null }>(
    "SELECT password_hash, is_active, deleted_at FROM customers WHERE id = ?",
    [customerId]
  );
  if (!row || row.is_active !== 1 || row.deleted_at !== null) {
    return { ok: false, message: "Account not found." };
  }

  const valid = await verifyPassword(currentPassword, row.password_hash);
  if (!valid) {
    return { ok: false, message: "Current password is incorrect." };
  }

  const newHash = await hashPassword(newPassword);
  const nowIso = new Date().toISOString();
  const keepHash = keepSessionToken ? await sha256Hex(keepSessionToken) : null;

  await db.withTransaction(async (tx) => {
    await tx.run(
      "UPDATE customers SET password_hash = ?, updated_at = ? WHERE id = ?",
      [newHash, nowIso, customerId]
    );
    if (keepHash) {
      await tx.run(
        "DELETE FROM customer_sessions WHERE customer_id = ? AND token_hash != ?",
        [customerId, keepHash]
      );
    } else {
      await tx.run("DELETE FROM customer_sessions WHERE customer_id = ?", [customerId]);
    }
    await recordAuditLog(
      {
        actorType: "customer",
        actorId: customerId,
        action: "CUSTOMER_PASSWORD_CHANGED",
        entityType: "customer",
        entityId: customerId,
      },
      tx
    );
  });

  return { ok: true };
}

/**
 * Option A (0 THB, no Custom Domain): Owner Admin issues a 15-minute single-use
 * password reset token for a verified customer. Only SHA-256(token) is stored in DB.
 */
export async function createCustomerPasswordResetLinkAdmin(
  adminId: string,
  customerId: string,
  dbArg?: DbAdapter,
  nowDate: Date = new Date()
): Promise<{ rawToken: string; expiresAt: string; customerEmail: string }> {
  const db = dbArg ?? (await getDb());
  const customer = await db.get<{
    id: string;
    email: string;
    is_active: number;
    deleted_at: string | null;
  }>("SELECT id, email, is_active, deleted_at FROM customers WHERE id = ?", [customerId]);

  if (!customer || customer.is_active !== 1 || customer.deleted_at !== null) {
    throw new Error("Active customer account not found.");
  }

  const rawToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const nowIso = nowDate.toISOString();
  const expiresAt = new Date(
    nowDate.getTime() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000
  ).toISOString();
  const resetId = `crst-${generateRandomHex(8)}`;

  await db.withTransaction(async (tx) => {
    // Invalidate any previous unused reset tokens for this customer
    await tx.run(
      "UPDATE customer_password_resets SET used_at = ? WHERE customer_id = ? AND used_at IS NULL",
      [nowIso, customerId]
    );

    await tx.run(
      `INSERT INTO customer_password_resets (id, customer_id, token_hash, created_by_admin_id, expires_at, used_at, created_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?)`,
      [resetId, customerId, tokenHash, adminId, expiresAt, nowIso]
    );

    await recordAuditLog(
      {
        actorType: "admin",
        actorId: adminId,
        action: "CUSTOMER_PASSWORD_RESET_ISSUED",
        entityType: "customer",
        entityId: customerId,
        afterJson: JSON.stringify({ reset_id: resetId, expires_at: expiresAt }),
      },
      tx
    );
  });

  return { rawToken, expiresAt, customerEmail: customer.email };
}

/**
 * Validates and consumes a 15-minute single-use reset token atomically.
 * Sets new PBKDF2-SHA256 hash and revokes all active sessions for that customer.
 */
export async function consumeCustomerPasswordResetToken(
  rawToken: string,
  newPassword: string,
  dbArg?: DbAdapter,
  nowDate: Date = new Date()
): Promise<{ ok: true } | { ok: false; code: "INVALID_OR_EXPIRED"; message: string }> {
  const db = dbArg ?? (await getDb());
  const tokenHash = await sha256Hex(rawToken.trim());
  const nowIso = nowDate.toISOString();

  return db.withTransaction(async (tx) => {
    const resetRow = await tx.get<{
      id: string;
      customer_id: string;
      expires_at: string;
      used_at: string | null;
    }>(
      `SELECT id, customer_id, expires_at, used_at
       FROM customer_password_resets
       WHERE token_hash = ?`,
      [tokenHash]
    );

    if (!resetRow || resetRow.used_at !== null || resetRow.expires_at <= nowIso) {
      return {
        ok: false,
        code: "INVALID_OR_EXPIRED",
        message: "This password reset link is invalid, expired, or has already been used.",
      };
    }

    const customer = await tx.get<{ id: string; is_active: number; deleted_at: string | null }>(
      "SELECT id, is_active, deleted_at FROM customers WHERE id = ?",
      [resetRow.customer_id]
    );
    if (!customer || customer.is_active !== 1 || customer.deleted_at !== null) {
      return {
        ok: false,
        code: "INVALID_OR_EXPIRED",
        message: "This customer account is not active.",
      };
    }

    // Atomic single-use guard
    const claim = await tx.run(
      `UPDATE customer_password_resets
       SET used_at = ?
       WHERE id = ? AND used_at IS NULL AND expires_at > ?`,
      [nowIso, resetRow.id, nowIso]
    );
    if (claim.changes !== 1) {
      return {
        ok: false,
        code: "INVALID_OR_EXPIRED",
        message: "This password reset link has already been used.",
      };
    }

    const newHash = await hashPassword(newPassword);
    await tx.run(
      "UPDATE customers SET password_hash = ?, updated_at = ? WHERE id = ?",
      [newHash, nowIso, customer.id]
    );
    await tx.run("DELETE FROM customer_sessions WHERE customer_id = ?", [customer.id]);

    await recordAuditLog(
      {
        actorType: "customer",
        actorId: customer.id,
        action: "CUSTOMER_PASSWORD_RESET_COMPLETED",
        entityType: "customer",
        entityId: customer.id,
        afterJson: JSON.stringify({ reset_id: resetRow.id }),
      },
      tx
    );

    return { ok: true };
  });
}

/**
 * PDPA Self-Service Account Erasure / Anonymization.
 * Deletes saved addresses, sessions, and reset tokens; unlinks historical orders
 * (so accounting/order records remain intact without live login link); anonymizes customer profile.
 */
export async function deleteCustomerAccountPdpa(
  customerId: string,
  currentPassword: string,
  dbArg?: DbAdapter
): Promise<{ ok: true } | { ok: false; message: string }> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<{ password_hash: string; is_active: number; deleted_at: string | null }>(
    "SELECT password_hash, is_active, deleted_at FROM customers WHERE id = ?",
    [customerId]
  );
  if (!row || row.is_active !== 1 || row.deleted_at !== null) {
    return { ok: false, message: "Account not found." };
  }

  const valid = await verifyPassword(currentPassword, row.password_hash);
  if (!valid) {
    return { ok: false, message: "Current password is incorrect." };
  }

  const nowIso = new Date().toISOString();
  const unusablePasswordHash = await hashPassword(generateRandomHex(32));
  const anonymizedEmail = `deleted-${customerId}@anonymized.local`;

  await db.withTransaction(async (tx) => {
    await tx.run("DELETE FROM customer_sessions WHERE customer_id = ?", [customerId]);
    await tx.run("DELETE FROM customer_addresses WHERE customer_id = ?", [customerId]);
    await tx.run("DELETE FROM customer_password_resets WHERE customer_id = ?", [customerId]);
    await tx.run("UPDATE orders SET customer_id = NULL WHERE customer_id = ?", [customerId]);
    await tx.run(
      `UPDATE customers
       SET email = ?,
           password_hash = ?,
           full_name = 'Deleted Account',
           phone = '',
           is_active = 0,
           deleted_at = ?,
           updated_at = ?
       WHERE id = ?`,
      [anonymizedEmail, unusablePasswordHash, nowIso, nowIso, customerId]
    );
    await recordAuditLog(
      {
        actorType: "customer",
        actorId: customerId,
        action: "CUSTOMER_ACCOUNT_DELETED_PDPA",
        entityType: "customer",
        entityId: customerId,
      },
      tx
    );
  });

  return { ok: true };
}
