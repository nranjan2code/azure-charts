import type { Metadata } from "next";
import { ExternalLink, RefreshCw, ServerCog, Sparkles } from "lucide-react";
import { getMeta } from "@/lib/data";
import { fullDate } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "About", description: "What this project is, where its data comes from, and how the refresh pipeline keeps it current." };
export const revalidate = 300;

const TREE = `azure-charts/
├─ app/               # routes (Next.js App Router)
│  ├─ updates/        #   signals feed
│  ├─ overview/       #   service directory
│  ├─ heatmap/        #   activity + reach heat maps
│  ├─ atlas/          #   cross-linked service ↔ region explorer
│  ├─ lifecycle/      #   previews / GA / retirements
│  ├─ regions/        #   geographies + region compare
│  ├─ presence/       #   service × region dot matrix
│  ├─ learning/       #   Learn catalog explorer
│  ├─ solutions/      #   architectures + templates
│  ├─ perspectives/   #   affinity / compliance / versatility
│  ├─ sla/  macro/  quiz/
│  └─ api/refresh/    #   POST to re-pull every source
├─ components/        # shell, ui kit, charts, explorer kit
├─ lib/               # data access, analytics, types
├─ scripts/refresh.mjs# the data pipeline
└─ data/              # JSON snapshots (+ curated/sla.json)`;

export default function AboutPage() {
  const meta = getMeta();
  const sources = Object.entries(meta.sources);
  return (
    <>
      <PageHeader
        eyebrow="About this project"
        title="What is Azure Charts?"
        desc="A clarity-focused experience for Azure cloud exploration - an open replica of azurecharts.com built around live, refreshable public data."
      />
      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card className="space-y-3 p-5 text-[13px] leading-relaxed text-muted">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink"><Sparkles className="h-4 w-4 text-accent" /> The idea</div>
            <p>
              Azure Charts turns the sprawling Azure cloud into legible charts: what changed, where it runs, what it costs,
              what is coming, what is leaving, and how to learn it. This replica keeps that spirit and rebuilds it as a
              self-hosted app you can point at real Microsoft endpoints and refresh on your own schedule.
            </p>
            <p>
              Sections mirror the original: Signals, Services Overview, Heat Maps, Lifecycle, Regions &amp; Presence,
              Solutions &amp; Templates, Learning, Perspectives, SLA and a MacroState summary - plus a quiz for fun.
            </p>
          </Card>

          <Card className="space-y-3 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink"><RefreshCw className="h-4 w-4 text-accent" /> Keeping it up to date</div>
            <p className="text-[13px] leading-relaxed text-muted">
              Every view reads from JSON snapshots in <code className="num rounded bg-surface-2 px-1 text-[11px] text-ink">data/</code>.
              The pipeline pulls from Microsoft&apos;s public endpoints, normalizes the payloads, and writes new snapshots atomically.
              Pages revalidate every 5 minutes, so a refresh becomes visible without a redeploy.
            </p>
            <pre className="overflow-x-auto rounded-xl border border-line bg-surface-2 p-3 text-[11px] leading-relaxed text-ink">{`# pull everything
npm run refresh

# or only some sources
node scripts/refresh.mjs --only=updates,status
node scripts/refresh.mjs --only=prices --price-pages=60

# or from the running app
curl -X POST http://localhost:3000/api/refresh
curl -X POST http://localhost:3000/api/refresh?only=updates`}</pre>
            <p className="text-[12px] leading-relaxed text-muted">
              Schedule it with cron (<code className="num text-[11px]">0 */6 * * * cd /path/to/app &amp;&amp; npm run refresh</code>),
              a CI job, or any task runner. In production, set <code className="num text-[11px]">REFRESH_TOKEN</code> to protect the
              refresh endpoint.
            </p>
          </Card>

          <Card className="space-y-2 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink"><ServerCog className="h-4 w-4 text-accent" /> Stack &amp; layout</div>
            <p className="text-[13px] leading-relaxed text-muted">Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · hand-rolled SVG charts · zero chart dependencies. Data is fetched with plain Node, no SDKs.</p>
            <pre className="overflow-x-auto rounded-xl border border-line bg-surface-2 p-3 text-[11px] leading-relaxed text-ink">{TREE}</pre>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Source ledger</div>
              <Badge tone="good">live</Badge>
            </div>
            <ul className="divide-y divide-line">
              {sources.map(([id, s]) => (
                <li key={id} className="py-2">
                  <div className="flex items-center justify-between gap-2">
                    <a href={s.url} target="_blank" rel="noreferrer" className="group inline-flex min-w-0 items-center gap-1 text-[11px] font-medium text-ink">
                      <span className="truncate">{s.label}</span>
                      <ExternalLink className="h-2.5 w-2.5 shrink-0 text-faint group-hover:text-accent" />
                    </a>
                    <Badge tone={s.status === "error" ? "bad" : s.status === "curated" ? "warn" : "good"}>{s.status}</Badge>
                  </div>
                  <div className="num mt-0.5 flex items-center justify-between text-[10px] text-faint">
                    <span>{s.count !== undefined ? `${s.count.toLocaleString()} records` : "hand-maintained"}</span>
                    <span>{s.fetchedAt ? s.fetchedAt.slice(0, 10) : "—"}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 border-t border-line pt-2 text-[10px] text-faint">Snapshot generated {fullDate(meta.generatedAt)}</p>
          </Card>

          <Card className="p-4 text-[11px] leading-relaxed text-muted">
            <div className="mb-1 font-semibold text-ink">Credits &amp; disclaimer</div>
            <p>Inspired by <a className="text-accent hover:underline" href="https://azurecharts.com" target="_blank" rel="noreferrer">azurecharts.com</a> by Aleksei Polkovnikov. This is an independent, unaffiliated replica for learning and exploration.</p>
            <p className="mt-2">Not affiliated with Microsoft. Azure, Microsoft Learn and related marks belong to Microsoft Corporation. Prices and SLAs are indicative - verify in official sources.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
