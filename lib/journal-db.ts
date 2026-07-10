import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Server-only D1 access for the archive / lab journal. Public reads
   (getPublishedEntries / getPublishedEntry) filter published=1; admin
   reads see drafts too. `body` is trusted admin content — see the
   schema note. */

export type JournalEntry = {
  id: string;
  title: string;
  dek: string | null;
  body: string;
  date: string;
  published: boolean;
  createdAt: string;
};

type JournalRow = {
  id: string;
  title: string;
  dek: string | null;
  body: string;
  date: string;
  published: number;
  created_at: string;
};

function rowToEntry(row: JournalRow): JournalEntry {
  return {
    id: row.id,
    title: row.title,
    dek: row.dek,
    body: row.body,
    date: row.date,
    published: !!row.published,
    createdAt: row.created_at,
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

export async function getPublishedEntries(): Promise<JournalEntry[]> {
  const { results } = await db()
    .prepare("SELECT * FROM journal_entries WHERE published = 1 ORDER BY created_at DESC")
    .all<JournalRow>();
  return results.map(rowToEntry);
}

export async function getPublishedEntry(id: string): Promise<JournalEntry | undefined> {
  const row = await db()
    .prepare("SELECT * FROM journal_entries WHERE id = ? AND published = 1")
    .bind(id)
    .first<JournalRow>();
  return row ? rowToEntry(row) : undefined;
}

/* ── Admin ────────────────────────────────────────────────────── */

export type JournalInput = { title: string; dek?: string; body: string; date: string };

export async function getAllEntriesForAdmin(): Promise<JournalEntry[]> {
  const { results } = await db()
    .prepare("SELECT * FROM journal_entries ORDER BY created_at DESC")
    .all<JournalRow>();
  return results.map(rowToEntry);
}

export async function getEntryByIdForAdmin(id: string): Promise<JournalEntry | undefined> {
  const row = await db().prepare("SELECT * FROM journal_entries WHERE id = ?").bind(id).first<JournalRow>();
  return row ? rowToEntry(row) : undefined;
}

export async function createEntry(id: string, e: JournalInput) {
  await db()
    .prepare("INSERT INTO journal_entries (id, title, dek, body, date) VALUES (?, ?, ?, ?, ?)")
    .bind(id, e.title, e.dek ?? null, e.body, e.date)
    .run();
}

export async function updateEntry(id: string, e: JournalInput) {
  await db()
    .prepare(
      "UPDATE journal_entries SET title=?, dek=?, body=?, date=?, updated_at=datetime('now') WHERE id=?"
    )
    .bind(e.title, e.dek ?? null, e.body, e.date, id)
    .run();
}

export async function setEntryPublished(id: string, published: boolean) {
  await db()
    .prepare("UPDATE journal_entries SET published=?, updated_at=datetime('now') WHERE id=?")
    .bind(published ? 1 : 0, id)
    .run();
}
