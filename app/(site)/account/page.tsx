import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionCustomer } from "@/lib/auth";
import { getOrdersByEmail, resolveOrderLines } from "@/lib/orders-db";
import { getWearLogsForCustomer } from "@/lib/wear-log-db";
import { getCapsulesForCustomer } from "@/lib/memory-capsule-db";
import { money } from "@/lib/products";
import { WearLogForm } from "@/components/account/WearLogForm";

export default async function AccountPage() {
  const customer = await getSessionCustomer();
  if (!customer) redirect("/account/login");

  const orders = await getOrdersByEmail(customer.email);
  const wearLogs = await getWearLogsForCustomer(customer.id);
  const capsules = await getCapsulesForCustomer(customer.id);

  const ownedById = new Map<string, { id: string; code: string; name: string }>();
  for (const order of orders) {
    const lines = await resolveOrderLines(order.lines);
    for (const l of lines) ownedById.set(l.id, { id: l.id, code: l.code, name: l.name });
  }
  const ownedProducts = [...ownedById.values()];

  return (
    <section className="section" id="account">
      <div className="section-head reveal">
        <span className="sec-idx">04</span>
        <h2 className="sec-title">ACCOUNT</h2>
        <span className="sec-sub">{customer.email}</span>
      </div>

      <div className="reveal in">
        <form action="/account/logout" method="post" style={{ marginBottom: 40 }}>
          <button type="submit" className="admin-btn">
            SIGN OUT
          </button>
        </form>

        <div className="d-section-head" style={{ marginTop: 0 }}>
          <h3>ORDER HISTORY</h3>
        </div>
        {orders.length === 0 ? (
          <p className="admin-empty">NO ORDERS ON THIS EMAIL YET</p>
        ) : (
          <table className="admin-table" style={{ marginBottom: 50 }}>
            <thead>
              <tr>
                <th>ORDER</th>
                <th>DATE</th>
                <th>TOTAL</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="mono">{o.id}</td>
                  <td className="mono">{o.createdAt}</td>
                  <td className="mono">{money(o.subtotalUsd)}</td>
                  <td>
                    <span className={o.status === "PENDING" ? "admin-badge" : "admin-badge on"}>{o.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="d-section-head">
          <h3>WEAR LOG</h3>
          <span className="sec-sub mono" style={{ marginLeft: "auto" }}>
            SELF-REPORTED, FEEDS THE PUBLIC VARIANCE READOUT
          </span>
        </div>

        {ownedProducts.length === 0 ? (
          <p className="admin-empty">WEAR LOG OPENS ONCE AN ORDER ON THIS EMAIL IS ON RECORD</p>
        ) : (
          <>
            <WearLogForm ownedProducts={ownedProducts} />
            {wearLogs.length > 0 && (
              <ul className="changelog-list" style={{ marginTop: 30 }}>
                {wearLogs.map((w) => (
                  <li key={w.id}>
                    <div className="changelog-head mono">
                      <span className="changelog-version">{w.productId.toUpperCase()}</span>
                      <span className="changelog-date">{w.wornAt}</span>
                    </div>
                    <p>
                      {w.observedProjection != null && `PROJECTION ${w.observedProjection.toFixed(2)} `}
                      {w.observedLongevity != null && `LONGEVITY ${w.observedLongevity.toFixed(2)}`}
                      {w.note && ` — ${w.note}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {ownedProducts.length === 0 && (
          <p style={{ marginTop: 16 }}>
            <Link className="btn" href="/collection">
              EXPLORE COLLECTION
            </Link>
          </p>
        )}

        {capsules.length > 0 && (
          <>
            <div className="d-section-head">
              <h3>MEMORY CAPSULES</h3>
              <span className="sec-sub mono" style={{ marginLeft: "auto" }}>
                PLAYBACK
              </span>
            </div>
            <ul className="changelog-list">
              {capsules.map((c) => (
                <li key={c.id}>
                  <div className="changelog-head mono">
                    <span className="changelog-version">{c.productId.toUpperCase()}</span>
                    <span className="changelog-date">
                      {c.delivered ? `DELIVERED ${c.deliverAt}` : `SEALED UNTIL ${c.deliverAt}`}
                    </span>
                  </div>
                  <p>{c.delivered ? c.note : "— SEALED — this comes back to you on the date above —"}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
