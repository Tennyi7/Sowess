import { getDb, type DbAdapter } from "@/lib/db/adapter";
import { generateRandomHex, recordAuditLog } from "@/lib/auth/admin-auth";
import {
  releaseExpiredReservations,
  type OrderItemRow,
  type OrderRow,
  type OrderWithItems,
} from "@/lib/db/orders";
import {
  getOrderPaymentsAndShipments,
  type PaymentSubmissionRow,
  type ShipmentRow,
} from "@/lib/db/payments";

export interface CustomerProfileRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerAddressRow {
  id: string;
  customer_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  subdistrict: string;
  district: string;
  province: string;
  postal_code: string;
  is_default: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerOrderDetail {
  order: OrderRow;
  items: OrderItemRow[];
  submissions: PaymentSubmissionRow[];
  shipments: ShipmentRow[];
}

export interface AdminCustomerListItem {
  id: string;
  email: string;
  full_name: string;
  is_active: number;
  deleted_at: string | null;
  last_login_at: string | null;
  created_at: string;
  order_count: number;
}

export async function getCustomerProfile(
  customerId: string,
  dbArg?: DbAdapter
): Promise<CustomerProfileRow | null> {
  const db = dbArg ?? (await getDb());
  const row = await db.get<CustomerProfileRow>(
    `SELECT id, email, full_name, phone, last_login_at, created_at, updated_at
     FROM customers
     WHERE id = ? AND is_active = 1 AND deleted_at IS NULL`,
    [customerId]
  );
  return row ?? null;
}

export async function updateCustomerProfile(
  customerId: string,
  input: { fullName: string; phone: string },
  dbArg?: DbAdapter
): Promise<CustomerProfileRow | null> {
  const db = dbArg ?? (await getDb());
  const nowIso = new Date().toISOString();
  const res = await db.run(
    `UPDATE customers
     SET full_name = ?, phone = ?, updated_at = ?
     WHERE id = ? AND is_active = 1 AND deleted_at IS NULL`,
    [input.fullName.trim(), input.phone.trim(), nowIso, customerId]
  );
  if (res.changes !== 1) return null;

  await recordAuditLog(
    {
      actorType: "customer",
      actorId: customerId,
      action: "CUSTOMER_PROFILE_UPDATED",
      entityType: "customer",
      entityId: customerId,
    },
    db
  );
  return getCustomerProfile(customerId, db);
}

export async function listCustomerAddresses(
  customerId: string,
  dbArg?: DbAdapter
): Promise<CustomerAddressRow[]> {
  const db = dbArg ?? (await getDb());
  return db.all<CustomerAddressRow>(
    `SELECT * FROM customer_addresses
     WHERE customer_id = ?
     ORDER BY is_default DESC, updated_at DESC`,
    [customerId]
  );
}

export async function getDefaultCustomerAddress(
  customerId: string,
  dbArg?: DbAdapter
): Promise<CustomerAddressRow | null> {
  const addresses = await listCustomerAddresses(customerId, dbArg);
  return addresses[0] ?? null;
}

export interface CustomerAddressInput {
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  subdistrict: string;
  district: string;
  province: string;
  postal_code: string;
  is_default: boolean;
}

export async function createCustomerAddress(
  customerId: string,
  input: CustomerAddressInput,
  dbArg?: DbAdapter
): Promise<CustomerAddressRow> {
  const db = dbArg ?? (await getDb());
  const nowIso = new Date().toISOString();
  const id = `addr-${generateRandomHex(8)}`;

  await db.withTransaction(async (tx) => {
    const existingCount = await tx.get<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM customer_addresses WHERE customer_id = ?",
      [customerId]
    );
    const shouldBeDefault = input.is_default || (existingCount?.cnt ?? 0) === 0;

    if (shouldBeDefault) {
      await tx.run(
        "UPDATE customer_addresses SET is_default = 0, updated_at = ? WHERE customer_id = ?",
        [nowIso, customerId]
      );
    }

    await tx.run(
      `INSERT INTO customer_addresses (
        id, customer_id, label, recipient_name, phone, address_line,
        subdistrict, district, province, postal_code, is_default, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        customerId,
        input.label.trim(),
        input.recipient_name.trim(),
        input.phone.trim(),
        input.address_line.trim(),
        input.subdistrict.trim(),
        input.district.trim(),
        input.province.trim(),
        input.postal_code.trim(),
        shouldBeDefault ? 1 : 0,
        nowIso,
        nowIso,
      ]
    );
  });

  return (await db.get<CustomerAddressRow>(
    "SELECT * FROM customer_addresses WHERE id = ? AND customer_id = ?",
    [id, customerId]
  ))!;
}

/**
 * Strictly scoped to `customer_id`: returns null if address does not belong to this customer.
 */
export async function updateCustomerAddress(
  customerId: string,
  addressId: string,
  input: CustomerAddressInput,
  dbArg?: DbAdapter
): Promise<CustomerAddressRow | null> {
  const db = dbArg ?? (await getDb());
  const nowIso = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    const existing = await tx.get<CustomerAddressRow>(
      "SELECT * FROM customer_addresses WHERE id = ? AND customer_id = ?",
      [addressId, customerId]
    );
    if (!existing) return null;

    if (input.is_default) {
      await tx.run(
        "UPDATE customer_addresses SET is_default = 0, updated_at = ? WHERE customer_id = ?",
        [nowIso, customerId]
      );
    }

    await tx.run(
      `UPDATE customer_addresses
       SET label = ?, recipient_name = ?, phone = ?, address_line = ?,
           subdistrict = ?, district = ?, province = ?, postal_code = ?,
           is_default = ?, updated_at = ?
       WHERE id = ? AND customer_id = ?`,
      [
        input.label.trim(),
        input.recipient_name.trim(),
        input.phone.trim(),
        input.address_line.trim(),
        input.subdistrict.trim(),
        input.district.trim(),
        input.province.trim(),
        input.postal_code.trim(),
        input.is_default ? 1 : existing.is_default,
        nowIso,
        addressId,
        customerId,
      ]
    );

    return (
      (await tx.get<CustomerAddressRow>(
        "SELECT * FROM customer_addresses WHERE id = ? AND customer_id = ?",
        [addressId, customerId]
      )) ?? null
    );
  });
}

/**
 * Strictly scoped to `customer_id`: returns false if address does not belong to this customer.
 */
export async function setDefaultCustomerAddress(
  customerId: string,
  addressId: string,
  dbArg?: DbAdapter
): Promise<boolean> {
  const db = dbArg ?? (await getDb());
  const nowIso = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    const existing = await tx.get<{ id: string }>(
      "SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?",
      [addressId, customerId]
    );
    if (!existing) return false;

    await tx.run(
      "UPDATE customer_addresses SET is_default = 0, updated_at = ? WHERE customer_id = ?",
      [nowIso, customerId]
    );
    const res = await tx.run(
      "UPDATE customer_addresses SET is_default = 1, updated_at = ? WHERE id = ? AND customer_id = ?",
      [nowIso, addressId, customerId]
    );
    return res.changes === 1;
  });
}

/**
 * Strictly scoped to `customer_id`: returns false if address does not belong to this customer.
 */
export async function deleteCustomerAddress(
  customerId: string,
  addressId: string,
  dbArg?: DbAdapter
): Promise<boolean> {
  const db = dbArg ?? (await getDb());
  const res = await db.run(
    "DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?",
    [addressId, customerId]
  );
  if (res.changes !== 1) return false;

  // Ensure another address becomes default if any remain
  const remaining = await db.all<{ id: string; is_default: number }>(
    "SELECT id, is_default FROM customer_addresses WHERE customer_id = ? ORDER BY updated_at DESC",
    [customerId]
  );
  if (remaining.length > 0 && !remaining.some((a) => a.is_default === 1)) {
    await db.run(
      "UPDATE customer_addresses SET is_default = 1 WHERE id = ? AND customer_id = ?",
      [remaining[0].id, customerId]
    );
  }
  return true;
}

/**
 * Lists ONLY orders belonging to `customerId`.
 */
export async function listCustomerOrders(
  customerId: string,
  dbArg?: DbAdapter
): Promise<OrderWithItems[]> {
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db);

  const orders = await db.all<OrderRow>(
    `SELECT * FROM orders
     WHERE customer_id = ?
     ORDER BY created_at DESC
     LIMIT 100`,
    [customerId]
  );
  if (orders.length === 0) return [];

  const ids = orders.map((o) => o.id);
  const placeholders = ids.map(() => "?").join(",");
  const allItems = await db.all<OrderItemRow>(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
    ids
  );
  const byOrder = new Map<string, OrderItemRow[]>();
  for (const item of allItems) {
    const arr = byOrder.get(item.order_id) ?? [];
    arr.push(item);
    byOrder.set(item.order_id, arr);
  }
  return orders.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
}

/**
 * Strictly scoped to `customerId`: returns null if the order does not exist
 * OR belongs to another customer OR is an unlinked guest order.
 */
export async function getCustomerOrderByRef(
  customerId: string,
  orderRef: string,
  dbArg?: DbAdapter,
  nowDate: Date = new Date()
): Promise<CustomerOrderDetail | null> {
  if (!customerId || !orderRef) return null;
  const db = dbArg ?? (await getDb());
  await releaseExpiredReservations(db, nowDate);

  const order = await db.get<OrderRow>(
    `SELECT * FROM orders
     WHERE order_ref = ? AND customer_id = ?`,
    [orderRef.trim().toUpperCase(), customerId]
  );
  if (!order) return null;

  const [items, extras] = await Promise.all([
    db.all<OrderItemRow>("SELECT * FROM order_items WHERE order_id = ?", [order.id]),
    getOrderPaymentsAndShipments(order.id, db),
  ]);
  return {
    order,
    items,
    submissions: extras.submissions,
    shipments: extras.shipments,
  };
}

/**
 * Minimal PDPA-conscious summary list for Owner Admin to issue Option A reset links.
 */
export async function listCustomersForAdmin(
  dbArg?: DbAdapter
): Promise<AdminCustomerListItem[]> {
  const db = dbArg ?? (await getDb());
  return db.all<AdminCustomerListItem>(
    `SELECT c.id, c.email, c.full_name, c.is_active, c.deleted_at, c.last_login_at, c.created_at,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) as order_count
     FROM customers c
     ORDER BY c.created_at DESC
     LIMIT 200`
  );
}
