import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BookOpen, Boxes, Clock, Compass, GraduationCap, LayoutGrid,
  Globe2, Newspaper, Radar, RefreshCw, Sparkles, TrendingUp, Waypoints, Zap,
} from "lucide-react";
import { getLearning, getMeta, getPrices, getRegions, getUpdates } from "@/lib/data";
import { activityMatrix, countBy, familySummary, presence, updateKind, updateStats, weekly } from "@/lib/analytics";
import { compact, fullDate, num, shortDate } from "@/lib/format";
import { Badge, Card, SectionHeader, Stat } from "@/components/ui";
import { BarList, Donut, Sparkline } from "@/components/charts/Simple";
import { Heatmap } from "@/components/charts/Heatmap";
import { Ticker } from "@/components/shell/Ticker";

export const revalidate = 300;

const KIND_TONE = {
  launched: "good",
  preview: "accent",
  retirement: "bad",
  development: "warn",
  update: "default",
} as const;

const KIND_DOT: Record<string, string> = {
  launched: "bg-good",
  preview: "bg-accent",
  retirement: "bg-bad",
  development: "bg-warn",
  update: "bg-faint",
};

export default function HomePage() {
  const { items } = getUpdates();
  const prices = getPrices();
  const { regions } = getRegions();
  const learning = getLearning();
  const meta = getMeta();

  const stats = updateStats(items);
  const weeks = weekly(items, 12);
  const matrix = activityMatrix(items, 8, 7);
  const families = familySummary(prices).slice(0, 6);
  const pres = presence(prices, regions.filter((r) => r.kind === "public"));
  const latest = items.slice(0, 6);

  const explore = [
    { href: "/updates", icon: Newspaper, title: "Signals", desc: "Every Azure announcement, preview and retirement in one feed.", meta: `${num(stats.total)} updates` },
    { href: "/overview", icon: Boxes, title: "Services", desc: "The service directory with real price ranges and reach.", meta: `${num(prices.services.length)} services` },
    { href: "/heatmap", icon: LayoutGrid, title: "Heat Maps", desc: "Activity over time and regional reach, as dense heat maps.", meta: "2 lenses · 4 scopes" },
    { href: "/atlas", icon: Waypoints, title: "Atlas", desc: "Cross-linked intelligence: what goes with a service, what a region offers.", meta: "service ↔ region" },
    { href: "/lifecycle", icon: Clock, title: "Lifecycle", desc: "Preview, GA and retirement boards with forward timelines.", meta: `${num(stats.kinds.preview || 0)} in preview` },
    { href: "/regions", icon: Globe2, title: "Regions", desc: "Geographies, pairings, availability zones and presence.", meta: `${num(regions.length)} regions` },
    { href: "/learning", icon: GraduationCap, title: "Learning", desc: "Modules, paths, certifications and exams filtered for Azure.", meta: `${num(learning.modules.length)} modules` },
    { href: "/solutions", icon: Compass, title: "Solutions", desc: "Architecture references and quickstart template families.", meta: "Arch + templates" },
    { href: "/perspectives", icon: Radar, title: "Perspectives", desc: "Affinity, compliance and versatility maps derived from signals.", meta: "3 maps" },
  ];

  const secondary = [
    { href: "/presence", label: "Presence" },
    { href: "/sla", label: "SLA" },
    { href: "/macro", label: "MacroState" },
    { href: "/quiz", label: "Quiz" },
    { href: "/about", label: "About" },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6 sm:pt-8">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
        <div className="animate-drift pointer-events-none absolute -right-40 -top-40 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_28%,transparent),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-56 left-1/3 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent-2)_18%,transparent),transparent_65%)]" />

        <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:gap-8 lg:p-12">
          <div className="flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-bg/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-pulse-dot absolute h-full w-full rounded-full bg-good" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-good" />
              </span>
              Live mode · cloud scan on
            </div>
            <h1 className="mt-5 text-4xl font-bold leading-[1.02] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              The Azure cloud,
              <br />
              made <span className="glow-text">legible</span>.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
              A clarity-focused explorer for Microsoft Azure - services, regions, updates,
              lifecycle, learning and architecture, rendered as dense, readable charts from
              live public data.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link href="/overview" className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink shadow-sm transition hover:opacity-90">
                Explore services <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/updates" className="inline-flex items-center gap-2 rounded-xl border border-line bg-bg/60 px-4 py-2.5 text-sm font-medium text-ink transition hover:border-line-strong">
                Latest signals
              </Link>
              <Link href="/heatmap" className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-muted transition hover:text-ink">
                Heat maps <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-5">
              {[
                { k: "Updates tracked", v: compact(stats.total) },
                { k: "Services priced", v: compact(prices.services.length) },
                { k: "Regions mapped", v: compact(regions.length) },
              ].map((s) => (
                <div key={s.k}>
                  <dd className="num text-xl font-semibold text-ink">{s.v}</dd>
                  <dt className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-faint">{s.k}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* pulse panel */}
          <div className="card flex flex-col gap-4 self-center p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                <Zap className="h-3.5 w-3.5 text-accent" /> Cloud pulse
              </div>
              <Badge tone="good">live</Badge>
            </div>
            <div>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="num text-3xl font-semibold leading-none text-ink">{weeks.at(-1)?.count ?? 0}</div>
                  <div className="mt-1 text-[11px] text-muted">updates this week</div>
                </div>
                <Sparkline values={weeks.map((w) => w.count)} width={150} height={40} className="h-10 w-[46%]" />
              </div>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-faint">
                <span>Product activity · 8 weeks</span>
                <span className="num normal-case tracking-normal">hover cells</span>
              </div>
              <Heatmap
                rows={matrix.rows.map((r) => ({ label: r.label, values: r.values }))}
                cols={matrix.cols.map((c) => shortDate(c))}
                cellHeight={16}
                labelWidth={128}
                legendLabel="updates"
              />
            </div>
            <div className="flex items-center justify-between border-t border-line pt-3 text-[10px] text-faint">
              <span className="inline-flex items-center gap-1.5"><RefreshCw className="h-3 w-3" /> snapshot {shortDate(meta.generatedAt)}</span>
              <Link href="/updates" className="inline-flex items-center gap-1 text-accent hover:underline">full feed <ArrowRight className="h-3 w-3" /></Link>
            </div>
          </div>
        </div>
        <Ticker items={items} />
      </section>

      {/* ── Explore ─────────────────────────────────────────── */}
      <section className="mt-12">
        <SectionHeader
          eyebrow="Chart flows"
          title="Explore the cloud"
          desc="Eight lenses over the same live snapshots - each one dense, searchable and cross-linked."
          action={
            <div className="flex flex-wrap gap-1.5">
              {secondary.map((s) => (
                <Link key={s.href} href={s.href} className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted transition hover:border-line-strong hover:text-ink">
                  {s.label}
                </Link>
              ))}
            </div>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {explore.map((e) => (
            <Link key={e.href} href={e.href} className="card group relative overflow-hidden p-4 transition hover:border-line-strong">
              <div className="absolute -right-10 -top-10 h-24 w-24 rounded-full bg-accent/5 transition group-hover:bg-accent/10" />
              <div className="flex items-start justify-between">
                <div className="rounded-lg border border-line bg-surface-2 p-2 text-accent">
                  <e.icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-faint transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">{e.title}</h3>
                <span className="num shrink-0 text-[10px] text-faint">{e.meta}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">{e.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Signals + side panels ──────────────────────────── */}
      <section className="mt-12 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionHeader
            eyebrow="Line by line"
            title="Latest signals"
            desc={`${stats.total} updates across ${stats.spanDays} days of Microsoft's public feed - ${stats.perDay}/day.`}
            action={<Link href="/updates" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">All updates <ArrowRight className="h-3 w-3" /></Link>}
          />
          <Card className="divide-y divide-line overflow-hidden">
            {latest.map((u) => {
              const kind = updateKind(u);
              return (
                <a key={u.id} href={u.link} target="_blank" rel="noreferrer" className="group flex gap-3 p-4 transition hover:bg-surface-2/60">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${KIND_DOT[kind]}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-faint">
                      <span>{shortDate(u.date)}</span>
                      <span className="text-line-strong">·</span>
                      <span>{u.status}</span>
                      {u.products[0] && <span className="truncate text-muted">· {u.products[0]}</span>}
                    </span>
                    <span className="mt-1 block truncate text-sm font-medium text-ink group-hover:underline">{u.title}</span>
                  </span>
                </a>
              );
            })}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <div>
            <SectionHeader eyebrow="Momentum" title="Busiest products" desc="Updates per product in the current feed window." />
            <Card className="p-4">
              <BarList items={stats.byProduct.slice(0, 7).map((p) => ({ label: p.label, value: p.count }))} />
            </Card>
          </div>
          <div>
            <SectionHeader eyebrow="Composition" title="Service families" desc="Priced services by Azure family." />
            <Card className="p-4">
              <Donut segments={families.map((f) => ({ label: f.label, value: f.count }))} center={{ value: String(prices.services.length), label: "services" }} size={132} thickness={14} />
            </Card>
          </div>
        </div>
      </section>

      {/* ── Where the cloud is ─────────────────────────────── */}
      <section className="mt-12 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionHeader
            eyebrow="Geo scope"
            title="Where the cloud is"
            desc="Priced service presence per region, sampled from the Azure Retail Prices API."
            action={<Link href="/regions" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">Regions <ArrowRight className="h-3 w-3" /></Link>}
          />
          <Card className="p-4">
            <BarList items={pres.official.slice(0, 9).map((r) => ({ label: r.name, value: r.services, hint: r.geography }))} />
          </Card>
        </div>
        <div>
          <SectionHeader eyebrow="Data pulse" title="Freshness" desc="Every number here comes from a snapshot you can refresh." />
          <Card className="flex flex-col gap-4 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-good/30 bg-good/10 text-good"><RefreshCw className="h-4 w-4" /></span>
              <div>
                <div className="text-xs font-medium text-ink">Refreshable snapshots</div>
                <div className="text-[10px] text-muted">{Object.keys(meta.sources).length} public sources · last sync {fullDate(meta.generatedAt)}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Learning" value={compact(learning.modules.length)} sub="Azure modules" icon={<BookOpen className="h-3.5 w-3.5" />} />
              <Stat label="Paths" value={compact(learning.paths.length)} sub="guided paths" icon={<GraduationCap className="h-3.5 w-3.5" />} />
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              Run <code className="num rounded bg-surface-2 px-1 py-0.5 text-[10px] text-ink">npm run refresh</code> or POST to{" "}
              <code className="num rounded bg-surface-2 px-1 py-0.5 text-[10px] text-ink">/api/refresh</code> to pull the latest from Microsoft&apos;s endpoints.
            </p>
            <Link href="/about" className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline">How the pipeline works <ArrowRight className="h-3 w-3" /></Link>
          </Card>
        </div>
      </section>

      {/* ── Macro strip ────────────────────────────────────── */}
      <section className="mt-12 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-surface to-surface-2 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-lg">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent"><Sparkles className="h-3.5 w-3.5" /> MacroState</div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">The whole cloud in one glance.</h2>
            <p className="mt-1 text-sm text-muted">Aggregated signals across services, regions, updates and learning - a continuously re-scanned state of the Azure universe.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Updates", value: compact(items.length) },
              { label: "Services", value: compact(prices.services.length) },
              { label: "Regions", value: compact(regions.length) },
              { label: "Modules", value: compact(learning.modules.length) },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-line bg-bg/50 px-4 py-3">
                <div className="num text-lg font-semibold text-ink">{s.value}</div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-faint">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[11px] text-faint">
          <span className="inline-flex items-center gap-1.5"><TrendingUp className="h-3 w-3 text-good" /> {stats.kinds.launched || 0} launches · {stats.kinds.preview || 0} previews · {stats.kinds.retirement || 0} retirements in the window</span>
          <Link href="/macro" className="inline-flex items-center gap-1 text-accent hover:underline">Open MacroState <ArrowRight className="h-3 w-3" /></Link>
        </div>
      </section>
    </div>
  );
}
