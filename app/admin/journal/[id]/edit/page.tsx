import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntryByIdForAdmin } from "@/lib/journal-db";
import { JournalForm } from "../../../_components/JournalForm";
import { updateEntryAction } from "../../../_actions/journal";

export default async function EditJournalEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getEntryByIdForAdmin(id);
  if (!entry) notFound();

  return (
    <div className="admin-page">
      <div className="admin-head">
        <h1>EDIT — {entry.title}</h1>
        <Link className="admin-btn" href={`/archive/${id}?preview=1`} target="_blank">
          PREVIEW
        </Link>
      </div>
      <JournalForm mode="edit" action={updateEntryAction.bind(null, id)} initial={entry} />
    </div>
  );
}
