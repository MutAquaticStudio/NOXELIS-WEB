import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedEntry } from "@/lib/journal-db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getPublishedEntry(slug);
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

export default async function ArchiveEntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = await getPublishedEntry(slug);
  if (!entry) notFound();

  return (
    <article className="section article">
      <div className="dossier-bar mono">
        <Link className="back-link" href="/archive">
          ← RETURN TO ARCHIVE
        </Link>
        <span>ARCHIVE / {entry.date}</span>
      </div>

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
