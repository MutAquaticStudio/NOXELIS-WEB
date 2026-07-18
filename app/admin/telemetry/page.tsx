import { getCapsuleStats } from "@/lib/memory-capsule-db";
import { getAllWearLogsForAdmin } from "@/lib/wear-log-db";
import { deleteWearLogEntryAction } from "../_actions/telemetry";

export default async function AdminTelemetryPage() {
  const [capsuleStats, wearLogs] = await Promise.all([getCapsuleStats(), getAllWearLogsForAdmin()]);

  return (
    <div className="admin-page">
      <h1>TELEMETRY</h1>

      <fieldset className="admin-fieldset">
        <span className="legend">MEMORY CAPSULES — seal contents stay private, even here</span>
        <div className="admin-stats-row">
          <div className="admin-stat">
            <span className="admin-stat-label">TOTAL SEALED</span>
            <span className="admin-stat-value">{capsuleStats.total}</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-label">DELIVERED</span>
            <span className="admin-stat-value">{capsuleStats.delivered}</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-label">PENDING</span>
            <span className="admin-stat-value">{capsuleStats.pending}</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-label">OVERDUE</span>
            <span className="admin-stat-value">{capsuleStats.overdue}</span>
          </div>
        </div>
        {capsuleStats.overdue > 0 && (
          <p className="admin-error">
            ⚠ {capsuleStats.overdue} CAPSULE{capsuleStats.overdue === 1 ? "" : "S"} PAST DUE — CHECK
            workers/capsule-cron IS RUNNING
          </p>
        )}
      </fieldset>

      <fieldset className="admin-fieldset">
        <span className="legend">WEAR LOG — moderation ({wearLogs.length})</span>
        {wearLogs.length === 0 ? (
          <p className="admin-empty">NO ENTRIES YET</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>WORN</th>
                <th>SPECIMEN</th>
                <th>CUSTOMER</th>
                <th>PROJECTION</th>
                <th>LONGEVITY</th>
                <th>NOTE</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {wearLogs.map((w) => (
                <tr key={w.id}>
                  <td className="mono">{w.wornAt}</td>
                  <td className="mono">{w.productCode}</td>
                  <td className="mono">{w.customerEmail ?? "—"}</td>
                  <td className="mono">{w.observedProjection ?? "—"}</td>
                  <td className="mono">{w.observedLongevity ?? "—"}</td>
                  <td>{w.note ?? "—"}</td>
                  <td className="admin-row-actions">
                    <form action={deleteWearLogEntryAction.bind(null, w.id)}>
                      <button type="submit" className="admin-link-btn">
                        DELETE
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </fieldset>
    </div>
  );
}
