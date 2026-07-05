import type { Metadata } from "next";
import { Jost, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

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

/* Every route reads data fresh from D1 per request (no ISR) — force
   dynamic rendering site-wide rather than letting Next try to
   statically prerender pages that touch getCloudflareContext(). */
export const dynamic = "force-dynamic";

/* Bare shell only — the animated storefront chrome (WebGL background,
   nav, boot sequence, footer, cart) lives in app/(site)/layout.tsx so
   /admin can have its own minimal, non-animated chrome instead. Every
   route still shares this root for fonts/tokens. */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jost.variable} ${ibmPlexMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
