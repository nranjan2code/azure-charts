import Link from "next/link";
import type { Meta } from "@/lib/types";
import { fullDate } from "@/lib/format";
import { PRIMARY_NAV, SECONDARY_NAV } from "@/lib/nav";
import { Logo } from "./Logo";

export function Footer({ meta }: { meta: Meta }) {
  const sources = Object.values(meta.sources || {});
  return (
    <footer className="mt-20 border-t border-line bg-surface/50">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1.2fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Logo className="h-6 w-6" />
            <span className="text-xs font-bold tracking-[0.14em] text-ink">AZURE CHARTS</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">
            A clarity-focused explorer for the Azure cloud. An open-source replica inspired by azurecharts.com,
            rebuilt with a live, refreshable open-data pipeline.
          </p>
          <p className="mt-3 text-[11px] text-faint">
            Not affiliated with Microsoft. Azure and Microsoft are trademarks of Microsoft Corporation.
          </p>
        </div>
        <nav aria-label="Footer">
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">Explore</div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-xs text-muted transition hover:text-ink">{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">Live data sources</div>
          <ul className="mt-3 space-y-1.5">
            {sources.map((s) => (
              <li key={s.snapshot} className="flex items-baseline justify-between gap-3 text-xs">
                <a href={s.url} target="_blank" rel="noreferrer" className="truncate text-muted transition hover:text-ink">{s.label}</a>
                <span className={`num shrink-0 text-[10px] ${s.status === "error" ? "text-bad" : s.status === "curated" ? "text-warn" : "text-faint"}`}>
                  {s.status === "error" ? "error" : s.count !== undefined ? s.count.toLocaleString() : "curated"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-faint">Snapshot: {fullDate(meta.generatedAt)}</p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-[11px] text-faint sm:px-6">
          <span>© {new Date().getFullYear()} Azure Charts replica · built for exploration</span>
          <span className="num">Next.js · open data · refreshable snapshots</span>
        </div>
      </div>
    </footer>
  );
}
