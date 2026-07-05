"use client";

import { useEffect, useState } from "react";

const LINKS = [
  { href: "#system", label: "SYSTEM" },
  { href: "#collection", label: "COLLECTION" },
  { href: "#formula", label: "FORMULA" },
  { href: "#about", label: "ABOUT" },
];

export function Nav({
  menuOpen,
  onToggleMenu,
}: {
  menuOpen: boolean;
  onToggleMenu: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={scrolled ? "nav scrolled" : "nav"} id="nav">
      <a className="nav-brand" href="#top">
        NØXELIS<em>OS v2.6</em>
      </a>
      <nav className="nav-links" aria-label="Primary">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label}
          </a>
        ))}
        {/* Cart count is a placeholder until Phase 4 wires useCart */}
        <button className="nav-cart" aria-label="Open cart">
          CART <b>0</b>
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
