"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Building2, ChevronDown, Globe2, Landmark, MapPin } from "lucide-react";
import type { PricesSnapshot, Region } from "@/lib/types";
import { num } from "@/lib/format";
import { Badge, Card, EmptyState } from "@/components/ui";
import { Chips, SearchBox, Select, StatStrip } from "@/components/explorer";

export function RegionsView({ regions, prices, initialQuery = "" }: { regions: Region[]; prices: PricesSnapshot; initialQuery?: string }) {
  const [kind, setKind] = useState<Region["kind"] | "all">("all");
  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState<string | null>(null);
  const [a, setA] = useState("eastus");
  const [b, setB] = useState("westeurope");

  const serviceIndex = useMemo(() => {
    const m = new Map<string, { name: string; meters: number }[]>();
    for (const s of prices.services) {
      for (const r of s.regions) {
        if (!m.has(r)) m.set(r, []);
        m.get(r)!.push({ name: s.name, meters: s.meters });
      }
    }
    for (const list of m.values()) list.sort((x, y) => y.meters - x.meters);
    return m;
  }, [prices.services]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    return regions
      .filter((r) => (kind === "all" || r.kind === kind) && (!needle || `${r.name} ${r.geography} ${r.physicalLocation} ${r.slug}`.toLowerCase().includes(needle)))
      .map((r) => ({ ...r, services: serviceIndex.get(r.slug) || [] }))
      .sort((x, y) => y.services.length - x.services.length || x.name.localeCompare(y.name));
  }, [regions, kind, q, serviceIndex]);

  const geographies = useMemo(() => {
    const m = new Map<string, Region[]>();
    for (const r of regions) {
      if (!m.has(r.geography)) m.set(r.geography, []);
      m.get(r.geography)!.push(r);
    }
    return [...m.entries()].sort((x, y) => y[1].length - x[1].length);
  }, [regions]);

  const compare = useMemo(() => {
    const sa = new Set((serviceIndex.get(a) || []).map((s) => s.name));
    const sb = new Set((serviceIndex.get(b) || []).map((s) => s.name));
    const both = [...sa].filter((x) => sb.has(x));
    return { a: sa.size, b: sb.size, both: both.length, onlyA: sa.size - both.length, onlyB: sb.size - both.length, bothList: both.slice(0, 24) };
  }, [a, b, serviceIndex]);

  const regionOptions = useMemo(
    () => regions.filter((r) => serviceIndex.has(r.slug)).map((r) => ({ value: r.slug, label: r.name })),
    [regions, serviceIndex],
  );

  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: "Regions tracked", value: regions.length, hint: "all clouds" },
          { label: "Geographies", value: geographies.length, hint: "countries + areas" },
          { label: "With availability zones", value: regions.filter((r) => r.availabilityZones > 0).length, hint: "zone-resilient" },
          { label: "Priced regions", value: serviceIndex.size, hint: "in price catalog" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Chips
              options={[{ key: "public", label: "Public" }, { key: "government", label: "Government" }, { key: "china", label: "China" }]}
              value={kind}
              onChange={(v) => setKind(v as Region["kind"] | "all")}
              allLabel="All clouds"
              counts={{ all: regions.length, public: regions.filter((r) => r.kind === "public").length, government: regions.filter((r) => r.kind === "government").length, china: regions.filter((r) => r.kind === "china").length }}
            />
            <SearchBox value={q} onChange={setQ} placeholder="Find a region…" className="w-56" />
          </div>

          <Card className="overflow-hidden">
            <div className="grid grid-cols-[1.4fr_1fr_0.8fr_0.5fr_18px] gap-2 border-b border-line bg-surface-2/50 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-faint">
              <span>Region</span><span>Geography</span><span>Paired</span><span className="text-right">Svcs</span><span />
            </div>
            {filtered.length === 0 && <div className="p-6"><EmptyState title="No regions match" hint="Try another cloud scope or clear the search." /></div>}
            <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {filtered.map((r) => {
                const isOpen = open === r.slug;
                return (
                  <li key={r.slug}>
                    <button onClick={() => setOpen(isOpen ? null : r.slug)} className="grid w-full grid-cols-[1.4fr_1fr_0.8fr_0.5fr_18px] items-center gap-2 px-3 py-2 text-left text-[11px] transition hover:bg-surface-2/60" aria-expanded={isOpen}>
                      <span className="flex min-w-0 items-center gap-1.5">
                        <MapPin className="h-3 w-3 shrink-0 text-accent" />
                        <span className="truncate font-medium text-ink">{r.name}</span>
                        {r.availabilityZones > 0 && <span className="num shrink-0 rounded bg-surface-2 px-1 text-[9px] text-muted" title={`${r.availabilityZones} availability zones`}>AZ{r.availabilityZones}</span>}
                      </span>
                      <span className="truncate text-muted">{r.geography}</span>
                      <span className="truncate text-faint">{r.pairedRegion || "—"}</span>
                      <span className="num text-right text-ink">{r.services.length || "·"}</span>
                      <ChevronDown className={`h-3 w-3 text-faint transition ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && (
                      <div className="border-t border-line bg-surface-2/40 px-3 py-2.5 text-[10px]">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
                          <span><span className="text-faint">Programmatic:</span> <code className="num text-ink">{r.slug}</code></span>
                          <span><span className="text-faint">Location:</span> {r.physicalLocation || "—"}</span>
                          <span><span className="text-faint">Zones:</span> {r.availabilityZones || "none"}</span>
                          <span><span className="text-faint">Paired:</span> {r.pairedRegion || "none"}</span>
                        </div>
                        {r.services.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {r.services.slice(0, 14).map((s) => <span key={s.name} className="rounded border border-line bg-surface px-1.5 py-0.5 text-[9px] text-muted">{s.name}</span>)}
                            {r.services.length > 14 && <span className="px-1.5 py-0.5 text-[9px] text-faint">+{r.services.length - 14} more</span>}
                          </div>
                        )}
                        {r.services.length === 0 && <div className="mt-2 text-faint">No sampled priced services in this region.</div>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><ArrowLeftRight className="h-3.5 w-3.5 text-accent" /> Region compare</div>
            <div className="grid grid-cols-2 gap-2">
              <Select label="A" value={a} onChange={setA} options={regionOptions} />
              <Select label="B" value={b} onChange={setB} options={regionOptions} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-line bg-surface-2/50 p-2">
                <div className="num text-lg font-semibold text-ink">{compare.a}</div>
                <div className="text-[9px] uppercase tracking-wider text-faint">in A</div>
              </div>
              <div className="rounded-lg border border-accent/30 bg-accent/10 p-2">
                <div className="num text-lg font-semibold text-accent">{compare.both}</div>
                <div className="text-[9px] uppercase tracking-wider text-faint">shared</div>
              </div>
              <div className="rounded-lg border border-line bg-surface-2/50 p-2">
                <div className="num text-lg font-semibold text-ink">{compare.b}</div>
                <div className="text-[9px] uppercase tracking-wider text-faint">in B</div>
              </div>
            </div>
            <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-surface-2">
              <span className="bg-accent" style={{ width: `${(compare.both / Math.max(1, compare.a + compare.b - compare.both)) * 100}%` }} />
              <span className="bg-accent/30" style={{ width: `${(compare.onlyA / Math.max(1, compare.a + compare.b - compare.both)) * 100}%` }} />
              <span className="bg-ink/20" style={{ width: `${(compare.onlyB / Math.max(1, compare.a + compare.b - compare.both)) * 100}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[9px] text-faint"><span>only A · {compare.onlyA}</span><span>only B · {compare.onlyB}</span></div>
            {compare.bothList.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1 border-t border-line pt-2">
                {compare.bothList.slice(0, 10).map((s) => <span key={s} className="rounded border border-line px-1.5 py-0.5 text-[9px] text-muted">{s}</span>)}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><Globe2 className="h-3.5 w-3.5 text-accent" /> Geographies</div>
            <div className="grid grid-cols-2 gap-1.5">
              {geographies.slice(0, 14).map(([geo, list]) => (
                <button key={geo} onClick={() => setQ(geo)} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2 py-1.5 text-left text-[10px] text-muted transition hover:border-line-strong hover:text-ink">
                  <span className="truncate">{geo}</span>
                  <span className="num text-faint">{list.length}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-4 text-[10px] leading-relaxed text-faint">
            <div className="mb-1 flex items-center gap-1 text-[11px] font-medium text-ink"><Landmark className="h-3 w-3" /> Region scope</div>
            Region metadata comes from Microsoft Learn&apos;s regions list; service presence comes from sampled retail prices.
            Pairs follow Microsoft&apos;s recommended disaster-recovery pairings (e.g. <Building2 className="inline h-3 w-3" /> East US ↔ West US).
          </Card>
        </div>
      </div>
    </div>
  );
}
