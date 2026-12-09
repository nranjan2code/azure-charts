"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Boxes, ChevronRight, Coins, Globe2, Layers, X } from "lucide-react";
import type { Service } from "@/lib/types";
import { num, price } from "@/lib/format";
import { Badge, Card, EmptyState, Meter } from "@/components/ui";
import { Chips, LoadMore, SearchBox, Select, StatStrip, Toolbar } from "@/components/explorer";

function priceFrom(s: Service) {
  let best: { unit: string; value: number } | null = null;
  for (const [unit, u] of Object.entries(s.units)) {
    if (!best || u.min < best.value) best = { unit, value: u.min };
  }
  return best;
}

export function OverviewView({
  services,
  regionNames,
  scannedItems,
  initialQuery = "",
  icons = {},
}: {
  services: Service[];
  regionNames: Record<string, string>;
  scannedItems: number;
  initialQuery?: string;
  icons?: Record<string, string>;
}) {
  const [q, setQ] = useState(initialQuery);
  const [family, setFamily] = useState<string>("all");
  const [sort, setSort] = useState<"meters" | "regions" | "name" | "price">("meters");
  const [shown, setShown] = useState(30);
  const [selected, setSelected] = useState<Service | null>(null);

  const families = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of services) m.set(s.family, (m.get(s.family) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ key: label, label, count }));
  }, [services]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    const list = services.filter((s) => {
      if (family !== "all" && s.family !== family) return false;
      if (needle && !`${s.name} ${s.family} ${s.samples.map((x) => x.sku).join(" ")}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "regions") return b.regions.length - a.regions.length;
      if (sort === "price") return (priceFrom(a)?.value ?? 1e9) - (priceFrom(b)?.value ?? 1e9);
      return b.meters - a.meters;
    });
  }, [services, q, family, sort]);

  const regionCount = useMemo(() => new Set(services.flatMap((s) => s.regions)).size, [services]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [selected]);

  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: "Azure services", value: num(services.length), hint: "with priced meters" },
          { label: "Service families", value: families.length, hint: families[0]?.label },
          { label: "Regions priced", value: regionCount, hint: "ARM region names" },
          { label: "Price records", value: num(scannedItems), hint: "sampled meters" },
        ]}
      />

      <Toolbar>
        <SearchBox value={q} onChange={(v) => { setQ(v); setShown(30); }} placeholder="Search services, SKUs…" className="min-w-52 flex-1" />
        <Select
          label="Sort"
          value={sort}
          onChange={setSort}
          options={[
            { value: "meters", label: "Most priced meters" },
            { value: "regions", label: "Widest reach" },
            { value: "price", label: "Lowest entry price" },
            { value: "name", label: "Name A→Z" },
          ]}
        />
      </Toolbar>

      <Chips options={families.slice(0, 14).map((f) => ({ key: f.key, label: f.label }))} value={family} onChange={(v) => { setFamily(v); setShown(30); }} allLabel="All families" />

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,2.2fr)_1.4fr_1fr_0.7fr_24px] gap-3 border-b border-line bg-surface-2/50 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint md:grid">
          <span>Service</span><span>Regional reach</span><span>Entry price</span><span className="text-right">Meters</span><span />
        </div>
        {filtered.length === 0 && <div className="p-6"><EmptyState title="No services match" hint="Try another family or a broader search." /></div>}
        <ul className="divide-y divide-line">
          {filtered.slice(0, shown).map((s) => {
            const from = priceFrom(s);
            const maxRegions = filtered[0]?.regions.length || s.regions.length;
            return (
              <li key={s.id}>
                <button onClick={() => setSelected(s)} className="grid w-full grid-cols-1 items-center gap-3 px-4 py-2.5 text-left transition hover:bg-surface-2/60 md:grid-cols-[minmax(0,2.2fr)_1.4fr_1fr_0.7fr_24px]">
                  <span className="flex min-w-0 items-center gap-2">
                    {icons[s.id] ? <img src={icons[s.id]} alt="" className="h-4 w-4 shrink-0" loading="lazy" /> : <span className="h-4 w-4 shrink-0 rounded-sm border border-line bg-surface-2" />}
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">{s.name}</span>
                      <span className="mt-0.5 block truncate text-[10px] text-faint">{s.family} · {s.productCount} products</span>
                    </span>
                  </span>
                  <span className="hidden items-center gap-2 md:flex">
                    <span className="h-1.5 w-full max-w-28 overflow-hidden rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${Math.min(100, (s.regions.length / Math.max(1, maxRegions)) * 100)}%` }} />
                    </span>
                    <span className="num text-[10px] text-muted">{s.regions.length}</span>
                  </span>
                  <span className="num text-[11px] text-ink">
                    {from ? <>{price(from.value)} <span className="text-faint">/ {from.unit}</span></> : <span className="text-faint">—</span>}
                  </span>
                  <span className="num hidden text-right text-[11px] text-muted md:block">{num(s.meters)}</span>
                  <ChevronRight className="hidden h-3.5 w-3.5 text-faint md:block" />
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <LoadMore shown={Math.min(shown, filtered.length)} total={filtered.length} onMore={() => setShown((s) => s + 30)} label="Load more services" />

      {selected && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={`${selected.name} details`}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col overflow-y-auto border-l border-line bg-bg shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-bg/90 px-5 py-4 backdrop-blur">
              <div>
                <div className="flex items-center gap-2">
                  {icons[selected.id] ? <img src={icons[selected.id]} alt="" className="h-5 w-5" /> : <Boxes className="h-4 w-4 text-accent" />}
                  <h2 className="text-base font-semibold text-ink">{selected.name}</h2>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge tone="accent">{selected.family}</Badge>
                  <Badge>{selected.productCount} products</Badge>
                  <Badge>{selected.regions.length} regions</Badge>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg border border-line p-1.5 text-muted hover:text-ink" aria-label="Close details"><X className="h-4 w-4" /></button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-line bg-surface p-3">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-faint"><Coins className="h-3 w-3" /> Price range</div>
                  <div className="mt-1 space-y-1">
                    {Object.entries(selected.units).slice(0, 4).map(([unit, u]) => (
                      <div key={unit} className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="num text-ink">{price(u.min)} – {price(u.max)}</span>
                        <span className="truncate text-faint">/ {unit}</span>
                      </div>
                    ))}
                    {Object.keys(selected.units).length === 0 && <div className="text-[11px] text-faint">n/a</div>}
                  </div>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-faint"><Layers className="h-3 w-3" /> Meters sampled</div>
                  <div className="num mt-1 text-xl font-semibold text-ink">{num(selected.meters)}</div>
                  <div className="mt-2 text-[10px] text-faint">from {num(scannedItems)} price records</div>
                </div>
              </div>

              <section>
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">Sample meters</h3>
                <div className="overflow-hidden rounded-xl border border-line">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-surface-2 text-[9px] uppercase tracking-wider text-faint">
                      <tr><th className="px-3 py-1.5">SKU</th><th className="px-3 py-1.5">Region</th><th className="px-3 py-1.5 text-right">Price</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-surface">
                      {selected.samples.map((x) => (
                        <tr key={x.sku + x.region}>
                          <td className="max-w-[180px] truncate px-3 py-1.5 text-ink" title={x.sku}>{x.sku}</td>
                          <td className="num px-3 py-1.5 text-muted">{regionNames[x.region] || x.region || "global"}</td>
                          <td className="num px-3 py-1.5 text-right text-ink">{price(x.price)}<span className="text-faint">/{x.unit}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h3 className="mb-2 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint"><Globe2 className="h-3 w-3" /> Priced regions</h3>
                <div className="flex flex-wrap gap-1">
                  {selected.regions.map((r) => (
                    <span key={r} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] text-muted" title={r}>{regionNames[r] || r}</span>
                  ))}
                </div>
              </section>

              <div className="rounded-xl border border-line bg-surface-2/50 p-3 text-[10px] leading-relaxed text-faint">
                Prices are USD retail samples from the public Azure Retail Prices API. They are indicative, not a quote -
                always confirm in the Azure pricing calculator.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
