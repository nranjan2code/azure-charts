"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ALL_NAV, PRIMARY_NAV, SECONDARY_NAV } from "@/lib/nav";
import { CommandPalette, type PaletteEntry } from "./CommandPalette";
import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "./Logo";

export function Header({ entries, refreshedAt }: { entries: PaletteEntry[]; refreshedAt: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <header className={`sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl transition-shadow ${scrolled ? "shadow-sm" : ""}`}>
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="Azure Charts home">
            <Logo className="h-7 w-7 transition-transform group-hover:rotate-6" />
            <span className="flex flex-col leading-none">
              <span className="text-[13px] font-bold tracking-[0.14em] text-ink">AZURE CHARTS</span>
              <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.22em] text-faint">Live cloud explorer</span>
            </span>
          </Link>

          <nav className="mx-auto hidden items-center gap-0.5 xl:flex" aria-label="Primary">
            {PRIMARY_NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${isActive(n.href) ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 xl:ml-0">
            <Link
              href="/updates"
              className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-muted transition hover:border-line-strong hover:text-ink sm:flex"
              title={`Data refreshed ${refreshedAt}`}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-pulse-dot absolute inline-flex h-full w-full rounded-full bg-good" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-good" />
              </span>
              LIVE
            </Link>
            <CommandPalette entries={entries} />
            <ThemeToggle />
            <button
              onClick={() => setOpen((o) => !o)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink xl:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-line bg-bg xl:hidden">
            <div className="mx-auto grid max-w-[1400px] gap-1 px-4 py-4 sm:grid-cols-2 sm:px-6">
              {ALL_NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`rounded-lg px-3 py-2.5 text-sm transition ${isActive(n.href) ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
                >
                  <span className="block font-medium">{n.label}</span>
                  {n.desc && <span className="mt-0.5 block text-[11px] text-faint">{n.desc}</span>}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
