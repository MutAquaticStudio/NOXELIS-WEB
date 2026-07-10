import { JournalForm } from "../../_components/JournalForm";
import { createEntryAction } from "../../_actions/journal";

export default function NewJournalEntryPage() {
  return (
    <div className="admin-page">
      <h1>NEW ENTRY</h1>
      <JournalForm mode="create" action={createEntryAction} />
    </div>
  );
}
