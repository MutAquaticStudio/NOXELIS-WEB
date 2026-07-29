"use client";

import Link from "next/link";

const ITEMS = [
  { href: "/system", idx: "01", label: "SYSTEM" },
  { href: "/collection", idx: "02", label: "COLLECTION" },
  { href: "/formula", idx: "03", label: "FORMULA" },
  { href: "/archive", idx: "04", label: "ARCHIVE" },
  { href: "/bespoke", idx: "06", label: "BESPOKE" },
  { href: "/about", idx: "05", label: "ABOUT" },
];

export function MobileMenu({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="mmenu" id="mmenu">
      {ITEMS.map((it) => (
        <Link key={it.href} href={it.href} onClick={onNavigate}>
          <span>{it.idx}</span>
          {it.label}
        </Link>
      ))}
      <div className="mmenu-foot">SCENT, ENGINEERED.</div>
    </div>
  );
}
