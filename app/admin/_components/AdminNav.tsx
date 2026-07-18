"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav() {
  const pathname = usePathname();
  const isOrders = pathname.startsWith("/admin/orders");
  const isBespoke = pathname.startsWith("/admin/bespoke");
  const isJournal = pathname.startsWith("/admin/journal");
  const isTelemetry = pathname.startsWith("/admin/telemetry");
  const isProducts = !isOrders && !isBespoke && !isJournal && !isTelemetry;

  return (
    <nav className="admin-nav">
      <Link href="/admin" className={isProducts ? "on" : ""}>
        PRODUCTS
      </Link>
      <Link href="/admin/orders" className={isOrders ? "on" : ""}>
        ORDERS
      </Link>
      <Link href="/admin/bespoke" className={isBespoke ? "on" : ""}>
        BESPOKE
      </Link>
      <Link href="/admin/journal" className={isJournal ? "on" : ""}>
        JOURNAL
      </Link>
      <Link href="/admin/telemetry" className={isTelemetry ? "on" : ""}>
        TELEMETRY
      </Link>
      <Link href="/">← BACK TO SITE</Link>
    </nav>
  );
}
