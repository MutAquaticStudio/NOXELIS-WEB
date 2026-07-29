import { getOrderCounts, getOrdersForAdmin, ORDER_STATUSES, type OrderStatus } from "@/lib/orders-db";
import { money } from "@/lib/products";
import { transitionOrderStatusAction } from "../_actions/orders";

const NOTICES: Record<string, string> = {
  ORDER_MARKED_PAID: "ORDER MARKED PAID",
  ORDER_MARKED_SHIPPED: "ORDER MARKED SHIPPED",
  ORDER_MARKED_CANCELLED: "ORDER CANCELLED",
};

const ERRORS: Record<string, string> = {
  INVALID_ORDER_TRANSITION: "INVALID ORDER TRANSITION",
  ORDER_STATUS_CHANGED_BY_ANOTHER_SESSION: "ORDER STATUS CHANGED. REFRESH AND TRY AGAIN.",
};

const NEXT_STATUS: Record<OrderStatus, { value: OrderStatus; label: string }[]> = {
  PENDING: [
    { value: "PAID", label: "MARK PAID" },
    { value: "CANCELLED", label: "CANCEL" },
  ],
  PAID: [
    { value: "SHIPPED", label: "MARK SHIPPED" },
    { value: "CANCELLED", label: "CANCEL" },
  ],
  SHIPPED: [],
  CANCELLED: [],
};

type OrderSearch = { status?: string; notice?: string; error?: string };

function isOrderStatus(value: string | undefined): value is OrderStatus {
  return !!value && (ORDER_STATUSES as readonly string[]).includes(value);
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<OrderSearch> }) {
  const params = await searchParams;
  const status = isOrderStatus(params.status) ? params.status : undefined;
  const [orders, counts] = await Promise.all([getOrdersForAdmin(status), getOrderCounts()]);
  const notice = params.notice ? NOTICES[params.notice] : undefined;
  const error = params.error ? ERRORS[params.error] : undefined;

  return (
    <div className="admin-page">
      <div className="admin-head">
        <div>
          <p className="admin-kicker">FULFILMENT CONTROL</p>
          <h1>ORDERS</h1>
        </div>
      </div>

      {(notice || error) && <div className={error ? "admin-error" : "admin-notice"}>{error ?? notice}</div>}

      <div className="admin-summary admin-order-summary" aria-label="Order status summary">
        {ORDER_STATUSES.map((item) => (
          <div key={item}>
            <span>{item}</span>
            <b>{counts[item]}</b>
          </div>
        ))}
      </div>

      <form className="admin-filter" action="/admin/orders">
        <label>
          STATUS
          <select name="status" defaultValue={status ?? "all"}>
            <option value="all">ALL STATUSES</option>
            {ORDER_STATUSES.map((item) => (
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
        <table className="admin-table admin-orders-table">
          <thead>
            <tr>
              <th>ORDER</th>
              <th>RECEIVED</th>
              <th>CUSTOMER</th>
              <th>LINES</th>
              <th>TOTAL</th>
              <th>STATUS</th>
              <th>OPERATIONS</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="mono">{order.id}</td>
                <td className="mono admin-date">{order.createdAt}</td>
                <td>
                  <strong>{order.customer.name}</strong>
                  <span className="admin-subline">{order.customer.email}</span>
                  <details className="admin-order-details">
                    <summary>DELIVERY DATA</summary>
                    <p>{order.customer.phone || "NO PHONE"}</p>
                    <p>{order.customer.address}</p>
                    {order.customer.note && <p>NOTE: {order.customer.note}</p>}
                  </details>
                </td>
                <td className="mono">
                  {order.lines.length
                    ? order.lines.map((line) => `${line.id} x${line.qty}`).join(", ")
                    : "INVALID LINE DATA"}
                </td>
                <td className="mono">{money(order.subtotal)}</td>
                <td>
                  <span className={`admin-badge admin-order-badge ${order.status.toLocaleLowerCase()}`}>
                    {order.status}
                  </span>
                  <span className="admin-subline">{order.paymentMethod}</span>
                </td>
                <td className="admin-row-actions">
                  {NEXT_STATUS[order.status].map((next) => (
                    <form
                      key={next.value}
                      action={transitionOrderStatusAction.bind(null, order.id, order.status, next.value)}
                    >
                      <button type="submit" className="admin-link-btn">
                        {next.label}
                      </button>
                    </form>
                  ))}
                  {!NEXT_STATUS[order.status].length && <span className="admin-subline">NO FURTHER ACTION</span>}
                </td>
              </tr>
            ))}
            {!orders.length && (
              <tr>
                <td className="admin-empty" colSpan={7}>
                  NO ORDERS IN THIS STATUS
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
