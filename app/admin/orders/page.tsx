import Link from "next/link";
import { getOrders, getOrderStats, ORDER_STATUSES, type OrderStatus } from "@/lib/orders-db";
import { money } from "@/lib/products";

function asOrderStatus(v: string | undefined): OrderStatus | undefined {
  return ORDER_STATUSES.includes(v as OrderStatus) ? (v as OrderStatus) : undefined;
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const status = asOrderStatus(sp.status);
  const query = sp.q?.trim() || undefined;

  const [orders, stats] = await Promise.all([getOrders({ status, query }), getOrderStats()]);

  const exportHref = `/admin/orders/export?${new URLSearchParams({
    ...(status ? { status } : {}),
    ...(query ? { q: query } : {}),
  }).toString()}`;

  return (
    <div className="admin-page">
      <div className="admin-head">
        <h1>ORDERS</h1>
        <Link className="admin-btn" href={exportHref}>
          EXPORT CSV
        </Link>
      </div>

      <div className="admin-stats-row">
        <div className="admin-stat">
          <span className="admin-stat-label">TOTAL ORDERS</span>
          <span className="admin-stat-value">{stats.totalOrders}</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-label">REVENUE (EXCL. CANCELLED)</span>
          <span className="admin-stat-value">{money(stats.totalRevenue)}</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-label">PENDING</span>
          <span className="admin-stat-value">{stats.pendingCount}</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-label">TODAY</span>
          <span className="admin-stat-value">{stats.ordersToday}</span>
        </div>
      </div>

      <form className="admin-filter-row" method="get">
        <input type="text" name="q" defaultValue={query} placeholder="SEARCH ORDER ID / NAME / EMAIL" />
        <select name="status" defaultValue={status ?? ""}>
          <option value="">ALL STATUS</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="submit" className="admin-btn">
          FILTER
        </button>
        {(status || query) && (
          <Link href="/admin/orders" className="admin-filter-clear">
            CLEAR ×
          </Link>
        )}
      </form>

      {orders.length === 0 ? (
        <p className="admin-empty">NO ORDERS MATCH</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>ORDER</th>
              <th>DATE</th>
              <th>CUSTOMER</th>
              <th>TOTAL</th>
              <th>PAYMENT</th>
              <th>STATUS</th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="mono">{o.id}</td>
                <td className="mono">{o.createdAt}</td>
                <td>{o.customerName}</td>
                <td className="mono">{money(o.subtotalUsd)}</td>
                <td className="mono">{o.paymentMethod === "BANK_TRANSFER" ? "BANK" : "COD"}</td>
                <td>
                  <span className={o.status === "PENDING" ? "admin-badge" : "admin-badge on"}>{o.status}</span>
                </td>
                <td>{o.isGift && <span className="admin-badge on">GIFT</span>}</td>
                <td className="admin-row-actions">
                  <Link href={`/admin/orders/${o.id}`}>VIEW</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
