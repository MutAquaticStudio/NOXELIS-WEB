"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart, useCartUI, cartCount } from "@/lib/cart";

const LINKS = [
  { href: "/system", label: "SYSTEM" },
  { href: "/collection", label: "COLLECTION" },
  { href: "/formula", label: "FORMULA" },
  { href: "/calibration", label: "CALIBRATION" },
  { href: "/archive", label: "ARCHIVE" },
  { href: "/about", label: "ABOUT" },
  { href: "/account", label: "ACCOUNT" },
];

export function Nav({
  menuOpen,
  onToggleMenu,
}: {
  menuOpen: boolean;
  onToggleMenu: () => void;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const count = useCart((s) => cartCount(s.lines));
  const openCart = useCartUI((s) => s.openCart);
  const [pulse, setPulse] = useState(false);
  const prevCount = useRef(count);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  /* pulse the counter when something is added (count increases) */
  useEffect(() => {
    if (count > prevCount.current) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 500);
      prevCount.current = count;
      return () => clearTimeout(t);
    }
    prevCount.current = count;
  }, [count]);

  return (
    <header className={scrolled ? "nav scrolled" : "nav"} id="nav">
      <Link className="nav-brand" href="/">
        NØXELIS<em>OS v2.6</em>
      </Link>
      <nav className="nav-links" aria-label="Primary">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={pathname === l.href ? "active" : undefined}
            aria-current={pathname === l.href ? "page" : undefined}
          >
            {l.label}
          </Link>
        ))}
        <button
          className={pulse ? "nav-cart pulse" : "nav-cart"}
          aria-label="Open cart"
          onClick={openCart}
        >
          CART <b>{count}</b>
        </button>
        <button
          className="nav-burger"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
        >
          <i></i>
          <i></i>
        </button>
      </nav>
    </header>
  );
}
