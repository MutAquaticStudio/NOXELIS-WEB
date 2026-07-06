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

export async function getOrderById(id: string): Promise<Order | undefined> {
  const row = await db().prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<OrderRow>();
  return row ? rowToOrder(row) : undefined;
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
