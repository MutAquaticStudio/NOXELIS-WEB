import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedEntries } from "@/lib/journal-db";

export const metadata: Metadata = {
  title: "ARCHIVE — NØXELIS PARFUMS",
  description: "Lab notes, reformulation records, and technical writing from the NØXELIS bench.",
};

export default async function ArchivePage() {
  const entries = await getPublishedEntries();

  return (
    <section className="section" id="archive">
      <div className="section-head reveal">
        <span className="sec-idx">05</span>
        <h2 className="sec-title">ARCHIVE</h2>
        <span className="sec-sub">LAB NOTES // {entries.length} ENTRIES</span>
      </div>

      {entries.length === 0 ? (
        <p className="admin-empty reveal in">NO ENTRIES PUBLISHED YET</p>
      ) : (
        <div className="reveal in">
          {entries.map((e) => (
            <Link className="arch-row" key={e.id} href={`/archive/${e.id}`}>
              <span className="no">{e.date}</span>
              <h4>{e.title}</h4>
              <span className="kind">{e.dek ?? ""}</span>
              <span className="date">READ →</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
