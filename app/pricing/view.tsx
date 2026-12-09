"use client";

import { useEffect, useMemo, useState } from "react";
import { Boxes, Coins, Globe2, Loader2, TriangleAlert } from "lucide-react";
import type { Region, Service } from "@/lib/types";
import { num, price } from "@/lib/format";
import { Badge, Card, EmptyState } from "@/components/ui";
import { LoadMore, SearchBox } from "@/components/explorer";

type PriceRow = { sku: string; product: string; meter: string; region: string; price: number; unit: string; type: string; reservation: string | null };
type ApiResponse = { count?: number; truncated?: boolean; items?: PriceRow[]; error?: string };

const MAX_REGIONS = 4;

export function PricingView({ services, regions, icons = {} }: { services: Service[]; regions: Region[]; icons?: Record<string, string> }) {
  const publicRegions = useMemo(() => regions.filter((r) => r.kind === "public").sort((a, b) => a.name.localeCompare(b.name)), [regions]);
  const regionName = useMemo(() => new Map(publicRegions.map((r) => [r.slug, r.name])), [publicRegions]);

  const [serviceName, setServiceName] = useState(services[0]?.name ?? "");
  const [svcQ, setSvcQ] = useState("");
  const [picked, setPicked] = useState<string[]>(() => ["eastus", "westeurope"].filter((s) => publicRegions.some((r) => r.slug === s)));
  const [regQ, setRegQ] = useState("");
  const [data, setData] = useState<Record<string, PriceRow[]>>({});
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailRegion, setDetailRegion] = useState("all");
  const [rowQ, setRowQ] = useState("");
  const [shown, setShown] = useState(24);

  const svcMatches = useMemo(() => {
    const n = svcQ.toLowerCase();
    if (!n) return [];
    return services.filter((s) => `${s.name} ${s.family}`.toLowerCase().includes(n)).slice(0, 8);
  }, [services, svcQ]);

  const selectedServiceId = services.find((s) => s.name === serviceName)?.id;
  const regionOptions = useMemo(() => {
    const n = regQ.toLowerCase();
    return publicRegions.filter((r) => !n || `${r.name} ${r.geography}`.toLowerCase().includes(n));
  }, [publicRegions, regQ]);

  function toggleRegion(slug: string) {
    setPicked((prev) => (prev.includes(slug) ? prev.filter((x) => x !== slug) : prev.length >= MAX_REGIONS ? prev : [...prev, slug]));
    setDetailRegion("all");
  }

  useEffect(() => {
    if (!serviceName || picked.length === 0) { setData({}); return; }
    let live = true;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all(
      picked.map(async (r) => {
        const res = await fetch(`/api/prices?service=${encodeURIComponent(serviceName)}&region=${encodeURIComponent(r)}`, { signal: ctrl.signal });
        const json = (await res.json()) as ApiResponse;
        if (!res.ok) throw new Error(json.error || res.statusText);
        return [r, json] as const;
      }),
    )
      .then((pairs) => {
        if (!live) return;
        setData(Object.fromEntries(pairs.map(([r, j]) => [r, j.items || []])));
        setTruncated(pairs.some(([, j]) => j.truncated));
      })
      .catch((e) => { if (live && e.name !== "AbortError") setError(String(e.message || e)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; ctrl.abort(); };
  }, [serviceName, picked]);

  const perRegion = useMemo(
    () =>
      Object.entries(data)
        .map(([slug, rows]) => {
          const ps = rows.map((r) => r.price).filter((p) => p > 0).sort((a, b) => a - b);
          return { slug, name: regionName.get(slug) || slug, count: rows.length, min: ps[0] ?? 0, median: ps[Math.floor(ps.length / 2)] ?? 0 };
        })
        .sort((a, b) => a.min - b.min),
    [data, regionName],
  );
  const cheapest = perRegion[0];
  const dearest = perRegion.at(-1);

  const rows = useMemo(() => {
    const all = Object.entries(data).flatMap(([slug, list]) => list.map((r) => ({ ...r, regionSlug: slug })));
    const needle = rowQ.toLowerCase();
    return all
      .filter((r) => (detailRegion === "all" || r.regionSlug === detailRegion) && (!needle || `${r.sku} ${r.meter} ${r.product}`.toLowerCase().includes(needle)))
      .sort((a, b) => a.price - b.price);
  }, [data, detailRegion, rowQ]);

  const totalRows = Object.values(data).reduce((n, l) => n + l.length, 0);

  return (
    <div className="space-y-4">
      {/* picker */}
      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint"><Boxes className="h-3 w-3" /> Service</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent/10 px-2 py-1 text-[11px] font-medium text-accent">
                {selectedServiceId && icons[selectedServiceId] && <img src={icons[selectedServiceId]} alt="" className="h-3.5 w-3.5" />}
                {serviceName}
              </span>
            </div>
            <SearchBox value={svcQ} onChange={setSvcQ} placeholder="Change service…" className="mt-2" />
            {svcMatches.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {svcMatches.map((s) => (
                  <button key={s.id} onClick={() => { setServiceName(s.name); setSvcQ(""); setShown(24); }} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] text-muted transition hover:border-accent/40 hover:text-ink">
                    <span className="inline-flex items-center gap-1">
                      {icons[s.id] && <img src={icons[s.id]} alt="" className="h-3 w-3" />}
                      {s.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
              <span className="inline-flex items-center gap-2"><Globe2 className="h-3 w-3" /> Regions</span>
              <span className="num normal-case tracking-normal">{picked.length}/{MAX_REGIONS} picked</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {picked.map((slug) => (
                <button key={slug} onClick={() => toggleRegion(slug)} className="inline-flex items-center gap-1 rounded-lg border border-accent/40 bg-accent/10 px-2 py-1 text-[11px] font-medium text-accent" title="Remove region">
                  {regionName.get(slug) || slug} ×
                </button>
              ))}
              {picked.length === 0 && <span className="text-[11px] text-faint">Pick at least one region below.</span>}
            </div>
            <SearchBox value={regQ} onChange={setRegQ} placeholder="Find a region…" className="mt-2" />
            <div className="mt-1.5 grid max-h-28 grid-cols-2 gap-x-3 gap-y-0.5 overflow-y-auto sm:grid-cols-3">
              {regionOptions.map((r) => {
                const on = picked.includes(r.slug);
                const disabled = !on && picked.length >= MAX_REGIONS;
                return (
                  <label key={r.slug} className={`flex items-center gap-1.5 rounded px-1 py-0.5 text-[10px] ${disabled ? "text-faint/50" : "cursor-pointer text-muted hover:bg-surface-2"}`}>
                    <input type="checkbox" checked={on} disabled={disabled} onChange={() => toggleRegion(r.slug)} className="h-3 w-3 accent-[var(--accent)]" />
                    <span className="truncate">{r.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* states */}
      {error && (
        <Card className="flex items-center gap-2 border-bad/30 p-3 text-[11px] text-bad"><TriangleAlert className="h-4 w-4" /> {error} - check your connection or try fewer regions.</Card>
      )}
      {loading && (
        <Card className="flex items-center gap-2 p-3 text-[11px] text-muted"><Loader2 className="h-4 w-4 animate-spin text-accent" /> Pulling live retail prices for {serviceName}…</Card>
      )}

      {/* cross-region compare */}
      {perRegion.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><Coins className="h-3.5 w-3.5 text-accent" /> Cross-region compare</div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              {cheapest && <Badge tone="good">cheapest · {cheapest.name} {price(cheapest.min)}</Badge>}
              {dearest && dearest.slug !== cheapest?.slug && <Badge tone="warn">dearest · {dearest.name} {price(dearest.min)}</Badge>}
              {truncated && <Badge>1,000 rows/page · narrow by region</Badge>}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-[9px] uppercase tracking-wider text-faint">
                <tr><th className="py-1 pr-3">Region</th><th className="py-1 pr-3">Entry price</th><th className="py-1 pr-3">Median meter</th><th className="py-1 pr-3 text-right">Meters</th><th className="py-1">Relative</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {perRegion.map((r) => {
                  const maxMin = Math.max(...perRegion.map((x) => x.min), 1e-9);
                  return (
                    <tr key={r.slug} className="hover:bg-surface-2/50">
                      <td className="py-1.5 pr-3 text-ink">{r.name}</td>
                      <td className="num py-1.5 pr-3 text-ink">{price(r.min)}</td>
                      <td className="num py-1.5 pr-3 text-muted">{price(r.median)}</td>
                      <td className="num py-1.5 pr-3 text-right text-muted">{num(r.count)}</td>
                      <td className="py-1.5">
                        <span className="block h-1.5 w-full max-w-40 rounded-full bg-surface-2"><span className="block h-full rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${Math.max(2, (r.min / maxMin) * 100)}%` }} /></span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[10px] text-faint">Entry price = cheapest positive retail meter in that region. Median = middle meter. USD, live from the Retail Prices API.</p>
        </Card>
      )}

      {/* meter detail */}
      {totalRows > 0 && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <div className="mr-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Meters</div>
            <button onClick={() => setDetailRegion("all")} className={`rounded-full border px-2.5 py-1 text-[11px] ${detailRegion === "all" ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:text-ink"}`}>All ({num(totalRows)})</button>
            {picked.map((slug) => (
              <button key={slug} onClick={() => setDetailRegion(slug)} className={`rounded-full border px-2.5 py-1 text-[11px] ${detailRegion === slug ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:text-ink"}`}>
                {regionName.get(slug) || slug} ({data[slug]?.length ?? 0})
              </button>
            ))}
            <SearchBox value={rowQ} onChange={(v) => { setRowQ(v); setShown(24); }} placeholder="Filter SKU, meter, product…" className="ml-auto w-56" />
          </div>
          <div className="grid grid-cols-[1.6fr_1.2fr_0.9fr_0.6fr] gap-2 border-b border-line bg-surface-2/50 px-4 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-faint sm:grid-cols-[1.6fr_1.4fr_1.2fr_0.8fr_0.5fr]">
            <span>SKU</span><span>Meter</span><span>Region</span><span className="text-right">Price</span><span className="hidden text-right sm:block">Unit</span>
          </div>
          <ul className="divide-y divide-line">
            {rows.slice(0, shown).map((r, i) => (
              <li key={`${r.regionSlug}-${r.sku}-${r.meter}-${i}`} className="grid grid-cols-[1.6fr_1.2fr_0.9fr_0.6fr] items-center gap-2 px-4 py-1.5 text-[11px] sm:grid-cols-[1.6fr_1.4fr_1.2fr_0.8fr_0.5fr]">
                <span className="truncate text-ink" title={r.sku}>{r.sku}</span>
                <span className="truncate text-muted" title={r.meter}>{r.meter}</span>
                <span className="truncate text-faint">{regionName.get(r.regionSlug) || r.regionSlug}</span>
                <span className="num text-right text-ink">{price(r.price)}</span>
                <span className="hidden truncate text-right text-[9px] text-faint sm:block">{r.unit}</span>
              </li>
            ))}
          </ul>
          <LoadMore shown={Math.min(shown, rows.length)} total={rows.length} onMore={() => setShown((s) => s + 24)} />
        </Card>
      )}

      {!loading && !error && totalRows === 0 && picked.length > 0 && (
        <EmptyState title="No meters for that combination" hint="Some services have no public price list in every region - try another region or service." />
      )}
    </div>
  );
}
