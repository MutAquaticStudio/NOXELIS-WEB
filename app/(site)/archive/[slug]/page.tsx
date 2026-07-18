import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedEntry, getEntryByIdForAdmin } from "@/lib/journal-db";
import { hasAdminAccess } from "@/lib/admin-access";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
};

/* A draft is only ever visible via ?preview=1 AND a passing Access
   check — same WYSIWYG page an admin will see published, so proofing
   catches real layout issues (paragraph breaks, <em> rendering). */
async function loadEntry(slug: string, preview: boolean) {
  const published = await getPublishedEntry(slug);
  if (published) return published;
  if (preview && (await hasAdminAccess())) return getEntryByIdForAdmin(slug);
  return undefined;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { preview } = await searchParams;
  const entry = await loadEntry(slug, preview === "1");
  if (!entry) return { title: "ARCHIVE — NØXELIS PARFUMS" };
  return {
    title: `${entry.title} — NØXELIS ARCHIVE`,
    description: entry.dek ?? undefined,
  };
}

/* Body is trusted admin content (see schema). Split on blank lines into
   paragraphs; inline <em>/<strong> pass through per paragraph. */
function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export default async function ArchiveEntryPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const entry = await loadEntry(slug, preview === "1");
  if (!entry) notFound();

  return (
    <article className="section article">
      <div className="dossier-bar mono">
        <Link className="back-link" href="/archive">
          ← RETURN TO ARCHIVE
        </Link>
        <span>ARCHIVE / {entry.date}</span>
      </div>

      {!entry.published && (
        <div className="admin-error" style={{ marginTop: 24 }}>
          ⚠ DRAFT PREVIEW — NOT PUBLISHED, NOT VISIBLE TO THE PUBLIC
        </div>
      )}

      <header className="article-head reveal in">
        <h1 className="article-title">{entry.title}</h1>
        {entry.dek && <p className="article-dek">{entry.dek}</p>}
      </header>

      <div className="article-body reveal in">
        {paragraphs(entry.body).map((p, i) => (
          <p key={i} dangerouslySetInnerHTML={{ __html: p }} />
        ))}
      </div>
    </article>
  );
}
