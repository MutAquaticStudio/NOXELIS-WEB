"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav() {
  const pathname = usePathname();
  const isOrders = pathname.startsWith("/admin/orders");
  const isBespoke = pathname.startsWith("/admin/bespoke");
  const isProducts = !isOrders && !isBespoke;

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
      <Link href="/">← BACK TO SITE</Link>
    </nav>
  );
}
