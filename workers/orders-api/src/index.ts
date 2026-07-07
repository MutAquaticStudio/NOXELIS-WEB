/* NØXELIS orders API — Cloudflare Worker + D1.
   POST /api/orders     validate lines against the product index,
                        compute the total server-side, store in D1,
                        fire-and-forget webhook notification.
   GET  /api/orders/:id order summary for the confirmation screen.
   Products live in the same D1 database (see ../schema.sql) as the
   admin-editable source of truth — no static import, so a price
   changed in /admin is reflected in the very next order. */

export interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  SITE_ORIGIN: string;
  ORDER_WEBHOOK_URL?: string;
  RESEND_API_KEY?: string;
}

type OrderLine = { id: string; qty: number };
type Gift = { recipientEmail: string; message: string };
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
  gift?: Gift;
};

type ProductLookup = { id: string; code: string; price: number };

const PAYMENT_METHODS = new Set(["BANK_TRANSFER", "COD"]);

async function byId(env: Env, id: string): Promise<ProductLookup | null> {
  return env.DB.prepare("SELECT id, code, price FROM products WHERE id = ? AND active = 1")
    .bind(id)
    .first<ProductLookup>();
}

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

async function validate(
  env: Env,
  body: unknown
): Promise<{ ok: true; order: OrderBody } | { ok: false; error: string }> {
  const b = body as Partial<OrderBody> | null;
  if (!b || typeof b !== "object") return { ok: false, error: "EMPTY BODY" };
  if (!Array.isArray(b.lines) || b.lines.length === 0) return { ok: false, error: "NO LINES" };
  if (b.lines.length > 10) return { ok: false, error: "TOO MANY LINES" };
  for (const l of b.lines) {
    if (!l || typeof l.id !== "string" || !(await byId(env, l.id))) return { ok: false, error: "UNKNOWN SPECIMEN" };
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

  let gift: Gift | undefined;
  if (b.gift) {
    const recipientEmail = String(b.gift.recipientEmail ?? "").trim();
    const message = String(b.gift.message ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail) || recipientEmail.length > 200)
      return { ok: false, error: "BAD RECIPIENT EMAIL" };
    if (!message || message.length > 1000) return { ok: false, error: "GIFT MESSAGE REQUIRED (MAX 1000 CHARS)" };
    gift = { recipientEmail, message };
  }

  return {
    ok: true,
    order: {
      lines: b.lines.map((l) => ({ id: l.id, qty: l.qty })),
      customer: { name, email, phone, address, note },
      paymentMethod: b.paymentMethod as OrderBody["paymentMethod"],
      gift,
    },
  };
}

function orderId(): string {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.getRandomValues(new Uint32Array(1))[0] % 900 + 100;
  return `NX-${stamp}-${rand}`;
}

function giftToken(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

async function notifyGiftRecipient(env: Env, gift: Gift, token: string): Promise<void> {
  const unlockUrl = `${env.SITE_ORIGIN}/unlock/${token}`;
  const body = {
    from: "NØXELIS <account@noxelis.co>",
    to: gift.recipientEmail,
    subject: "NØXELIS — A TRANSMISSION IS WAITING FOR YOU",
    text: `Someone sent you a transmission through NØXELIS.\n\n${unlockUrl}\n\nOpen it to reveal the specimen and their message.`,
  };
  if (!env.RESEND_API_KEY) {
    console.log(`[gift:dev] would notify ${gift.recipientEmail} — ${unlockUrl}`);
    return;
  }
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

async function notifyWebhook(
  env: Env,
  order: { id: string; total: number; lines: OrderLine[]; products: ProductLookup[]; name: string; paymentMethod: string }
) {
  if (!env.ORDER_WEBHOOK_URL) return;
  const summary = order.lines
    .map((l, i) => `${order.products[i]?.code ?? l.id} ×${l.qty}`)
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
      const v = await validate(env, body);
      if (!v.ok) return json({ ok: false, error: v.error }, 400, cors);

      const { lines, customer, paymentMethod, gift } = v.order;
      const products = await Promise.all(lines.map((l) => byId(env, l.id)));
      const subtotal = lines.reduce((n, l, i) => n + l.qty * products[i]!.price, 0);
      const token = gift ? giftToken() : null;

      // retry on the (unlikely) id collision
      for (let attempt = 0; attempt < 3; attempt++) {
        const id = orderId();
        try {
          await env.DB.prepare(
            `INSERT INTO orders (id, payment_method, customer_name, customer_email,
               customer_phone, shipping_address, note, lines_json, subtotal_usd,
               is_gift, gift_recipient_email, gift_message, gift_unlock_token)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
              subtotal,
              gift ? 1 : 0,
              gift?.recipientEmail ?? null,
              gift?.message ?? null,
              token
            )
            .run();
          ctx.waitUntil(
            notifyWebhook(env, {
              id,
              total: subtotal,
              lines,
              products: products as ProductLookup[],
              name: customer.name,
              paymentMethod,
            })
          );
          if (gift && token) ctx.waitUntil(notifyGiftRecipient(env, gift, token));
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
