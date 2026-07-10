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
      <h1>EDIT — {entry.title}</h1>
      <JournalForm mode="edit" action={updateEntryAction.bind(null, id)} initial={entry} />
    </div>
  );
}
