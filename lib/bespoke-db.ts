import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const BESPOKE_STATUSES = ["NEW", "CONSULTING", "QUOTED", "CONFIRMED", "CLOSED"] as const;
export type BespokeStatus = (typeof BESPOKE_STATUSES)[number];

type BespokeRow = {
  id: string;
  created_at: string;
  updated_at: string;
  status: string;
  client_name: string;
  client_email: string;
  client_phone: string | null;
  brief: string;
  budget_usd: number | null;
  target_date: string | null;
  internal_notes: string | null;
};

export type AdminBespokeRequest = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: BespokeStatus;
  client: {
    name: string;
    email: string;
    phone: string | null;
  };
  brief: string;
  budgetUsd: number | null;
  targetDate: string | null;
  internalNotes: string | null;
};

export type BespokeRequestInput = {
  clientName: string;
  clientEmail: string;
  clientPhone: string | null;
  brief: string;
  budgetUsd: number | null;
  targetDate: string | null;
  internalNotes: string | null;
};

function db() {
  return getCloudflareContext().env.DB;
}

function isBespokeStatus(value: string): value is BespokeStatus {
  return (BESPOKE_STATUSES as readonly string[]).includes(value);
}

function rowToBespokeRequest(row: BespokeRow): AdminBespokeRequest {
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    status: isBespokeStatus(row.status) ? row.status : "NEW",
    client: {
      name: row.client_name,
      email: row.client_email,
      phone: row.client_phone,
    },
    brief: row.brief,
    budgetUsd: row.budget_usd,
    targetDate: row.target_date,
    internalNotes: row.internal_notes,
  };
}

export async function getBespokeRequests(status?: BespokeStatus): Promise<AdminBespokeRequest[]> {
  const statement = status
    ? db()
        .prepare("SELECT * FROM bespoke_requests WHERE status = ? ORDER BY created_at DESC LIMIT 100")
        .bind(status)
    : db().prepare("SELECT * FROM bespoke_requests ORDER BY created_at DESC LIMIT 100");
  const { results } = await statement.all<BespokeRow>();
  return results.map(rowToBespokeRequest);
}

export async function getBespokeCounts(): Promise<Record<BespokeStatus, number>> {
  const { results } = await db()
    .prepare("SELECT status, COUNT(*) AS count FROM bespoke_requests GROUP BY status")
    .all<{ status: string; count: number }>();
  const counts: Record<BespokeStatus, number> = {
    NEW: 0,
    CONSULTING: 0,
    QUOTED: 0,
    CONFIRMED: 0,
    CLOSED: 0,
  };
  for (const row of results) {
    if (isBespokeStatus(row.status)) counts[row.status] = row.count;
  }
  return counts;
}

export async function hasPublicBespokeSubmission(publicSubmissionKey: string) {
  const row = await db()
    .prepare("SELECT id FROM bespoke_requests WHERE public_submission_key = ?")
    .bind(publicSubmissionKey)
    .first<{ id: string }>();
  return !!row;
}

export async function createBespokeRequest(
  id: string,
  input: BespokeRequestInput,
  publicSubmissionKey?: string
) {
  await db()
    .prepare(
      `INSERT INTO bespoke_requests
        (id, client_name, client_email, client_phone, brief, budget_usd, target_date, internal_notes, public_submission_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.clientName,
      input.clientEmail,
      input.clientPhone,
      input.brief,
      input.budgetUsd,
      input.targetDate,
      input.internalNotes,
      publicSubmissionKey ?? null
    )
    .run();
}

export async function transitionBespokeStatus(
  id: string,
  expectedStatus: BespokeStatus,
  nextStatus: BespokeStatus
) {
  const result = await db()
    .prepare(
      "UPDATE bespoke_requests SET status = ?, updated_at = datetime('now') WHERE id = ? AND status = ?"
    )
    .bind(nextStatus, id, expectedStatus)
    .run();
  return result.meta.changes === 1;
}
