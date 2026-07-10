import "server-only";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Passwordless customer auth: email → magic link → session cookie.
   No passwords stored, ever. Orders are matched to a signed-in
   customer by email at read time (lib/account-db.ts) — there is no
   customer_id foreign key on orders, so guest checkout needed zero
   changes. */

const SESSION_COOKIE = "noxelis_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAGIC_LINK_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAGIC_LINK_MAX_PER_WINDOW = 3; // per email per 15-minute window

export type Customer = { id: string; email: string; name: string | null };

function db() {
  return getCloudflareContext().env.DB;
}

function newToken(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

/* Throttles magic-link requests per email so the endpoint can't be
   used to bomb an inbox or bloat the tokens table. The caller should
   still report "sent" either way so it doesn't leak whether an address
   is being throttled. */
export async function isMagicLinkRateLimited(email: string): Promise<boolean> {
  const row = await db()
    .prepare(
      "SELECT COUNT(*) AS n FROM magic_links WHERE email = ? AND created_at > datetime('now', '-15 minutes')"
    )
    .bind(email.toLowerCase())
    .first<{ n: number }>();
  return (row?.n ?? 0) >= MAGIC_LINK_MAX_PER_WINDOW;
}

export async function createMagicLink(email: string): Promise<string> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS).toISOString();
  await db()
    .prepare("INSERT INTO magic_links (token, email, expires_at) VALUES (?, ?, ?)")
    .bind(token, email.toLowerCase(), expiresAt)
    .run();
  return token;
}

async function findOrCreateCustomer(email: string): Promise<Customer> {
  const normalized = email.toLowerCase();
  const existing = await db()
    .prepare("SELECT id, email, name FROM customers WHERE email = ?")
    .bind(normalized)
    .first<Customer>();
  if (existing) return existing;

  const id = `CUS-${crypto.randomUUID().slice(0, 8)}`;
  await db().prepare("INSERT INTO customers (id, email) VALUES (?, ?)").bind(id, normalized).run();
  return { id, email: normalized, name: null };
}

/* Validates + consumes a magic link token, creates (or reuses) the
   customer, opens a session, and sets the cookie. Returns null for
   any invalid/expired/already-used token — callers show one generic
   error either way, no need to distinguish. */
export async function consumeMagicLink(token: string): Promise<Customer | null> {
  const row = await db()
    .prepare("SELECT email, expires_at, used FROM magic_links WHERE token = ?")
    .bind(token)
    .first<{ email: string; expires_at: string; used: number }>();
  if (!row || row.used || new Date(row.expires_at) < new Date()) return null;

  await db().prepare("UPDATE magic_links SET used = 1 WHERE token = ?").bind(token).run();

  const customer = await findOrCreateCustomer(row.email);
  await createSession(customer.id);
  return customer;
}

async function createSession(customerId: string): Promise<void> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await db()
    .prepare("INSERT INTO sessions (token, customer_id, expires_at) VALUES (?, ?, ?)")
    .bind(token, customerId, expiresAt)
    .run();

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function getSessionCustomer(): Promise<Customer | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await db()
    .prepare(
      `SELECT c.id, c.email, c.name FROM sessions s
       JOIN customers c ON c.id = s.customer_id
       WHERE s.token = ? AND s.expires_at > datetime('now')`
    )
    .bind(token)
    .first<Customer>();
  return row ?? null;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db().prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
  }
  jar.delete(SESSION_COOKIE);
}
