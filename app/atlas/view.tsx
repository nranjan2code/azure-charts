"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowLeftRight, Boxes, Check, Dices, Globe2, LayoutList, MapPin, Search, Sparkles, X,
} from "lucide-react";
import type { Region, Service } from "@/lib/types";
import { buildCoMention, nearestAvailable, nearestRegions, regionDistanceKm, relatedServices, serviceGaps } from "@/lib/atlas";
import { num, price } from "@/lib/format";
import { Badge, Card, EmptyState, Meter, SectionHeader } from "@/components/ui";
import { Heatmap } from "@/components/charts/Heatmap";
import { BarList } from "@/components/charts/Simple";
import { SearchBox } from "@/components/explorer";

type Mode = "service" | "region";
type Initial = { mode: Mode; serviceId: string; regionSlug: string };

export function AtlasView({
  services,
  regions,
  coords,
  productUpdates,
  initial,
  mentions,
  icons = {},
}: {
  services: Service[];
  regions: Region[];
  regionNames: Record<string, string>;
  coords: Record<string, [number, number]>;
  productUpdates: string[][];
  initial: Initial;
  mentions: { updates: string[]; learning: string[] };
  icons?: Record<string, string>;
}) {
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [serviceId, setServiceId] = useState(initial.serviceId);
  const [regionSlug, setRegionSlug] = useState(initial.regionSlug);
  const [spot, setSpot] = useState("");
  const [active, setActive] = useState(0);
  const [browsing, setBrowsing] = useState(false);
  const [q, setQ] = useState("");
  const [family, setFamily] = useState("all");
  const [regionQ, setRegionQ] = useState("");
  const [check, setCheck] = useState("");
  const [trail, setTrail] = useState<string[]>([]);
  const [compareId, setCompareId] = useState<string | null>(null);
  const spotRef = useRef<HTMLInputElement>(null);

  const publicRegions = useMemo(
    () => regions.filter((r) => r.kind === "public").sort((a, b) => a.geography.localeCompare(b.geography) || a.name.localeCompare(b.name)),
    [regions],
  );
  const regionBySlug = useMemo(() => new Map(regions.map((r) => [r.slug, r])), [regions]);
  const selectedService = services.find((s) => s.id === serviceId);
  const selectedRegion = regionBySlug.get(regionSlug);

  // keep URL shareable without a navigation round-trip
  function syncUrl(next: Partial<{ mode: Mode; serviceId: string; regionSlug: string }>) {
    const m = next.mode ?? mode;
    const s = next.serviceId ?? serviceId;
    const r = next.regionSlug ?? regionSlug;
    const p = new URLSearchParams();
    p.set("mode", m);
    if (s) p.set("service", s);
    if (r) p.set("region", r);
    window.history.replaceState(null, "", `?${p.toString()}`);
  }

  function pickService(id: string) {
    if (selectedService && selectedService.id !== id) setTrail((t) => [...t, selectedService.id].slice(-12));
    setServiceId(id);
    setMode("service");
    setSpot("");
    syncUrl({ serviceId: id, mode: "service" });
  }
  function goBack() {
    const prev = trail.at(-1);
    if (!prev) return;
    setTrail((t) => t.slice(0, -1));
    setServiceId(prev);
    setMode("service");
    syncUrl({ serviceId: prev, mode: "service" });
  }
  function pickRegion(slug: string) {
    setRegionSlug(slug);
    setMode("region");
    setSpot("");
    syncUrl({ regionSlug: slug, mode: "region" });
  }
  function switchMode(m: Mode) {
    setMode(m);
    syncUrl({ mode: m });
  }
  // Filtering by family in "Browse all" also focuses its busiest service,
  // otherwise the list and the lens below it disagree.
  function chooseFamily(key: string) {
    const next = family === key ? "all" : key;
    setFamily(next);
    if (next !== "all") {
      const first = services.find((s) => s.family === next);
      if (first) pickService(first.id);
    }
  }

  // "/" focuses the spotlight
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        spotRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const co = useMemo(() => buildCoMention(productUpdates), [productUpdates]);
  const productKeys = useMemo(() => [...co.keys()], [co]);

  const regionServiceCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of services) for (const r of s.regions) m.set(r, (m.get(r) || 0) + 1);
    return m;
  }, [services]);

  const families = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of services) m.set(s.family, (m.get(s.family) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, label: key, count }));
  }, [services]);

  // spotlight results
  const spotServices = useMemo(() => {
    const n = spot.toLowerCase();
    if (!n) return [];
    return services.filter((s) => `${s.name} ${s.family}`.toLowerCase().includes(n)).slice(0, 5);
  }, [services, spot]);
  const spotRegions = useMemo(() => {
    const n = spot.toLowerCase();
    if (!n) return [];
    return publicRegions.filter((r) => `${r.name} ${r.geography} ${r.physicalLocation}`.toLowerCase().includes(n)).slice(0, 5);
  }, [publicRegions, spot]);
  const flat = useMemo(
    () => [
      ...spotServices.map((s) => ({ type: "service" as const, key: s.id, title: s.name, meta: `${s.family} · ${s.regions.length} regions`, icon: "boxes" as const })),
      ...spotRegions.map((r) => ({ type: "region" as const, key: r.slug, title: r.name, meta: `${r.geography} · ${regionServiceCount.get(r.slug) || 0} services`, icon: "globe" as const })),
    ],
    [spotServices, spotRegions, regionServiceCount],
  );
  const mentionHits = useMemo(() => {
    const n = spot.toLowerCase();
    if (!n) return { updates: 0, learning: 0 };
    return {
      updates: mentions.updates.filter((t) => t.toLowerCase().includes(n)).length,
      learning: mentions.learning.filter((t) => t.toLowerCase().includes(n)).length,
    };
  }, [spot, mentions]);
  useEffect(() => setActive(0), [spot]);
  function choose(i: number) {
    const item = flat[i];
    if (!item) return;
    if (item.type === "service") pickService(item.key);
    else pickRegion(item.key);
    spotRef.current?.blur();
  }

  const browseList = useMemo(() => {
    const n = q.toLowerCase();
    return services.filter((s) => (family === "all" || s.family === family) && (!n || `${s.name} ${s.family}`.toLowerCase().includes(n)));
  }, [services, q, family]);
  const browseRegions = useMemo(() => {
    const n = regionQ.toLowerCase();
    return publicRegions.filter((r) => !n || `${r.name} ${r.geography} ${r.physicalLocation}`.toLowerCase().includes(n));
  }, [publicRegions, regionQ]);

  const related = useMemo(
    () => (selectedService ? relatedServices(selectedService, services, co, productKeys, 12) : []),
    [selectedService, services, co, productKeys],
  );
  const gaps = useMemo(
    () => (selectedService ? serviceGaps(selectedService, related.slice(0, 6).map((r) => r.service), publicRegions) : []),
    [selectedService, related, publicRegions],
  );

  const footprint = useMemo(() => {
    if (!selectedService) return [];
    const have = new Set(selectedService.regions);
    const groups = new Map<string, Region[]>();
    for (const r of publicRegions) {
      if (!groups.has(r.geography)) groups.set(r.geography, []);
      groups.get(r.geography)!.push(r);
    }
    return [...groups.entries()].map(([geo, list]) => ({
      geo,
      list: list.map((r) => ({ region: r, present: have.has(r.slug) })),
      present: list.filter((r) => have.has(r.slug)).length,
    }));
  }, [selectedService, publicRegions]);

  const here = useMemo(
    () => (selectedRegion ? services.filter((s) => s.regions.includes(selectedRegion.slug)).sort((a, b) => b.meters - a.meters) : []),
    [services, selectedRegion],
  );
  const hereByFamily = useMemo(() => {
    const m = new Map<string, Service[]>();
    for (const s of here) {
      if (!m.has(s.family)) m.set(s.family, []);
      m.get(s.family)!.push(s);
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [here]);

  const nearest = useMemo(() => (selectedRegion ? nearestRegions(selectedRegion, publicRegions, coords, 18) : []), [selectedRegion, publicRegions, coords]);

  const alternatives = useMemo(() => {
    if (!selectedRegion) return [];
    return services
      .filter((s) => !s.regions.includes(selectedRegion.slug))
      .slice(0, 120)
      .map((s) => ({ service: s, near: nearestAvailable(s, selectedRegion, regionBySlug, coords) }))
      .filter((x): x is { service: Service; near: { region: Region; km: number } } => !!x.near)
      .sort((a, b) => a.near.km - b.near.km)
      .slice(0, 12);
  }, [services, selectedRegion, regionBySlug, coords]);

  const nearbyMatrix = useMemo(() => {
    if (!selectedRegion) return { rows: [], cols: [] };
    const cols = [selectedRegion, ...nearest.map((n) => n.region)].slice(0, 18);
    const missing = services.filter((s) => !s.regions.includes(selectedRegion.slug)).slice(0, 10);
    return {
      rows: missing.map((s) => ({ label: s.name, values: cols.map((r) => (s.regions.includes(r.slug) ? 1 : 0)) })),
      cols: cols.map((r) => r.name),
    };
  }, [selectedRegion, services, nearest]);

  const checkResults = useMemo(() => {
    const needle = check.toLowerCase();
    if (!needle || !selectedRegion) return [];
    return services
      .filter((s) => s.name.toLowerCase().includes(needle))
      .slice(0, 5)
      .map((s) => {
        const available = s.regions.includes(selectedRegion.slug);
        return { service: s, available, near: available ? null : nearestAvailable(s, selectedRegion, regionBySlug, coords) };
      });
  }, [check, services, selectedRegion, regionBySlug, coords]);

  const compareTarget = services.find((x) => x.id === compareId);
  const compare = useMemo(() => {
    if (!selectedService || !compareTarget) return null;
    // official regions only - edge-zone slugs from the price API aren't places
    const a = new Set(selectedService.regions.filter((r) => regionBySlug.has(r)));
    const b = new Set(compareTarget.regions.filter((r) => regionBySlug.has(r)));
    const shared = [...a].filter((r) => b.has(r));
    const union = new Set([...a, ...b]).size;
    return { shared, onlyA: [...a].filter((r) => !b.has(r)), onlyB: [...b].filter((r) => !a.has(r)), overlap: union ? Math.round((shared.length / union) * 100) : 0 };
  }, [selectedService, compareTarget, regionBySlug]);

  if (!services.length || !publicRegions.length) return <EmptyState title="No data yet" hint="Run npm run refresh to populate the snapshots." />;

  const officialReach = selectedService ? selectedService.regions.filter((r) => regionBySlug.has(r)).length : 0;
  const units = selectedService ? Object.entries(selectedService.units).slice(0, 2) : [];
  const paired = selectedRegion?.pairedRegion ? regionBySlug.get(selectedRegion.pairedRegion.toLowerCase().replace(/\s+/g, "")) : undefined;

  const svcChip = (s: Service) => (
    <button key={s.id} onClick={() => pickService(s.id)} className={`rounded-md border px-2 py-1 text-[10px] transition ${s.id === selectedService?.id ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:border-line-strong hover:text-ink"}`}>
      <span className="inline-flex items-center gap-1">
        {icons[s.id] && <img src={icons[s.id]} alt="" className="h-3 w-3" />}
        {s.name}
      </span>
    </button>
  );
  const regChip = (r: Region) => (
    <button key={r.slug} onClick={() => pickRegion(r.slug)} className={`rounded-md border px-2 py-1 text-[10px] transition ${r.slug === selectedRegion?.slug ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:border-line-strong hover:text-ink"}`}>
      {r.name} <span className="num opacity-60">{regionServiceCount.get(r.slug) || 0}</span>
    </button>
  );

  return (
    <div className="space-y-4">
      {/* ── spotlight ─────────────────────────────────── */}
      <Card className="relative z-20 p-3.5">
        <div className="relative">
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-accent">
            <Search className="h-4 w-4 shrink-0 text-faint" />
            <input
              ref={spotRef}
              value={spot}
              onChange={(e) => setSpot(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                if (e.key === "Enter") choose(active);
                if (e.key === "Escape") { setSpot(""); (e.target as HTMLInputElement).blur(); }
              }}
              placeholder="Search a service or a region to explore…"
              aria-label="Search services or regions"
              className="h-11 w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
            />
            {spot ? (
              <button onClick={() => setSpot("")} aria-label="Clear" className="rounded p-1 text-faint hover:text-ink"><X className="h-3.5 w-3.5" /></button>
            ) : (
              <kbd className="num hidden rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-faint sm:inline">/</kbd>
            )}
          </div>

          {spot && (
            <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl" role="listbox" aria-label="Search results">
              {flat.length === 0 && (
                <div className="px-4 py-4 text-center text-xs text-muted">
                  No service or region matches “{spot}” - it may be a feature covered elsewhere:
                  {(mentionHits.updates > 0 || mentionHits.learning > 0) && (
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {mentionHits.updates > 0 && (
                        <a href={`/updates?q=${encodeURIComponent(spot)}`} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] text-ink transition hover:border-line-strong">
                          {mentionHits.updates} in update titles <span className="text-accent">→</span>
                        </a>
                      )}
                      {mentionHits.learning > 0 && (
                        <a href={`/learning?q=${encodeURIComponent(spot)}`} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] text-ink transition hover:border-line-strong">
                          {mentionHits.learning} in module titles <span className="text-accent">→</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
              {flat.map((item, i) => (
                <button
                  key={`${item.type}-${item.key}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left text-xs transition ${i === active ? "bg-surface-2" : ""}`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line ${item.type === "service" ? "text-accent" : "text-warn"}`}>
                    {item.type === "service" ? <Boxes className="h-3 w-3" /> : <Globe2 className="h-3 w-3" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{item.title}</span>
                    <span className="block truncate text-[10px] text-faint">{item.meta}</span>
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-faint">{item.type}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-line bg-surface-2/60 p-0.5" role="tablist" aria-label="Lens">
            {([["service", "Service lens", Boxes], ["region", "Region lens", Globe2]] as const).map(([m, label, Icon]) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${mode === m ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                <Icon className="h-3 w-3" /> {label}
              </button>
            ))}
          </div>
          <button onClick={() => setBrowsing((b) => !b)} aria-expanded={browsing} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${browsing ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-ink"}`}>
            <LayoutList className="h-3 w-3" /> Browse all
          </button>
          <button
            onClick={() => {
              const next = services[Math.floor(Math.random() * services.length)];
              if (next) pickService(next.id);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-muted transition hover:text-ink"
            title="Pick a random service"
          >
            <Dices className="h-3 w-3" /> Surprise me
          </button>
          <div className="ml-auto hidden items-center gap-1 text-[10px] text-faint md:flex">
            Try:
            {["Virtual Machines", "Kubernetes", "East US", "Sweden Central"].map((s) => (
              <button key={s} onClick={() => setSpot(s)} className="rounded-full border border-line px-2 py-0.5 text-[10px] text-muted transition hover:border-line-strong hover:text-ink">{s}</button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-faint">
          <ArrowLeftRight className="mr-1 inline h-3 w-3" />
          One search for both lenses - pick a service to see what ships with it, or a region to see what runs there. The URL updates so you can share exactly what you see.
        </p>
      </Card>

      {/* ── browse all ────────────────────────────────── */}
      {browsing && (
        <Card className="p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Browse {mode === "service" ? "services" : "regions"}</div>
            {mode === "service" ? <SearchBox value={q} onChange={setQ} placeholder="Filter services…" className="w-56" /> : <SearchBox value={regionQ} onChange={setRegionQ} placeholder="Filter regions…" className="w-56" />}
          </div>
          {mode === "service" && (
            <div className="mb-2 flex flex-wrap gap-1">
              {families.slice(0, 10).map((f) => (
                <button key={f.key} onClick={() => chooseFamily(f.key)} className={`rounded-full border px-2 py-0.5 text-[10px] transition ${family === f.key ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:text-ink"}`}>
                  {f.label} <span className="num opacity-60">{f.count}</span>
                </button>
              ))}
            </div>
          )}
          <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
            {mode === "service" ? (
              q || family !== "all" ? (
                <div className="flex flex-wrap gap-1">{browseList.map(svcChip)}</div>
              ) : (
                families.map((f) => {
                  const list = services.filter((s) => s.family === f.key);
                  return (
                    <div key={f.key}>
                      <div className="mb-1 flex items-center justify-between text-[10px]">
                        <span className="font-medium uppercase tracking-wider text-faint">{f.key}</span>
                        <span className="num text-faint">{list.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {list.slice(0, 8).map(svcChip)}
                        {list.length > 8 && (
                          <button onClick={() => chooseFamily(f.key)} className="rounded-md px-1.5 py-1 text-[10px] text-accent hover:underline">+{list.length - 8} more</button>
                        )}
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              <div className="flex flex-wrap gap-1">{browseRegions.map(regChip)}</div>
            )}
          </div>
        </Card>
      )}

      {/* ── service lens ──────────────────────────────── */}
      {mode === "service" ? (
        !selectedService ? (
          <OnboardingLens
            kind="service"
            items={services.slice(0, 10).map((s) => ({ key: s.id, label: s.name, meta: s.family }))}
            onPick={pickService}
          />
        ) : (
        <>
          <Card className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                {trail.length > 0 && (
                  <div className="mb-1.5 flex min-w-0 flex-wrap items-center gap-1.5 text-[10px] text-faint">
                    <button onClick={goBack} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-0.5 text-muted transition hover:text-ink">
                      <ArrowLeft className="h-3 w-3" /> Back
                    </button>
                    <span className="truncate">
                      {trail.slice(-2).map((sid) => services.find((x) => x.id === sid)?.name).filter(Boolean).join(" → ")}
                      <span className="text-ink"> → {selectedService.name}</span>
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {icons[selectedService.id] ? <img src={icons[selectedService.id]} alt="" className="h-5 w-5" /> : <Boxes className="h-4 w-4 text-accent" />}
                  <h2 className="text-lg font-semibold text-ink">{selectedService.name}</h2>
                  <Badge tone="accent">{selectedService.family}</Badge>
                  {officialReach >= publicRegions.length && <Badge tone="good">everywhere</Badge>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-faint">
                  <span className="rounded border border-line px-1.5 py-0.5">{selectedService.productCount} pricing products</span>
                  <span className="rounded border border-line px-1.5 py-0.5">{num(selectedService.meters)} sampled meters</span>
                  <span className="rounded border border-line px-1.5 py-0.5">id · {selectedService.id}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="num text-2xl font-semibold leading-none text-ink">{officialReach}</div>
                <div className="text-[10px] uppercase tracking-wider text-faint">of {publicRegions.length} public regions</div>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {units.length > 0 ? units.map(([unit, u]) => (
                <div key={unit} className="rounded-lg border border-line bg-surface-2/50 px-2.5 py-1.5 text-[11px]">
                  <span className="num text-ink">{price(u.min)} – {price(u.max)}</span> <span className="text-faint">/ {unit}</span>
                </div>
              )) : <div className="text-[11px] text-faint">No unit prices sampled.</div>}
            </div>
          </Card>


          <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
            <Card className="p-4">
              <SectionHeader eyebrow="Affinity" title="Goes with" desc="Score = footprint ×30 + family ×30 + co-announcements ×8, max two per family. Open to follow the thread, or compare without losing your place." />
              {compare && compareTarget && (
                <div className="mb-3 rounded-xl border border-accent/30 bg-accent/5 p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 text-[11px] text-ink">
                      <span className="font-medium">{selectedService.name}</span>
                      <span className="mx-1 text-faint">×</span>
                      <span className="font-medium">{compareTarget.name}</span>
                      <span className="num ml-2 rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] text-accent">{compare.overlap}% overlap</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => { pickService(compareTarget.id); setCompareId(null); }} className="rounded-md bg-accent px-2 py-1 text-[10px] font-medium text-accent-ink">Focus</button>
                      <button onClick={() => setCompareId(null)} className="rounded-md border border-line px-2 py-1 text-[10px] text-muted hover:text-ink">Clear</button>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted">
                    <span><b className="num text-ink">{compare.shared.length}</b> shared regions</span>
                    <span><b className="num text-ink">{compare.onlyA.length}</b> only here</span>
                    <span><b className="num text-ink">{compare.onlyB.length}</b> only there</span>
                  </div>
                  {compare.shared.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {compare.shared.slice(0, 8).map((slug) => (
                        <span key={slug} className="rounded border border-line bg-surface px-1 py-0.5 text-[9px] text-muted">{regionBySlug.get(slug)?.name ?? slug}</span>
                      ))}
                      {compare.shared.length > 8 && <span className="px-1 py-0.5 text-[9px] text-faint">+{compare.shared.length - 8} more</span>}
                    </div>
                  )}
                </div>
              )}
              <ul className="grid gap-2 sm:grid-cols-2">
                {related.map((r) => (
                  <li key={r.service.id} className={`rounded-xl border bg-surface p-2.5 transition ${compareId === r.service.id ? "border-accent/50" : "border-line hover:border-accent/40"}`}>
                    <button onClick={() => pickService(r.service.id)} className="group block w-full text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-medium text-ink group-hover:text-accent">{r.service.name}</span>
                        <span className="num shrink-0 text-[9px] text-faint">{Math.round(r.score)}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1 text-[9px] text-faint">
                        <span className="rounded bg-surface-2 px-1 py-0.5">{r.shared} shared regions</span>
                        {r.sameFamily && <span className="rounded bg-surface-2 px-1 py-0.5">family</span>}
                        {r.coMention > 0 && <span className="rounded bg-surface-2 px-1 py-0.5">{r.coMention} co-announced</span>}
                      </div>
                      <div className="mt-1.5"><Meter value={r.score} max={100} /></div>
                    </button>
                    <div className="mt-1.5 flex items-center justify-between border-t border-line pt-1.5">
                      <span className="text-[9px] text-faint">open or compare</span>
                      <button onClick={() => setCompareId(r.service.id === compareId ? null : r.service.id)} className={`inline-flex items-center gap-1 text-[9px] transition ${compareId === r.service.id ? "text-accent" : "text-faint hover:text-accent"}`}>
                        <ArrowLeftRight className="h-2.5 w-2.5" /> compare
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            <div className="space-y-4">
              <Card className="p-4">
                <SectionHeader eyebrow="Coverage gaps" title="Missing where peers are" desc="Regions without this service where its closest peers are priced." />
                {gaps.length === 0 ? (
                  <p className="text-[11px] text-faint">No notable gaps - the service follows its peers everywhere sampled.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {gaps.map((g) => (
                      <li key={g.region.slug}>
                        <button onClick={() => pickRegion(g.region.slug)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-line px-2 py-1.5 text-[11px] text-muted transition hover:border-line-strong hover:text-ink">
                          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3 w-3 text-warn" /> {g.region.name}</span>
                          <span className="num text-[9px] text-faint">{g.peers.length} peers present</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>


          <Card className="p-4">
            <SectionHeader
              eyebrow="Region scope"
              title="Footprint"
              desc="Every public region grouped by geography. Click a tile to jump into that region."
              action={<span className="flex items-center gap-2 text-[10px] text-faint"><span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-accent/40 bg-accent/15" /> priced</span><span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-line bg-surface" /> not sampled</span></span>}
            />
            <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
              {footprint.map((g) => (
                <div key={g.geo} className="flex items-start gap-2 border-b border-line/60 py-1.5 last:border-0">
                  <span className="w-[86px] shrink-0 truncate pt-px text-[9px] font-semibold uppercase tracking-[0.12em] text-faint" title={g.geo}>{g.geo}</span>
                  <div className="flex min-w-0 flex-1 flex-wrap gap-x-2.5 gap-y-0.5">
                    {g.list.map(({ region, present }) => (
                      <button
                        key={region.slug}
                        onClick={() => pickRegion(region.slug)}
                        title={`${region.name} · ${present ? "priced here" : "not in sampled prices"} - open region lens`}
                        className={`inline-flex items-center gap-1 text-[10px] transition hover:text-ink ${present ? "text-accent" : "text-faint"}`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${present ? "bg-accent" : "border border-line-strong"}`} />
                        {region.name}
                      </button>
                    ))}
                  </div>
                  <span className="num shrink-0 pt-px text-[9px] text-faint">{g.present}/{g.list.length}</span>
                </div>
              ))}
            </div>
          </Card>
        </>
        )
      ) : !selectedRegion ? (
        <OnboardingLens
          kind="region"
          items={publicRegions.slice(0, 10).map((r) => ({ key: r.slug, label: r.name, meta: r.geography }))}
          onPick={pickRegion}
        />
      ) : (
        /* ── region lens ─────────────────────────────── */
        <>
          <Card className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Globe2 className="h-4 w-4 text-accent" />
                  <h2 className="text-lg font-semibold text-ink">{selectedRegion.name}</h2>
                  <Badge>{selectedRegion.geography}</Badge>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-faint">
                  <span className="rounded border border-line px-1.5 py-0.5">{selectedRegion.physicalLocation}</span>
                  <span className="rounded border border-line px-1.5 py-0.5">{selectedRegion.availabilityZones ? `${selectedRegion.availabilityZones} availability zones` : "no availability zones"}</span>
                  <span className="rounded border border-line px-1.5 py-0.5">slug · {selectedRegion.slug}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="num text-2xl font-semibold leading-none text-ink">{here.length}</div>
                <div className="text-[10px] uppercase tracking-wider text-faint">priced services here</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-muted">
              {nearest[0] && <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-1"><MapPin className="h-3 w-3 text-accent" /> nearest · {nearest[0].region.name} ≈ {num(nearest[0].km)} km</span>}
              {paired && <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-1">paired · {selectedRegion.pairedRegion} ≈ {num(regionDistanceKm(selectedRegion, paired, coords))} km</span>}
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-1">{hereByFamily.length} families present</span>
            </div>
          </Card>

          <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
            <Card className="p-4">
              <SectionHeader eyebrow="Lookup" title="Is it available here?" desc="Check any service against this region - if it's missing, the nearest region that has it is shown." />
              <SearchBox value={check} onChange={setCheck} placeholder="Check a service…" />
              <ul className="mt-2 space-y-1.5">
                {checkResults.map((c) => (
                  <li key={c.service.id} className="rounded-lg border border-line px-2 py-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-ink">{c.service.name}</span>
                      {c.available ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-good/10 px-1.5 py-0.5 text-[9px] font-medium text-good"><Check className="h-2.5 w-2.5" /> available</span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warn/10 px-1.5 py-0.5 text-[9px] font-medium text-warn">not here</span>
                      )}
                    </div>
                    {!c.available && (
                      <div className="mt-0.5 text-[10px] text-faint">
                        {c.near ? <>nearest · <button onClick={() => pickRegion(c.near!.region.slug)} className="text-accent hover:underline">{c.near.region.name}</button> ≈ {num(c.near.km)} km</> : "no priced region found"}
                      </div>
                    )}
                  </li>
                ))}
                {check && checkResults.length === 0 && <li className="py-2 text-center text-[10px] text-faint">No service matches “{check}”.</li>}
                {!check && <li className="py-1 text-[10px] text-faint">Start typing a service name, e.g. “kubernetes”.</li>}
              </ul>
            </Card>

            <Card className="p-4">
              <SectionHeader eyebrow="Composition" title="Family coverage" desc="Priced services here by family." />
              <BarList items={hereByFamily.slice(0, 9).map(([fam, list]) => ({ label: fam, value: list.length }))} />
            </Card>
          </div>

          <Card className="p-4">
            <SectionHeader eyebrow="Available here" title="Services in this region" desc={`All ${here.length} services grouped by family. Click any chip to open it in the service lens.`} />
            <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
              {hereByFamily.map(([fam, list]) => (
                <div key={fam}>
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="font-medium uppercase tracking-wider text-faint">{fam}</span>
                    <span className="num text-faint">{list.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {list.slice(0, 12).map((s) => (
                      <button key={s.id} onClick={() => pickService(s.id)} className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10px] text-muted transition hover:border-accent/40 hover:text-ink">
                        {s.name}
                      </button>
                    ))}
                    {list.length > 12 && <span className="px-1 py-0.5 text-[10px] text-faint">+{list.length - 12}</span>}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <SectionHeader eyebrow="Nearest where available" title="Service alternatives" desc="Popular services missing here, with the closest region that has them - great-circle distance from curated region coordinates." />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-wider text-faint">
                  <tr><th className="py-1 pr-3">Service</th><th className="py-1 pr-3">Nearest region</th><th className="py-1 pr-3 text-right">Distance</th><th className="py-1">Go</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {alternatives.map(({ service, near }) => (
                    <tr key={service.id} className="hover:bg-surface-2/50">
                      <td className="max-w-[220px] truncate py-1.5 pr-3 text-ink">{service.name}</td>
                      <td className="py-1.5 pr-3 text-muted">{near.region.name} <span className="text-faint">· {near.region.geography}</span></td>
                      <td className="num py-1.5 pr-3 text-right text-muted">{num(near.km)} km</td>
                      <td className="py-1.5">
                        <button onClick={() => pickService(service.id)} className="text-[10px] text-accent hover:underline">open</button>
                      </td>
                    </tr>
                  ))}
                  {alternatives.length === 0 && <tr><td colSpan={4} className="py-4 text-center text-faint">Every sampled service is available here.</td></tr>}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="p-4">
            <details>
              <summary className="cursor-pointer select-none text-xs font-semibold text-ink">
                Optional · nearby availability matrix
                <span className="ml-2 font-normal text-muted">where missing services appear across the nearest regions</span>
              </summary>
              <div className="mt-3 overflow-x-auto">
                <Heatmap rows={nearbyMatrix.rows} cols={nearbyMatrix.cols} max={1} format="presence" verticalLabels cellHeight={18} labelWidth={190} colLabelEvery={1} legendLabel="presence" />
              </div>
            </details>
          </Card>
        </>
      )}
    </div>
  );
}

function OnboardingLens({
  kind,
  items,
  onPick,
}: {
  kind: "service" | "region";
  items: { key: string; label: string; meta: string }[];
  onPick: (key: string) => void;
}) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        {kind === "service" ? <Boxes className="h-4 w-4 text-accent" /> : <Globe2 className="h-4 w-4 text-accent" />}
        Pick a {kind} to explore
      </div>
      <p className="mt-1 text-xs text-muted">
        Search above (or press <kbd className="num rounded border border-line px-1 text-[10px]">/</kbd>), or start with one of these:
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {items.map((it) => (
          <button key={it.key} onClick={() => onPick(it.key)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] text-muted transition hover:border-accent/40 hover:text-ink">
            {it.label} <span className="ml-0.5 text-[9px] text-faint">{it.meta}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-[10px] leading-relaxed text-faint">
        {kind === "service"
          ? "Or open “Browse all” to filter services by family - picking a family focuses its busiest service."
          : "Nearest-region math uses curated city-level coordinates, so distances are approximate."}
      </p>
    </Card>
  );
}
