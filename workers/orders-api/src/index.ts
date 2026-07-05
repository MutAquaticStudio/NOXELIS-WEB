/* NØXELIS orders API — Cloudflare Worker + D1.
   POST /api/orders     validate lines against the product index,
                        compute the total server-side, store in D1,
                        fire-and-forget webhook notification.
   GET  /api/orders/:id order summary for the confirmation screen.
   The catalog is imported from the same lib/products.ts the UI
   uses — one source of truth for ids and prices. */

import { PRODUCTS } from "../../../lib/products";

export interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  ORDER_WEBHOOK_URL?: string;
}

type OrderLine = { id: string; qty: number };
type OrderBody = {
  lines: OrderLine[];
  customer: {
    name: string;
    email: string;
    phone?: string;
    address: string;
    note?: string;
  };
  paymentMethod: "BANK_TRANSFER" | "COD";
};

const PAYMENT_METHODS = new Set(["BANK_TRANSFER", "COD"]);
const byId = (id: string) => PRODUCTS.find((p) => p.id === id);

/* Entries like "https://*.noxelis.pages.dev" match any subdomain —
   Pages preview deployments get a random hash subdomain per deploy. */
function originAllowed(origin: string, allowed: string[]): boolean {
  return allowed.some((a) => {
    if (!a.includes("*.")) return a === origin;
    const [scheme, rest] = a.split("://*.");
    return origin === `${scheme}://${rest}` || origin.endsWith(`.${rest}`) && origin.startsWith(`${scheme}://`);
  });
}

function corsHeaders(req: Request, env: Env): HeadersInit {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  return {
    "Access-Control-Allow-Origin": originAllowed(origin, allowed) ? origin : allowed[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

const json = (data: unknown, status: number, headers: HeadersInit) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

function validate(body: unknown): { ok: true; order: OrderBody } | { ok: false; error: string } {
  const b = body as Partial<OrderBody> | null;
  if (!b || typeof b !== "object") return { ok: false, error: "EMPTY BODY" };
  if (!Array.isArray(b.lines) || b.lines.length === 0) return { ok: false, error: "NO LINES" };
  if (b.lines.length > 10) return { ok: false, error: "TOO MANY LINES" };
  for (const l of b.lines) {
    if (!l || typeof l.id !== "string" || !byId(l.id)) return { ok: false, error: "UNKNOWN SPECIMEN" };
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > 9) return { ok: false, error: "BAD QTY" };
  }
  const ids = new Set(b.lines.map((l) => l.id));
  if (ids.size !== b.lines.length) return { ok: false, error: "DUPLICATE LINES" };
  const c = b.customer;
  if (!c || typeof c !== "object") return { ok: false, error: "NO CUSTOMER" };
  const name = String(c.name ?? "").trim();
  const email = String(c.email ?? "").trim();
  const address = String(c.address ?? "").trim();
  if (name.length < 2 || name.length > 120) return { ok: false, error: "BAD NAME" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, error: "BAD EMAIL" };
  if (address.length < 8 || address.length > 500) return { ok: false, error: "BAD ADDRESS" };
  const phone = c.phone ? String(c.phone).trim().slice(0, 40) : undefined;
  const note = c.note ? String(c.note).trim().slice(0, 500) : undefined;
  if (typeof b.paymentMethod !== "string" || !PAYMENT_METHODS.has(b.paymentMethod))
    return { ok: false, error: "BAD PAYMENT METHOD" };
  return {
    ok: true,
    order: {
      lines: b.lines.map((l) => ({ id: l.id, qty: l.qty })),
      customer: { name, email, phone, address, note },
      paymentMethod: b.paymentMethod as OrderBody["paymentMethod"],
    },
  };
}

function orderId(): string {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.getRandomValues(new Uint32Array(1))[0] % 900 + 100;
  return `NX-${stamp}-${rand}`;
}

async function notifyWebhook(env: Env, order: { id: string; total: number; lines: OrderLine[]; name: string; paymentMethod: string }) {
  if (!env.ORDER_WEBHOOK_URL) return;
  const summary = order.lines
    .map((l) => `${byId(l.id)?.code ?? l.id} ×${l.qty}`)
    .join(", ");
  // Discord-compatible payload; plain JSON consumers get `content` too.
  await fetch(env.ORDER_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: `NØXELIS ORDER ${order.id} — ${summary} — $${order.total} USD — ${order.paymentMethod} — ${order.name}`,
    }),
  }).catch(() => {});
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const cors = corsHeaders(req, env);
    const url = new URL(req.url);

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (req.method === "POST" && url.pathname === "/api/orders") {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ ok: false, error: "INVALID JSON" }, 400, cors);
      }
      const v = validate(body);
      if (!v.ok) return json({ ok: false, error: v.error }, 400, cors);

      const { lines, customer, paymentMethod } = v.order;
      const subtotal = lines.reduce((n, l) => n + l.qty * byId(l.id)!.price, 0);

      // retry on the (unlikely) id collision
      for (let attempt = 0; attempt < 3; attempt++) {
        const id = orderId();
        try {
          await env.DB.prepare(
            `INSERT INTO orders (id, payment_method, customer_name, customer_email,
               customer_phone, shipping_address, note, lines_json, subtotal_usd)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              id,
              paymentMethod,
              customer.name,
              customer.email,
              customer.phone ?? null,
              customer.address,
              customer.note ?? null,
              JSON.stringify(lines),
              subtotal
            )
            .run();
          ctx.waitUntil(
            notifyWebhook(env, { id, total: subtotal, lines, name: customer.name, paymentMethod })
          );
          return json({ ok: true, orderId: id, subtotal }, 201, cors);
        } catch (e) {
          if (attempt === 2) throw e;
        }
      }
    }

    const m = url.pathname.match(/^\/api\/orders\/(NX-[\w-]+)$/);
    if (req.method === "GET" && m) {
      const row = await env.DB.prepare(
        "SELECT id, created_at, status, payment_method, lines_json, subtotal_usd FROM orders WHERE id = ?"
      )
        .bind(m[1])
        .first();
      if (!row) return json({ ok: false, error: "NOT FOUND" }, 404, cors);
      return json(
        {
          ok: true,
          order: {
            id: row.id,
            createdAt: row.created_at,
            status: row.status,
            paymentMethod: row.payment_method,
            lines: JSON.parse(row.lines_json as string),
            subtotal: row.subtotal_usd,
          },
        },
        200,
        cors
      );
    }

    return json({ ok: false, error: "NOT FOUND" }, 404, cors);
  },
} satisfies ExportedHandler<Env>;
