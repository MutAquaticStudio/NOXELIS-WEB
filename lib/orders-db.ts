import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Server-only D1 read/write for orders. Same DB as products
   (see workers/orders-api/schema.sql) — orders are written by the
   orders-api Worker at checkout; /admin only reads and updates status. */

export type OrderStatus = "PENDING" | "PAID" | "FULFILLED" | "CANCELLED";
export const ORDER_STATUSES: OrderStatus[] = ["PENDING", "PAID", "FULFILLED", "CANCELLED"];

export type OrderLine = { id: string; qty: number };

export type Order = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: "BANK_TRANSFER" | "COD";
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: string;
  note: string | null;
  lines: OrderLine[];
  subtotalUsd: number;
  isGift: boolean;
  giftRecipientEmail: string | null;
  giftMessage: string | null;
  giftUnlockToken: string | null;
};

type OrderRow = {
  id: string;
  created_at: string;
  status: string;
  payment_method: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string;
  note: string | null;
  lines_json: string;
  subtotal_usd: number;
  is_gift: number;
  gift_recipient_email: string | null;
  gift_message: string | null;
  gift_unlock_token: string | null;
};

function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    createdAt: row.created_at,
    status: row.status as OrderStatus,
    paymentMethod: row.payment_method as Order["paymentMethod"],
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    shippingAddress: row.shipping_address,
    note: row.note,
    lines: JSON.parse(row.lines_json),
    subtotalUsd: row.subtotal_usd,
    isGift: !!row.is_gift,
    giftRecipientEmail: row.gift_recipient_email,
    giftMessage: row.gift_message,
    giftUnlockToken: row.gift_unlock_token,
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

export async function getAllOrders(): Promise<Order[]> {
  const { results } = await db()
    .prepare("SELECT * FROM orders ORDER BY created_at DESC")
    .all<OrderRow>();
  return results.map(rowToOrder);
}

export type OrderFilter = { status?: OrderStatus; query?: string };

export async function getOrders(filter: OrderFilter): Promise<Order[]> {
  const clauses: string[] = [];
  const params: string[] = [];
  if (filter.status) {
    clauses.push("status = ?");
    params.push(filter.status);
  }
  if (filter.query) {
    clauses.push("(id LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)");
    const like = `%${filter.query}%`;
    params.push(like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const { results } = await db()
    .prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC`)
    .bind(...params)
    .all<OrderRow>();
  return results.map(rowToOrder);
}

export type OrderStats = {
  totalOrders: number;
  totalRevenue: number;
  pendingCount: number;
  ordersToday: number;
};

export async function getOrderStats(): Promise<OrderStats> {
  const row = await db()
    .prepare(
      `SELECT
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN status != 'CANCELLED' THEN subtotal_usd ELSE 0 END), 0) AS total_revenue,
         COALESCE(SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END), 0) AS pending_count,
         COALESCE(SUM(CASE WHEN date(created_at) = date('now') THEN 1 ELSE 0 END), 0) AS orders_today
       FROM orders`
    )
    .first<{ total_orders: number; total_revenue: number; pending_count: number; orders_today: number }>();
  return {
    totalOrders: row?.total_orders ?? 0,
    totalRevenue: row?.total_revenue ?? 0,
    pendingCount: row?.pending_count ?? 0,
    ordersToday: row?.orders_today ?? 0,
  };
}

/* Exact, case-insensitive match on customer_email — used by /account
   to show a signed-in customer's own orders (no customer_id column;
   see the migration note in schema.sql for why). */
export async function getOrdersByEmail(email: string): Promise<Order[]> {
  const { results } = await db()
    .prepare("SELECT * FROM orders WHERE lower(customer_email) = lower(?) ORDER BY created_at DESC")
    .bind(email)
    .all<OrderRow>();
  return results.map(rowToOrder);
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const row = await db().prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<OrderRow>();
  return row ? rowToOrder(row) : undefined;
}

/* Product ids appearing in any order on this email — the set a
   customer is allowed to log wear observations for. Guards the public
   variance readout against fabricated data from accounts that never
   bought the specimen (see app/(site)/account/_actions.ts). */
export async function getOwnedProductIds(email: string): Promise<Set<string>> {
  const orders = await getOrdersByEmail(email);
  const ids = new Set<string>();
  for (const o of orders) for (const l of o.lines) ids.add(l.id);
  return ids;
}

export type GiftTransmission = {
  senderName: string;
  message: string;
  createdAt: string;
  lines: OrderLine[];
};

/* Public lookup for /unlock/[token] — deliberately narrow (no email,
   phone, or shipping address) since anyone holding the token can
   read this, same bearer-token model as magic_links. */
export async function getGiftByToken(token: string): Promise<GiftTransmission | undefined> {
  const row = await db()
    .prepare(
      "SELECT customer_name, gift_message, created_at, lines_json FROM orders WHERE gift_unlock_token = ? AND is_gift = 1"
    )
    .bind(token)
    .first<{ customer_name: string; gift_message: string; created_at: string; lines_json: string }>();
  if (!row) return undefined;
  return {
    senderName: row.customer_name,
    message: row.gift_message,
    createdAt: row.created_at,
    lines: JSON.parse(row.lines_json),
  };
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  await db().prepare("UPDATE orders SET status = ? WHERE id = ?").bind(status, id).run();
}

/* Resolves order lines against the current products table (code, name,
   price). A line may point at a since-hidden product (active=0, kept
   for history) — that still resolves; a since-deleted id would not,
   but products are only ever soft-deleted, never removed. */
export async function resolveOrderLines(
  lines: OrderLine[]
): Promise<{ id: string; qty: number; code: string; name: string; price: number }[]> {
  if (!lines.length) return [];
  const placeholders = lines.map(() => "?").join(",");
  const { results } = await db()
    .prepare(`SELECT id, code, name, price FROM products WHERE id IN (${placeholders})`)
    .bind(...lines.map((l) => l.id))
    .all<{ id: string; code: string; name: string; price: number }>();
  const byId = new Map(results.map((r) => [r.id, r]));
  return lines.map((l) => {
    const p = byId.get(l.id);
    return { id: l.id, qty: l.qty, code: p?.code ?? l.id, name: p?.name ?? "— UNKNOWN —", price: p?.price ?? 0 };
  });
}
