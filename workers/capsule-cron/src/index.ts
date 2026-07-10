/* NØXELIS capsule-cron — delivers MEMORY ANCHOR capsules on their due
   date. Runs on a daily Cron Trigger (see wrangler.jsonc); also
   reachable via `wrangler dev --test-scheduled` + a request to
   /__scheduled for local testing. A separate Worker (not folded into
   the OpenNext-built site) because that build's entry point is
   generated on every deploy and isn't a safe place to hang a
   scheduled() export. */

export interface Env {
  DB: D1Database;
  RESEND_API_KEY?: string;
}

type DueCapsule = {
  id: string;
  customer_email: string;
  product_id: string;
  note: string;
  worn_at: string;
  deliver_at: string;
};

async function sendCapsuleEmail(env: Env, capsule: DueCapsule, productName: string): Promise<void> {
  const body = {
    from: "NØXELIS <account@noxelis.co>",
    to: capsule.customer_email,
    subject: `NØXELIS — SCHEDULED TRANSMISSION — ${capsule.worn_at}`,
    text: `${capsule.deliver_at} — SCHEDULED TRANSMISSION\n\n${capsule.worn_at} — ${productName.toUpperCase()}\n\nYOU WROTE:\n"${capsule.note}"\n\n— NØXELIS`,
  };

  if (!env.RESEND_API_KEY) {
    console.log(`[capsule-cron:dev] would send to ${capsule.customer_email}:`, body.text);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Resend API error: ${res.status} ${await res.text()}`);
}

async function deliverDueCapsules(env: Env): Promise<{ delivered: number; failed: number }> {
  const today = new Date().toISOString().slice(0, 10);
  const { results } = await env.DB.prepare(
    "SELECT * FROM memory_capsules WHERE delivered = 0 AND deliver_at <= ?"
  )
    .bind(today)
    .all<DueCapsule>();

  let delivered = 0;
  let failed = 0;
  for (const capsule of results) {
    try {
      const product = await env.DB.prepare("SELECT name FROM products WHERE id = ?")
        .bind(capsule.product_id)
        .first<{ name: string }>();
      await sendCapsuleEmail(env, capsule, product?.name ?? capsule.product_id);
      await env.DB.prepare("UPDATE memory_capsules SET delivered = 1 WHERE id = ?").bind(capsule.id).run();
      delivered++;
    } catch (err) {
      console.error(`[capsule-cron] failed to deliver ${capsule.id}:`, err);
      failed++;
    }
  }
  return { delivered, failed };
}

/* Housekeeping: expired magic links and sessions are validated by
   expiry at read time (lib/auth.ts) but never deleted there, so they
   accumulate. Purge them on the same daily tick as capsule delivery. */
async function purgeExpiredAuth(env: Env): Promise<void> {
  await env.DB.prepare("DELETE FROM magic_links WHERE expires_at < datetime('now')").run();
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
}

async function runDaily(env: Env): Promise<{ delivered: number; failed: number }> {
  const result = await deliverDueCapsules(env);
  await purgeExpiredAuth(env);
  return result;
}

export default {
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runDaily(env));
  },

  // Not customer-facing; only used to trigger a manual run for
  // testing (`curl -X POST .../run`), same logic as the cron path.
  async fetch(req: Request, env: Env): Promise<Response> {
    if (new URL(req.url).pathname === "/run" && req.method === "POST") {
      const result = await runDaily(env);
      return Response.json(result);
    }
    return new Response("NOT FOUND", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
