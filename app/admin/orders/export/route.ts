import { getOrders, ORDER_STATUSES, type OrderStatus } from "@/lib/orders-db";
import { hasAdminAccess } from "@/lib/admin-access";

/* CSV export mirrors whatever filter is active on /admin/orders — same
   status/q query params, so "export what I'm looking at" just works.
   Route handlers skip the admin layout, so the Access check is repeated
   here — this endpoint dumps customer PII. */

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  if (!(await hasAdminAccess())) {
    return new Response("FORBIDDEN — NØXELIS ACCESS REQUIRED", { status: 403 });
  }
  const url = new URL(req.url);
  const statusParam = url.searchParams.get("status") ?? undefined;
  const status = ORDER_STATUSES.includes(statusParam as OrderStatus) ? (statusParam as OrderStatus) : undefined;
  const query = url.searchParams.get("q")?.trim() || undefined;

  const orders = await getOrders({ status, query });

  const header = [
    "order_id",
    "created_at",
    "status",
    "payment_method",
    "customer_name",
    "customer_email",
    "customer_phone",
    "shipping_address",
    "note",
    "subtotal_usd",
    "is_gift",
    "gift_recipient_email",
  ];
  const rows = orders.map((o) =>
    [
      o.id,
      o.createdAt,
      o.status,
      o.paymentMethod,
      o.customerName,
      o.customerEmail,
      o.customerPhone ?? "",
      o.shippingAddress,
      o.note ?? "",
      o.subtotalUsd,
      o.isGift ? "yes" : "no",
      o.giftRecipientEmail ?? "",
    ]
      .map(csvCell)
      .join(",")
  );
  const csv = [header.join(","), ...rows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="noxelis-orders-${Date.now()}.csv"`,
    },
  });
}
