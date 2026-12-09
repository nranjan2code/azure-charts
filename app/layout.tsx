import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/shell/Header";
import { Footer } from "@/components/shell/Footer";
import { getMeta, getPrices, getRegions } from "@/lib/data";
import { ALL_NAV } from "@/lib/nav";
import { fullDate } from "@/lib/format";
import type { PaletteEntry } from "@/components/shell/CommandPalette";

export const metadata: Metadata = {
  title: { default: "Azure Charts · Live Azure cloud explorer", template: "%s · Azure Charts" },
  description:
    "A live, clarity-focused explorer for the Azure cloud: services, regions, updates, lifecycle, learning and more - an open replica of azurecharts.com.",
  applicationName: "Azure Charts",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#04070d" },
  ],
};

const THEME_SCRIPT = `try{var t=localStorage.getItem('ac-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const meta = getMeta();
  const prices = getPrices();
  const regions = getRegions();
  const entries: PaletteEntry[] = [
    ...ALL_NAV.map((n) => ({ title: n.label, href: n.href, group: "Views", meta: "view" })),
    ...prices.services.map((s) => ({ title: s.name, href: `/overview?q=${encodeURIComponent(s.name)}`, group: "Services", meta: s.family })),
    ...regions.regions.map((r) => ({ title: r.name, href: `/regions?q=${encodeURIComponent(r.name)}`, group: "Regions", meta: r.geography })),
  ];

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:text-accent-ink"
        >
          Skip to content
        </a>
        <Header entries={entries} refreshedAt={fullDate(meta.generatedAt)} />
        <main id="main">{children}</main>
        <Footer meta={meta} />
      </body>
    </html>
  );
}
