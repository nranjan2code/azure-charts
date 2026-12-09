import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Boxes, Globe2, GraduationCap, Layers, RefreshCw, Sparkles } from "lucide-react";
import { getLearning, getMeta, getPrices, getRegions, getSla, getSolutions, getTemplates, getUpdates } from "@/lib/data";
import { countBy, familySummary, presence, updateStats, weekly } from "@/lib/analytics";
import { compact, fullDate, num } from "@/lib/format";
import { Badge, Card, PageHeader, SectionHeader, Stat } from "@/components/ui";
import { BarList, Donut, Sparkline } from "@/components/charts/Simple";

export const metadata: Metadata = { title: "MacroState", description: "Aggregate state of the Azure cloud across every dataset in the app." };
export const revalidate = 300;

export default function MacroPage() {
  const { items } = getUpdates();
  const prices = getPrices();
  const { regions } = getRegions();
  const learning = getLearning();
  const sla = getSla();
  const solutions = getSolutions();
  const templates = getTemplates();
  const meta = getMeta();

  const stats = updateStats(items);
  const weeks = weekly(items, 12);
  const families = familySummary(prices);
  const pres = presence(prices, regions);
  const geos = countBy(regions, (r) => r.geography);
  const kindSegments = ["launched", "preview", "development", "retirement", "update"]
    .map((k) => ({ label: k, value: stats.kinds[k] || 0 }))
    .filter((s) => s.value > 0);
  const levels = countBy(learning.modules, (m) => m.levels || "unspecified");

  return (
    <>
      <PageHeader
        eyebrow="Overview · Specialized"
        title="Cloud MacroState"
        desc="The whole explorer collapsed into one state vector: every dataset, every aggregate, continuously re-scanned from public Azure sources."
      />
      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-7">
          <Stat label="Updates" value={compact(items.length)} sub="signal feed" icon={<Activity className="h-3.5 w-3.5" />} />
          <Stat label="Services" value={compact(prices.services.length)} sub="priced meters" icon={<Boxes className="h-3.5 w-3.5" />} />
          <Stat label="Regions" value={compact(regions.length)} sub={`${geos.length} geographies`} icon={<Globe2 className="h-3.5 w-3.5" />} />
          <Stat label="Modules" value={compact(learning.modules.length)} sub="Azure learning" icon={<GraduationCap className="h-3.5 w-3.5" />} />
          <Stat label="Paths" value={compact(learning.paths.length)} sub={`${learning.certifications.length} certs`} icon={<Layers className="h-3.5 w-3.5" />} />
          <Stat label="Arch refs" value={compact(solutions.items.length)} sub={`${templates.groups.reduce((n, g) => n + g.templates.length, 0)} templates`} icon={<Sparkles className="h-3.5 w-3.5" />} />
          <Stat label="SLA entries" value={compact(sla.services.length)} sub="curated" icon={<RefreshCw className="h-3.5 w-3.5" />} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Update cadence</div>
              <Badge>{stats.perDay}/day</Badge>
            </div>
            <Sparkline values={weeks.map((w) => w.count)} width={300} height={64} className="h-16 w-full" />
            <div className="mt-3 border-t border-line pt-3">
              <Donut segments={kindSegments} size={120} thickness={12} center={{ value: String(items.length), label: "updates" }} />
            </div>
          </Card>
          <Card className="p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Cloud composition</div>
            <BarList items={families.slice(0, 9).map((f) => ({ label: f.label, value: f.count, hint: `${f.regions} regions` }))} />
          </Card>
          <Card className="p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Geography</div>
            <BarList items={geos.slice(0, 9).map((g) => ({ label: g.label, value: g.count }))} />
            <div className="mt-3 border-t border-line pt-3 text-[11px] text-muted">
              {pres.matched} of {regions.length} regions have sampled priced services.
            </div>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Learning mix</div>
            <Donut segments={levels.map((l) => ({ label: l.label, value: l.count }))} size={130} thickness={13} center={{ value: String(learning.modules.length), label: "modules" }} />
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
              {[{ k: "Roles", v: new Set(learning.modules.flatMap((m) => m.roles || [])).size }, { k: "Products", v: new Set(learning.modules.flatMap((m) => m.products || [])).size }, { k: "Hours", v: Math.round(learning.modules.reduce((n, m) => n + (m.minutes || 0), 0) / 60) }].map((x) => (
                <div key={x.k}><div className="num text-sm font-semibold text-ink">{x.v}</div><div className="text-[9px] uppercase tracking-wider text-faint">{x.k}</div></div>
              ))}
            </div>
          </Card>

          <Card className="p-4 lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Source ledger</div>
              <span className="num text-[10px] text-faint">snapshot {fullDate(meta.generatedAt)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-wider text-faint">
                  <tr><th className="py-1 pr-3">Source</th><th className="py-1 pr-3">Records</th><th className="py-1 pr-3">Fetched</th><th className="py-1">State</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {Object.entries(meta.sources).map(([id, s]) => (
                    <tr key={id}>
                      <td className="py-1.5 pr-3"><a href={s.url} target="_blank" rel="noreferrer" className="text-ink hover:underline">{s.label}</a></td>
                      <td className="num py-1.5 pr-3 text-muted">{s.count !== undefined ? num(s.count) : "curated"}</td>
                      <td className="num py-1.5 pr-3 text-faint">{s.fetchedAt ? s.fetchedAt.slice(0, 16).replace("T", " ") : "—"}</td>
                      <td className="py-1.5"><Badge tone={s.status === "error" ? "bad" : s.status === "curated" ? "warn" : "good"}>{s.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <section>
          <SectionHeader eyebrow="Signals" title="What the state says" desc="A few sentences generated from the aggregates above - no model, just arithmetic." />
          <Card className="grid gap-3 p-4 text-[12px] leading-relaxed text-muted sm:grid-cols-3">
            <p><b className="text-ink">{stats.total} updates</b> landed over {stats.spanDays} days - roughly {stats.perDay}/day, led by <b className="text-ink">{stats.byArea[0]?.label}</b> and the <b className="text-ink">{stats.byProduct[0]?.label}</b> product surface.</p>
            <p>The price catalog spans <b className="text-ink">{prices.services.length} services</b> across <b className="text-ink">{Object.keys(prices.regions).length} ARM regions</b>; the busiest region is <b className="text-ink">{pres.official[0]?.name}</b> with {pres.official[0]?.services} sampled services.</p>
            <p>Learning is deep: <b className="text-ink">{learning.modules.length} Azure modules</b> across {learning.paths.length} paths and {learning.certifications.length} certifications - about {Math.round(learning.modules.reduce((n, m) => n + (m.minutes || 0), 0) / 60)} hours of study material.</p>
          </Card>
        </section>

        <div className="flex flex-wrap gap-2">
          {[["Updates", "/updates"], ["Services", "/overview"], ["Heat Maps", "/heatmap"], ["Regions", "/regions"], ["Learning", "/learning"], ["Solutions", "/solutions"]].map(([label, href]) => (
            <Link key={href} href={href} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] text-muted transition hover:border-line-strong hover:text-ink">
              {label} <ArrowRight className="h-3 w-3" />
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
