import Link from "next/link";
import { getAllOrders } from "@/lib/orders-db";
import { money } from "@/lib/products";

export default async function AdminOrdersPage() {
  const orders = await getAllOrders();

  return (
    <div className="admin-page">
      <div className="admin-head">
        <h1>ORDERS</h1>
      </div>
      {orders.length === 0 ? (
        <p className="admin-empty">NO ORDERS LOGGED YET</p>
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
