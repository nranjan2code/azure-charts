"use client";

import { useMemo, useState } from "react";
import { Grid3x3, Info, MapPin, Sparkles, TrendingUp } from "lucide-react";
import type { PricesSnapshot, Region, UpdateItem } from "@/lib/types";
import { activityMatrix, countBy, serviceInsights, updateStats } from "@/lib/analytics";
import { num, shortDate } from "@/lib/format";
import { Badge, Card, Meter } from "@/components/ui";
import { Heatmap } from "@/components/charts/Heatmap";
import { Chips, SearchBox, Select } from "@/components/explorer";

type Lens = "activity" | "reach";
type Scope = "1w" | "2w" | "4w" | "all";

const SCOPE_WEEKS: Record<Scope, number> = { "1w": 1, "2w": 2, "4w": 4, all: 0 };

export function HeatmapView({ updates, prices, regions }: { updates: UpdateItem[]; prices: PricesSnapshot; regions: Region[] }) {
  const [lens, setLens] = useState<Lens>("activity");
  const [scope, setScope] = useState<Scope>("all");
  const [area, setArea] = useState<string>("all");
  const [rows, setRows] = useState<"12" | "18" | "24">("18");
  const [q, setQ] = useState("");
  const [geo, setGeo] = useState<string>("all");
  const [picked, setPicked] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [regionQ, setRegionQ] = useState("");

  const stats = useMemo(() => updateStats(updates), [updates]);
  const publicRegions = useMemo(() => regions.filter((r) => r.kind === "public"), [regions]);
  const weeksAvailable = Math.max(3, Math.min(8, Math.ceil(stats.spanDays / 7)));
  const weeks = SCOPE_WEEKS[scope] || weeksAvailable;

  const items = useMemo(() => (area === "all" ? updates : updates.filter((u) => u.areas.includes(area))), [updates, area]);
  const activity = useMemo(() => activityMatrix(items, weeks, Number(rows)), [items, weeks, rows]);

  const geographies = useMemo(() => [...new Set(publicRegions.map((r) => r.geography))].sort(), [publicRegions]);
  // Selected subset wins; otherwise everything inside the geography filter.
  const visibleRegions = useMemo(
    () => publicRegions.filter((r) => (geo === "all" || r.geography === geo) && (picked.length === 0 || picked.includes(r.slug))),
    [publicRegions, geo, picked],
  );
  const pickerRegions = useMemo(() => {
    const needle = regionQ.toLowerCase();
    return publicRegions.filter((r) => (geo === "all" || r.geography === geo) && (!needle || `${r.name} ${r.geography}`.toLowerCase().includes(needle)));
  }, [publicRegions, geo, regionQ]);
  const toggleRegion = (slug: string) => setPicked((prev) => (prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]));

  const reach = useMemo(() => {
    const byFamily = new Map<string, number[]>();
    const colIndex = new Map(visibleRegions.map((r, i) => [r.slug, i]));
    for (const s of prices.services) {
      const fam = s.family;
      if (!byFamily.has(fam)) byFamily.set(fam, new Array(visibleRegions.length).fill(0));
      const row = byFamily.get(fam)!;
      for (const r of s.regions) {
        const i = colIndex.get(r);
        if (i !== undefined) row[i]++;
      }
    }
    return {
      rows: [...byFamily.entries()]
        .map(([label, values]) => ({ label, values }))
        .sort((a, b) => b.values.reduce((n, v) => n + v, 0) - a.values.reduce((n, v) => n + v, 0)),
      cols: visibleRegions.map((r) => r.name),
    };
  }, [prices.services, visibleRegions]);

  const filteredReach = useMemo(() => {
    const needle = q.toLowerCase();
    if (!needle) return reach.rows;
    return reach.rows.filter((r) => r.label.toLowerCase().includes(needle));
  }, [reach.rows, q]);

  const insights = useMemo(() => serviceInsights(prices, updates), [prices, updates]);
  const topMomentum = useMemo(() => [...insights].sort((a, b) => b.momentum - a.momentum || b.reach - a.reach).slice(0, 6), [insights]);
  const topReach = useMemo(() => [...insights].sort((a, b) => b.reach - a.reach).slice(0, 6), [insights]);
  const topDepth = useMemo(() => [...insights].sort((a, b) => b.depth - a.depth).slice(0, 6), [insights]);

  const areaOptions = countBy(updates, (u) => u.areas).slice(0, 10);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint"><Grid3x3 className="h-3 w-3" /> Lens</span>
            <Chips options={[{ key: "activity", label: "Activity" }, { key: "reach", label: "Regional reach" }]} value={lens} onChange={(v) => setLens(v as Lens)} allLabel="Activity" showAll={false} />
          </div>
          {lens === "activity" ? (
            <div className="flex flex-wrap items-center gap-2">
              <Chips options={[{ key: "1w", label: "1 week" }, { key: "2w", label: "2 weeks" }, { key: "4w", label: "4 weeks" }]} value={scope} onChange={(v) => setScope(v as Scope)} allLabel={`All (${weeksAvailable}w)`} />
              <Select value={rows} onChange={setRows} options={[{ value: "12", label: "12 products" }, { value: "18", label: "18 products" }, { value: "24", label: "24 products" }]} />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <SearchBox value={q} onChange={setQ} placeholder="Filter families…" className="w-44" />
              <button
                onClick={() => setPickerOpen((o) => !o)}
                aria-expanded={pickerOpen}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${picked.length ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-ink"}`}
              >
                <MapPin className="h-3 w-3" />
                {picked.length ? `${picked.length} region${picked.length > 1 ? "s" : ""} selected` : "All regions"}
              </button>
              {picked.length > 0 && (
                <button onClick={() => setPicked([])} className="text-[10px] text-accent hover:underline">clear</button>
              )}
            </div>
          )}
        </div>

        {lens === "activity" ? (
          <div className="mt-3 border-t border-line pt-3">
            <Chips options={areaOptions.map((a) => ({ key: a.key, label: a.label }))} value={area} onChange={setArea} allLabel="All areas" />
          </div>
        ) : (
          <>
            <div className="mt-3 border-t border-line pt-3">
              <Chips options={geographies.map((g) => ({ key: g, label: g }))} value={geo} onChange={(g) => { setGeo(g); setPicked([]); }} allLabel="All geographies" />
            </div>
            {pickerOpen && (
              <div className="mt-2 rounded-xl border border-line bg-surface-2/40 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SearchBox value={regionQ} onChange={setRegionQ} placeholder="Find a region…" className="w-48" />
                  <button onClick={() => setPicked(pickerRegions.map((r) => r.slug))} className="rounded-md border border-line bg-surface px-2 py-1 text-[10px] text-muted hover:text-ink">Select all shown</button>
                  <button onClick={() => setPicked([])} className="rounded-md border border-line bg-surface px-2 py-1 text-[10px] text-muted hover:text-ink">Reset</button>
                  <span className="num text-[10px] text-faint">{picked.length ? `${picked.length} chosen` : "no filter - showing every region"}</span>
                </div>
                <div className="mt-2 grid max-h-44 grid-cols-2 gap-x-3 gap-y-0.5 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                  {pickerRegions.map((r) => (
                    <label key={r.slug} className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-[11px] text-muted hover:bg-surface-2">
                      <input type="checkbox" checked={picked.includes(r.slug)} onChange={() => toggleRegion(r.slug)} className="h-3 w-3 accent-[var(--accent)]" />
                      <span className="truncate">{r.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-4 overflow-x-auto">
          {lens === "activity" ? (
            <Heatmap
              rows={activity.rows.map((r) => ({ label: r.label, values: r.values }))}
              cols={activity.cols.map((c) => shortDate(c))}
              cellHeight={24}
              labelWidth={190}
              legendLabel="updates"
            />
          ) : (
            <Heatmap
              rows={filteredReach.map((r) => ({ label: r.label, values: r.values }))}
              cols={reach.cols}
              cellHeight={20}
              labelWidth={180}
              verticalLabels={reach.cols.length > 14}
              colLabelEvery={1}
              legendLabel="services present"
            />
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[10px] text-faint">
          <span className="inline-flex items-center gap-1"><Info className="h-3 w-3" />
            {lens === "activity"
              ? `Product × week activity from ${items.length} updates in the Azure updates feed.`
              : `Service family × region presence computed from ${prices.services.length} priced services · ${reach.cols.length} of ${publicRegions.length} regions shown.`}
          </span>
          <span className="num">{lens === "activity" ? `${activity.rows.length} products · ${activity.cols.length} weeks` : `${filteredReach.length} families · ${reach.cols.length} public regions`}</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><Sparkles className="h-3.5 w-3.5 text-accent" /> Insight board</div>
            <Badge tone="accent">computed</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { title: "Momentum", icon: TrendingUp, rows: topMomentum, metric: (x: (typeof topMomentum)[0]) => `${x.updates} updates`, score: (x: (typeof topMomentum)[0]) => x.momentum },
              { title: "Reach", icon: MapPin, rows: topReach, metric: (x: (typeof topReach)[0]) => `${x.regions} regions`, score: (x: (typeof topReach)[0]) => x.reach },
              { title: "Depth", icon: Grid3x3, rows: topDepth, metric: (x: (typeof topDepth)[0]) => "priced meters", score: (x: (typeof topDepth)[0]) => x.depth },
            ].map((col) => (
              <div key={col.title}>
                <div className="mb-2 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-faint"><col.icon className="h-3 w-3" /> {col.title}</div>
                <ul className="space-y-2">
                  {col.rows.map((x) => (
                    <li key={x.id}>
                      <Meter value={col.score(x)} label={x.service} hint={col.metric(x)} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[10px] leading-relaxed text-faint">
            Explainable scores, not a model: <b>momentum</b> = product mentions in the update feed · <b>reach</b> = priced regions relative to the widest service · <b>depth</b> = logarithmic priced-meter count. All derive from the same public snapshots you can refresh.
          </p>
        </Card>

        <Card className="p-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Scopes &amp; legends</div>
          <dl className="space-y-2.5 text-[11px]">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Feed window</dt>
              <dd className="num text-ink">{stats.spanDays} days · {stats.total} items</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Public regions</dt>
              <dd className="num text-ink">{publicRegions.length}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Priced services</dt>
              <dd className="num text-ink">{num(prices.services.length)}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Price items scanned</dt>
              <dd className="num text-ink">{num(prices.scannedItems)}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Last snapshot</dt>
              <dd className="num text-ink">{shortDate(prices.fetchedAt, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</dd>
            </div>
          </dl>
          <div className="mt-4 rounded-lg border border-line bg-surface-2/50 p-3 text-[10px] leading-relaxed text-faint">
            Heat maps in Azure Charts are about density, not verdicts. Darker cells mean more activity or more services present -
            hover any cell for the exact value.
          </div>
        </Card>
      </div>
    </div>
  );
}
