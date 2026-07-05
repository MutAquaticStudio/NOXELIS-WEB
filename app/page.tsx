import { Hero } from "@/components/hero/Hero";
import { SystemSection } from "@/components/sections/SystemSection";
import { ArchiveSection } from "@/components/sections/ArchiveSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { SiteFooter } from "@/components/sections/SiteFooter";

export default function Home() {
  return (
    <>
      <Hero />
      <SystemSection />
      {/* 02 COLLECTION and 03 FORMULA land in Phase 3 — anchors kept
          so nav links resolve instead of silently no-oping. */}
      <div id="collection" />
      <div id="formula" />
      <ArchiveSection />
      <AboutSection />
      <SiteFooter />
    </>
  );
}
