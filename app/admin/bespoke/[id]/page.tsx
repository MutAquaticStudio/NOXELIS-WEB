import { notFound } from "next/navigation";
import { getBespokeRequestById, BESPOKE_STATUSES } from "@/lib/bespoke-db";
import { setBespokeStatusAction } from "../../_actions/bespoke";

export default async function AdminBespokeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const req = await getBespokeRequestById(id);
  if (!req) notFound();

  const hasCoords = req.desiredProjection !== null;

  return (
    <div className="admin-page">
      <h1>BESPOKE — {req.id}</h1>

      <fieldset className="admin-fieldset">
        <span className="legend">STATUS</span>
        <form action={setBespokeStatusAction.bind(null, req.id)} className="admin-status-row">
          <select key={req.status} name="status" defaultValue={req.status}>
            {BESPOKE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="submit" className="admin-btn">
            UPDATE STATUS
          </button>
        </form>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">CONTACT</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>NAME</label>
            <div className="admin-readonly">{req.name}</div>
          </div>
          <div className="admin-field">
            <label>EMAIL</label>
            <div className="admin-readonly">{req.email}</div>
          </div>
          <div className="admin-field">
            <label>PHONE</label>
            <div className="admin-readonly">{req.phone || "—"}</div>
          </div>
          <div className="admin-field">
            <label>BUDGET</label>
            <div className="admin-readonly">{req.budget || "—"}</div>
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">SOURCE — {req.source === "calibration" ? "FROM CALIBRATION TOOL" : "DIRECT SUBMISSION"}</span>
        {hasCoords ? (
          <div className="admin-grid">
            <div className="admin-field">
              <label>PROJECTION</label>
              <div className="admin-readonly mono">{req.desiredProjection?.toFixed(2)}</div>
            </div>
            <div className="admin-field">
              <label>LONGEVITY</label>
              <div className="admin-readonly mono">{req.desiredLongevity?.toFixed(2)}</div>
            </div>
            <div className="admin-field">
              <label>VOLATILITY</label>
              <div className="admin-readonly mono">{req.desiredVolatility?.toFixed(2)}</div>
            </div>
          </div>
        ) : (
          <p className="admin-empty">NO CALIBRATION COORDINATES — SUBMITTED DIRECTLY</p>
        )}
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">MOOD / TEXTURE / NOTES</span>
        <div className="admin-readonly" style={{ whiteSpace: "pre-wrap" }}>
          {req.moodNotes || "—"}
        </div>
      </fieldset>
    </div>
  );
}
