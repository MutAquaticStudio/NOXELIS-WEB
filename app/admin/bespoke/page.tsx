import Link from "next/link";
import {
  BESPOKE_STATUSES,
  getBespokeCounts,
  getBespokeRequests,
  type BespokeStatus,
} from "@/lib/bespoke-db";
import { money } from "@/lib/products";
import { transitionBespokeStatusAction } from "../_actions/bespoke";

const NOTICES: Record<string, string> = {
  BESPOKE_REQUEST_CREATED: "BESPOKE REQUEST CREATED",
  BESPOKE_MARKED_CONSULTING: "BESPOKE REQUEST MOVED TO CONSULTING",
  BESPOKE_MARKED_QUOTED: "BESPOKE REQUEST MARKED QUOTED",
  BESPOKE_MARKED_CONFIRMED: "BESPOKE REQUEST CONFIRMED",
  BESPOKE_MARKED_CLOSED: "BESPOKE REQUEST CLOSED",
};

const ERRORS: Record<string, string> = {
  INVALID_BESPOKE_TRANSITION: "INVALID BESPOKE TRANSITION",
  BESPOKE_STATUS_CHANGED_BY_ANOTHER_SESSION: "BESPOKE STATUS CHANGED. REFRESH AND TRY AGAIN.",
};

const NEXT_STATUS: Record<BespokeStatus, { value: BespokeStatus; label: string }[]> = {
  NEW: [
    { value: "CONSULTING", label: "START CONSULTING" },
    { value: "CLOSED", label: "CLOSE" },
  ],
  CONSULTING: [
    { value: "QUOTED", label: "MARK QUOTED" },
    { value: "CLOSED", label: "CLOSE" },
  ],
  QUOTED: [
    { value: "CONFIRMED", label: "CONFIRM" },
    { value: "CLOSED", label: "CLOSE" },
  ],
  CONFIRMED: [{ value: "CLOSED", label: "CLOSE" }],
  CLOSED: [],
};

type BespokeSearch = { status?: string; notice?: string; error?: string };

function isBespokeStatus(value: string | undefined): value is BespokeStatus {
  return !!value && (BESPOKE_STATUSES as readonly string[]).includes(value);
}

export default async function BespokePage({ searchParams }: { searchParams: Promise<BespokeSearch> }) {
  const params = await searchParams;
  const status = isBespokeStatus(params.status) ? params.status : undefined;
  const [requests, counts] = await Promise.all([getBespokeRequests(status), getBespokeCounts()]);
  const notice = params.notice ? NOTICES[params.notice] : undefined;
  const error = params.error ? ERRORS[params.error] : undefined;

  return (
    <div className="admin-page">
      <div className="admin-head">
        <div>
          <p className="admin-kicker">PRIVATE COMMISSION CONTROL</p>
          <h1>BESPOKE</h1>
        </div>
        <Link className="admin-btn" href="/admin/bespoke/new">
          + NEW BESPOKE
        </Link>
      </div>

      {(notice || error) && <div className={error ? "admin-error" : "admin-notice"}>{error ?? notice}</div>}

      <div className="admin-summary admin-bespoke-summary" aria-label="Bespoke request status summary">
        {BESPOKE_STATUSES.map((item) => (
          <div key={item}>
            <span>{item}</span>
            <b>{counts[item]}</b>
          </div>
        ))}
      </div>

      <form className="admin-filter" action="/admin/bespoke">
        <label>
          STATUS
          <select name="status" defaultValue={status ?? "all"}>
            <option value="all">ALL STATUSES</option>
            {BESPOKE_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <button className="admin-btn" type="submit">
          FILTER
        </button>
      </form>

      <div className="admin-table-wrap">
        <table className="admin-table admin-bespoke-table">
          <thead>
            <tr>
              <th>REQUEST</th>
              <th>RECEIVED</th>
              <th>CLIENT</th>
              <th>BRIEF</th>
              <th>STATUS</th>
              <th>OPERATIONS</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td className="mono admin-date">{request.id}</td>
                <td className="mono admin-date">{request.createdAt}</td>
                <td>
                  <strong>{request.client.name}</strong>
                  <span className="admin-subline">{request.client.email}</span>
                  {request.client.phone && <span className="admin-subline">{request.client.phone}</span>}
                </td>
                <td>
                  <details className="admin-order-details">
                    <summary>VIEW BRIEF</summary>
                    <p>{request.brief}</p>
                    {request.budgetUsd !== null && <p>BUDGET: {money(request.budgetUsd)}</p>}
                    {request.targetDate && <p>TARGET: {request.targetDate}</p>}
                    {request.internalNotes && <p>INTERNAL: {request.internalNotes}</p>}
                  </details>
                </td>
                <td>
                  <span className={`admin-badge admin-bespoke-badge ${request.status.toLocaleLowerCase()}`}>
                    {request.status}
                  </span>
                  <span className="admin-subline">UPDATED {request.updatedAt}</span>
                </td>
                <td className="admin-row-actions">
                  {NEXT_STATUS[request.status].map((next) => (
                    <form
                      key={next.value}
                      action={transitionBespokeStatusAction.bind(null, request.id, request.status, next.value)}
                    >
                      <button type="submit" className="admin-link-btn">
                        {next.label}
                      </button>
                    </form>
                  ))}
                  {!NEXT_STATUS[request.status].length && <span className="admin-subline">NO FURTHER ACTION</span>}
                </td>
              </tr>
            ))}
            {!requests.length && (
              <tr>
                <td className="admin-empty" colSpan={6}>
                  NO BESPOKE REQUESTS IN THIS STATUS
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
