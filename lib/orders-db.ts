import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const ORDER_STATUSES = ["PENDING", "PAID", "SHIPPED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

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

export type AdminOrder = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: "BANK_TRANSFER" | "COD";
  customer: {
    name: string;
    email: string;
    phone: string | null;
    address: string;
    note: string | null;
  };
  lines: { id: string; qty: number }[];
  subtotal: number;
};

function db() {
  return getCloudflareContext().env.DB;
}

function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

function parseLines(value: string): AdminOrder["lines"] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((line) => {
      if (!line || typeof line !== "object") return [];
      const candidate = line as { id?: unknown; qty?: unknown };
      return typeof candidate.id === "string" &&
        typeof candidate.qty === "number" &&
        Number.isInteger(candidate.qty) &&
        candidate.qty > 0
        ? [{ id: candidate.id, qty: candidate.qty }]
        : [];
    });
  } catch {
    return [];
  }
}

function rowToOrder(row: OrderRow): AdminOrder {
  return {
    id: row.id,
    createdAt: row.created_at,
    status: isOrderStatus(row.status) ? row.status : "PENDING",
    paymentMethod: row.payment_method === "COD" ? "COD" : "BANK_TRANSFER",
    customer: {
      name: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
      address: row.shipping_address,
      note: row.note,
    },
    lines: parseLines(row.lines_json),
    subtotal: row.subtotal_usd,
  };
}

export async function getOrdersForAdmin(status?: OrderStatus): Promise<AdminOrder[]> {
  const statement = status
    ? db().prepare("SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 100").bind(status)
    : db().prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100");
  const { results } = await statement.all<OrderRow>();
  return results.map(rowToOrder);
}

export async function getOrderCounts(): Promise<Record<OrderStatus, number>> {
  const { results } = await db()
    .prepare("SELECT status, COUNT(*) AS count FROM orders GROUP BY status")
    .all<{ status: string; count: number }>();
  const counts: Record<OrderStatus, number> = {
    PENDING: 0,
    PAID: 0,
    SHIPPED: 0,
    CANCELLED: 0,
  };
  for (const row of results) {
    if (isOrderStatus(row.status)) counts[row.status] = row.count;
  }
  return counts;
}

export async function transitionOrderStatus(
  id: string,
  expectedStatus: OrderStatus,
  nextStatus: OrderStatus
) {
  const result = await db()
    .prepare("UPDATE orders SET status = ? WHERE id = ? AND status = ?")
    .bind(nextStatus, id, expectedStatus)
    .run();
  return result.meta.changes === 1;
}
