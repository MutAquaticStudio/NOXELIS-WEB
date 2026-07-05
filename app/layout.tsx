import type { Metadata } from "next";
import { Jost, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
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

const jost = Jost({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  fallback: ["Futura", "Century Gothic", "Avenir Next", "Helvetica Neue", "Arial", "sans-serif"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  fallback: ["ui-monospace", "SF Mono", "Cascadia Mono", "Menlo", "Consolas", "monospace"],
});

export const metadata: Metadata = {
  title: "NØXELIS PARFUMS — Scent, Engineered.",
  description:
    "An olfactive operating system. Niche experimental perfumery — skin as system, formula in motion.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jost.variable} ${ibmPlexMono.variable}`}>
      <body>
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
      </body>
    </html>
  );
}
