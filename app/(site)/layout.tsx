import { AtmosphereFX } from "@/components/chrome/AtmosphereFX";
import { TechFrame } from "@/components/chrome/TechFrame";
import { FlickInit } from "@/components/chrome/FlickInit";
import { RevealInit } from "@/components/chrome/RevealInit";
import { NavShell } from "@/components/nav/NavShell";
import { BootSequence } from "@/components/BootSequence";
import { OlfactiveSystem } from "@/components/gl/OlfactiveSystem";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Toast } from "@/components/cart/Toast";
import { SiteFooter } from "@/components/sections/SiteFooter";

/* The public storefront's chrome — everything that made this feel
   like an "olfactive operating system" in Phases 1-4. Scoped to the
   (site) route group so /admin can stay a plain utility screen. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OlfactiveSystem />
      <AtmosphereFX />
      <TechFrame />
      <BootSequence />
      <NavShell />
      <main id="top">{children}</main>
      <SiteFooter />
      <CartDrawer />
      <Toast />
      <FlickInit />
      <RevealInit />
    </>
  );
}
