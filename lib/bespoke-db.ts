import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Server-only D1 read/write for bespoke formulation requests — same
   DB as orders/products (see workers/orders-api/schema.sql). Written
   by the public /bespoke form, managed from /admin/bespoke. */

export type BespokeStatus = "NEW" | "CONTACTED" | "QUOTED" | "CLOSED";
export const BESPOKE_STATUSES: BespokeStatus[] = ["NEW", "CONTACTED", "QUOTED", "CLOSED"];

export type BespokeRequest = {
  id: string;
  createdAt: string;
  status: BespokeStatus;
  name: string;
  email: string;
  phone: string | null;
  desiredProjection: number | null;
  desiredLongevity: number | null;
  desiredVolatility: number | null;
  moodNotes: string | null;
  budget: string | null;
  source: "calibration" | "direct";
};

type BespokeRow = {
  id: string;
  created_at: string;
  status: string;
  name: string;
  email: string;
  phone: string | null;
  desired_projection: number | null;
  desired_longevity: number | null;
  desired_volatility: number | null;
  mood_notes: string | null;
  budget: string | null;
  source: string;
};

function rowToRequest(row: BespokeRow): BespokeRequest {
  return {
    id: row.id,
    createdAt: row.created_at,
    status: row.status as BespokeStatus,
    name: row.name,
    email: row.email,
    phone: row.phone,
    desiredProjection: row.desired_projection,
    desiredLongevity: row.desired_longevity,
    desiredVolatility: row.desired_volatility,
    moodNotes: row.mood_notes,
    budget: row.budget,
    source: row.source as BespokeRequest["source"],
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

function newId(): string {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = (crypto.getRandomValues(new Uint32Array(1))[0] % 900) + 100;
  return `BSP-${stamp}-${rand}`;
}

export type BespokeInput = {
  name: string;
  email: string;
  phone?: string;
  desiredProjection?: number;
  desiredLongevity?: number;
  desiredVolatility?: number;
  moodNotes?: string;
  budget?: string;
  source: "calibration" | "direct";
};

export async function createBespokeRequest(input: BespokeInput): Promise<string> {
  const id = newId();
  await db()
    .prepare(
      `INSERT INTO bespoke_requests
         (id, name, email, phone, desired_projection, desired_longevity, desired_volatility, mood_notes, budget, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.name,
      input.email,
      input.phone ?? null,
      input.desiredProjection ?? null,
      input.desiredLongevity ?? null,
      input.desiredVolatility ?? null,
      input.moodNotes ?? null,
      input.budget ?? null,
      input.source
    )
    .run();
  return id;
}

export async function getAllBespokeRequests(): Promise<BespokeRequest[]> {
  const { results } = await db()
    .prepare("SELECT * FROM bespoke_requests ORDER BY created_at DESC")
    .all<BespokeRow>();
  return results.map(rowToRequest);
}

export async function getBespokeRequestById(id: string): Promise<BespokeRequest | undefined> {
  const row = await db().prepare("SELECT * FROM bespoke_requests WHERE id = ?").bind(id).first<BespokeRow>();
  return row ? rowToRequest(row) : undefined;
}

export async function setBespokeStatus(id: string, status: BespokeStatus) {
  await db().prepare("UPDATE bespoke_requests SET status = ? WHERE id = ?").bind(status, id).run();
}
