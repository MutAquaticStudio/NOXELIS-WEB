import type { Metadata } from "next";
import { ArchiveSection } from "@/components/sections/ArchiveSection";

export const metadata: Metadata = {
  title: "ARCHIVE — NØXELIS PARFUMS",
  description: "Archive transmissions from the NØXELIS olfactive laboratory.",
};

export default function ArchivePage() {
  return <ArchiveSection />;
}
