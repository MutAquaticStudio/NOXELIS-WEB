import { Hero } from "@/components/hero/Hero";
import { SystemSection } from "@/components/sections/SystemSection";
import { CollectionSection } from "@/components/sections/CollectionSection";
import { FormulaSection } from "@/components/sections/FormulaSection";
import { AboutSection } from "@/components/sections/AboutSection";

export default function Home() {
  return (
    <>
      <Hero />
      <SystemSection />
      <CollectionSection />
      <FormulaSection />
      <AboutSection />
    </>
  );
}
