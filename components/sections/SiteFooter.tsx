import Link from "next/link";
import { PRODUCTS } from "@/lib/products";

/* Global site footer — giant watermark + link columns + status row.
   Columns are an addition over the prototype (same technical
   language); channel strings come from the ABOUT section. */
export function SiteFooter() {
  return (
    <footer>
      <div className="footer-mark" aria-hidden="true">
        NØXELIS
      </div>

      <div className="footer-cols">
        <div className="footer-col">
          <h6>INDEX</h6>
          <Link href="/system">SYSTEM</Link>
          <Link href="/collection">COLLECTION</Link>
          <Link href="/formula">FORMULA</Link>
          <Link href="/about">ABOUT</Link>
        </div>
        <div className="footer-col">
          <h6>SPECIMENS</h6>
          {PRODUCTS.map((p) => (
            <Link key={p.id} href={`/specimen/${p.id}`}>
              {p.code} {p.name}
            </Link>
          ))}
        </div>
        <div className="footer-col">
          <h6>TRANSMISSION</h6>
          <a href="mailto:lab@noxelis.parfums">LAB@NOXELIS.PARFUMS</a>
          <span>@NOXELIS.PARFUMS</span>
          <span>TRADE &amp; PRESS — DOSSIER ON REQUEST</span>
        </div>
      </div>

      <div className="footer-row">
        <span>© 2026 NØXELIS PARFUMS — ALL FORMULAS PROPRIETARY</span>
        <span>40.7128° N / 74.0060° W</span>
        <span>
          <i className="status-dot"></i>SYSTEM OPERATIONAL · OS v2.6 — BUILD
          NX-260702
        </span>
      </div>
    </footer>
  );
}
