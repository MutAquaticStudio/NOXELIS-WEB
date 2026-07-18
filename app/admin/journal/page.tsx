import Link from "next/link";
import { getAllEntriesForAdmin } from "@/lib/journal-db";
import { togglePublishedAction } from "../_actions/journal";

export default async function AdminJournalPage() {
  const entries = await getAllEntriesForAdmin();

  return (
    <div className="admin-page">
      <div className="admin-head">
        <h1>JOURNAL</h1>
        <Link className="admin-btn" href="/admin/journal/new">
          + NEW ENTRY
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="admin-empty">NO ENTRIES YET</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>SLUG</th>
              <th>TITLE</th>
              <th>DATE</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="mono">{e.id}</td>
                <td>{e.title}</td>
                <td className="mono">{e.date}</td>
                <td>
                  <span className={e.published ? "admin-badge on" : "admin-badge"}>
                    {e.published ? "PUBLISHED" : "DRAFT"}
                  </span>
                </td>
                <td className="admin-row-actions">
                  <Link href={`/admin/journal/${e.id}/edit`}>EDIT</Link>
                  <Link href={`/archive/${e.id}?preview=1`} target="_blank">
                    PREVIEW
                  </Link>
                  <form action={togglePublishedAction.bind(null, e.id, !e.published)}>
                    <button type="submit" className="admin-link-btn">
                      {e.published ? "UNPUBLISH" : "PUBLISH"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
