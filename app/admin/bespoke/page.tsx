import Link from "next/link";
import { getAllBespokeRequests } from "@/lib/bespoke-db";

export default async function AdminBespokePage() {
  const requests = await getAllBespokeRequests();

  return (
    <div className="admin-page">
      <div className="admin-head">
        <h1>BESPOKE REQUESTS</h1>
      </div>
      {requests.length === 0 ? (
        <p className="admin-empty">NO REQUESTS LOGGED YET</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>REQUEST</th>
              <th>DATE</th>
              <th>NAME</th>
              <th>EMAIL</th>
              <th>SOURCE</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td className="mono">{r.id}</td>
                <td className="mono">{r.createdAt}</td>
                <td>{r.name}</td>
                <td className="mono">{r.email}</td>
                <td className="mono">{r.source.toUpperCase()}</td>
                <td>
                  <span className={r.status === "NEW" ? "admin-badge on" : "admin-badge"}>{r.status}</span>
                </td>
                <td className="admin-row-actions">
                  <Link href={`/admin/bespoke/${r.id}`}>VIEW</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
