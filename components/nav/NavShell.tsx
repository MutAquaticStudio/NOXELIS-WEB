"use client";

import { useCallback, useEffect, useState } from "react";
import { Nav } from "./Nav";
import { MobileMenu } from "./MobileMenu";

/** Owns the menu-open boolean shared by Nav's burger and the
 *  mobile menu overlay. Mirrors the prototype's body.menu-open
 *  class so the ported CSS (burger cross, overlay stagger) applies. */
export function NavShell() {
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleMenu = useCallback((force?: boolean) => {
    setMenuOpen((open) => (force === undefined ? !open : force));
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Nav menuOpen={menuOpen} onToggleMenu={toggleMenu} />
      <MobileMenu onNavigate={() => toggleMenu(false)} />
    </>
  );
}
