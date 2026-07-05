import { Hero } from "@/components/hero/Hero";
import { SystemSection } from "@/components/sections/SystemSection";
import { CollectionSection } from "@/components/sections/CollectionSection";
import { FormulaSection } from "@/components/sections/FormulaSection";
import { ArchiveSection } from "@/components/sections/ArchiveSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { SiteFooter } from "@/components/sections/SiteFooter";

export default function Home() {
  return (
    <>
      <Hero />
      <SystemSection />
      <CollectionSection />
      <FormulaSection />
      <ArchiveSection />
      <AboutSection />
      <SiteFooter />
    </>
  );
}
