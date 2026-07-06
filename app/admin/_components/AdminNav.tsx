"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav() {
  const pathname = usePathname();
  const isOrders = pathname.startsWith("/admin/orders");

  return (
    <nav className="admin-nav">
      <Link href="/admin" className={isOrders ? "" : "on"}>
        PRODUCTS
      </Link>
      <Link href="/admin/orders" className={isOrders ? "on" : ""}>
        ORDERS
      </Link>
      <Link href="/">← BACK TO SITE</Link>
    </nav>
  );
}
