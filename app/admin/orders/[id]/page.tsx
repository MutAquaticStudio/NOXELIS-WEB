import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderById, resolveOrderLines, ORDER_STATUSES } from "@/lib/orders-db";
import { money } from "@/lib/products";
import { setOrderStatusAction } from "../../_actions/orders";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();
  const lines = await resolveOrderLines(order.lines);

  return (
    <div className="admin-page">
      <h1>ORDER — {order.id}</h1>

      <fieldset className="admin-fieldset">
        <span className="legend">STATUS</span>
        <form action={setOrderStatusAction.bind(null, order.id)} className="admin-status-row">
          <select key={order.status} name="status" defaultValue={order.status}>
            {ORDER_STATUSES.map((s) => (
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
        <span className="legend">CUSTOMER</span>
        <div className="admin-grid">
          <div className="admin-field">
            <label>NAME</label>
            <div className="admin-readonly">{order.customerName}</div>
          </div>
          <div className="admin-field">
            <label>EMAIL</label>
            <div className="admin-readonly">{order.customerEmail}</div>
          </div>
          <div className="admin-field">
            <label>PHONE</label>
            <div className="admin-readonly">{order.customerPhone || "—"}</div>
          </div>
          <div className="admin-field">
            <label>PLACED</label>
            <div className="admin-readonly mono">{order.createdAt}</div>
          </div>
        </div>
        <div className="admin-field">
          <label>SHIPPING ADDRESS</label>
          <div className="admin-readonly">{order.shippingAddress}</div>
        </div>
        {order.note && (
          <div className="admin-field">
            <label>NOTE</label>
            <div className="admin-readonly">{order.note}</div>
          </div>
        )}
      </fieldset>

      {order.isGift && (
        <fieldset className="admin-fieldset">
          <span className="legend">TRANSMISSION GIFT — recipient notified separately, not the buyer above</span>
          <div className="admin-field">
            <label>RECIPIENT EMAIL</label>
            <div className="admin-readonly">{order.giftRecipientEmail}</div>
          </div>
          <div className="admin-field">
            <label>MESSAGE — SEALED FOR THE RECIPIENT, NOT PRINTED ON THE ORDER</label>
            <div className="admin-readonly" style={{ whiteSpace: "pre-wrap" }}>
              {order.giftMessage}
            </div>
          </div>
          {order.giftUnlockToken && (
            <div className="admin-field">
              <label>UNLOCK LINK — resend this if the recipient says they never got it</label>
              <div className="admin-readonly mono">
                <Link href={`/unlock/${order.giftUnlockToken}`} target="_blank">
                  /unlock/{order.giftUnlockToken}
                </Link>
              </div>
            </div>
          )}
        </fieldset>
      )}

      <fieldset className="admin-fieldset">
        <span className="legend">LINES — {order.paymentMethod === "BANK_TRANSFER" ? "BANK TRANSFER" : "COD"}</span>
        <table className="admin-table">
          <thead>
            <tr>
              <th>CODE</th>
              <th>SPECIMEN</th>
              <th>QTY</th>
              <th>PRICE</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id}>
                <td className="mono">{l.code}</td>
                <td>{l.name}</td>
                <td className="mono">{l.qty}</td>
                <td className="mono">{money(l.price * l.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="admin-total-row">
          <span>SUBTOTAL</span>
          <b>{money(order.subtotalUsd)}</b>
        </div>
      </fieldset>
    </div>
  );
}
