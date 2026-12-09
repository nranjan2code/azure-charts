// Derived intelligence computed from the raw snapshots. Everything here is
// deterministic and explainable - no invented numbers.

import type { LearningSnapshot, PricesSnapshot, Region, UpdateItem } from "./types";
import { clamp } from "./format";

export type Bucket = { key: string; label: string; count: number };

export function countBy<T>(items: T[], key: (t: T) => string | string[] | null | undefined): Bucket[] {
  const map = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    const keys = Array.isArray(k) ? k : k ? [k] : [];
    for (const kk of keys) map.set(kk, (map.get(kk) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ key: label, label, count }))
    .sort((a, b) => b.count - a.count);
}

export type UpdateKind = "launched" | "preview" | "retirement" | "development" | "update";

export function updateKind(u: UpdateItem): UpdateKind {
  const s = `${u.status} ${u.title}`.toLowerCase();
  if (/retir/.test(s)) return "retirement";
  if (/preview/.test(s)) return "preview";
  if (/development|roadmap|planned/.test(s)) return "development";
  if (/launch|generally available|^ga\b|available/.test(s)) return "launched";
  return "update";
}

export const KIND_LABEL: Record<UpdateKind, string> = {
  launched: "Launched / GA",
  preview: "In preview",
  retirement: "Retirements",
  development: "In development",
  update: "Updates",
};

export function updateStats(items: UpdateItem[]) {
  const kinds = countBy(items, (u) => updateKind(u));
  const byArea = countBy(items, (u) => u.areas);
  const byProduct = countBy(items, (u) => u.products);
  const latest = items.reduce((m, u) => (u.date > m ? u.date : m), "");
  const dates = items.map((u) => u.date).sort();
  const spanDays = dates.length ? Math.max(1, Math.round((Date.parse(dates.at(-1)!) - Date.parse(dates[0])) / 86400000)) : 0;
  return {
    total: items.length,
    latest,
    spanDays,
    perDay: spanDays ? +(items.length / spanDays).toFixed(1) : items.length,
    kinds: Object.fromEntries(kinds.map((k) => [k.key, k.count])) as Record<string, number>,
    byArea,
    byProduct,
  };
}

/** Updates bucketed per ISO-ish week, newest last. */
export function weekly(items: UpdateItem[], weeks = 12) {
  const now = items.reduce((m, u) => Math.max(m, Date.parse(u.date)), Date.now());
  const weekMs = 7 * 86400000;
  const buckets: { label: string; start: number; count: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = now - i * weekMs;
    buckets.push({ label: new Date(start).toISOString().slice(0, 10), start, count: 0 });
  }
  for (const u of items) {
    const t = Date.parse(u.date);
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (t >= buckets[i].start - weekMs) {
        buckets[i].count++;
        break;
      }
    }
  }
  return buckets;
}

/** Product × week activity matrix (rows = busiest products). */
export function activityMatrix(items: UpdateItem[], weeks = 12, limit = 18) {
  const top = countBy(items, (u) => u.products).slice(0, limit).map((b) => b.key);
  const cols = weekly(items, weeks);
  const now = items.reduce((m, u) => Math.max(m, Date.parse(u.date)), Date.now());
  const weekIndex = (t: number) => clamp(Math.floor((weeks * 7 * 86400000 - (now - t)) / (7 * 86400000)), 0, weeks - 1);
  const rows = top.map((product) => ({
    label: product,
    values: cols.map(() => 0),
    total: 0,
  }));
  const idx = new Map(rows.map((r, i) => [r.label, i]));
  for (const u of items) {
    const wi = weekIndex(Date.parse(u.date));
    for (const p of u.products) {
      const ri = idx.get(p);
      if (ri !== undefined) {
        rows[ri].values[wi]++;
        rows[ri].total++;
      }
    }
  }
  return { rows, cols: cols.map((c) => c.label) };
}

export function lifecycle(items: UpdateItem[]) {
  const group = (k: UpdateKind) => items.filter((u) => updateKind(u) === k).sort((a, b) => b.date.localeCompare(a.date));
  return { previews: group("preview"), launched: group("launched"), retirements: group("retirement"), development: group("development") };
}

/** Products that tend to move together in the same announcements. */
export function affinity(items: UpdateItem[], limit = 20) {
  const pairs = new Map<string, number>();
  const solo = new Map<string, number>();
  for (const u of items) {
    const ps = [...new Set(u.products)].slice(0, 8);
    for (const p of ps) solo.set(p, (solo.get(p) || 0) + 1);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const k = [ps[i], ps[j]].sort().join(" × ");
      pairs.set(k, (pairs.get(k) || 0) + 1);
    }
  }
  return [...pairs.entries()]
    .map(([k, n]) => {
      const [a, b] = k.split(" × ");
      return { a, b, count: n, score: n / Math.sqrt((solo.get(a) || 1) * (solo.get(b) || 1)) };
    })
    .sort((x, y) => y.score - x.score || y.count - x.count)
    .slice(0, limit);
}

const COMPLIANCE_HINT = /compliance|governance|security|identity|policy|sovereign|privacy|protect|defender|sentinel|purview/i;

export function productProfiles(items: UpdateItem[]) {
  const map = new Map<string, { product: string; updates: number; areas: Set<string>; compliance: number; dates: string[]; titles: string[] }>();
  for (const u of items) {
    for (const p of u.products) {
      let x = map.get(p);
      if (!x) { x = { product: p, updates: 0, areas: new Set(), compliance: 0, dates: [], titles: [] }; map.set(p, x); }
      x.updates++;
      x.dates.push(u.date);
      u.areas.forEach((a) => x.areas.add(a));
      if (COMPLIANCE_HINT.test(u.categories.join(" ")) || COMPLIANCE_HINT.test(u.title)) x.compliance++;
      if (x.titles.length < 3) x.titles.push(u.title);
    }
  }
  const all = [...map.values()].map((x) => ({
    product: x.product,
    updates: x.updates,
    areas: x.areas.size,
    areaList: [...x.areas].sort(),
    compliance: x.compliance,
    latest: x.dates.sort().at(-1)!,
    titles: x.titles,
  }));
  return {
    versatile: [...all].sort((a, b) => b.areas - a.areas || b.updates - a.updates),
    compliance: [...all].filter((x) => x.compliance > 0).sort((a, b) => b.compliance - a.compliance),
    all,
  };
}

/** Region → how many priced services are present there. */
export function presence(prices: PricesSnapshot, regions: Region[]) {
  const perRegion = new Map<string, number>();
  for (const s of prices.services) for (const r of s.regions) perRegion.set(r, (perRegion.get(r) || 0) + 1);
  const official = regions
    .map((r) => ({ ...r, services: perRegion.get(r.slug) || 0 }))
    .sort((a, b) => b.services - a.services);
  return { official, perRegion, matched: official.filter((r) => r.services > 0).length };
}

export function learningStats(l: LearningSnapshot) {
  const minutes = l.modules.reduce((n, m) => n + (m.minutes || 0), 0);
  return {
    modules: l.modules.length,
    paths: l.paths.length,
    certifications: l.certifications.length,
    exams: l.exams.length,
    hours: Math.round(minutes / 60),
    byLevel: countBy(l.modules, (m) => m.levels || "unspecified"),
    byRole: countBy(l.modules, (m) => m.roles || "unspecified"),
    top: [...l.modules].sort((a, b) => b.popularity - a.popularity).slice(0, 10),
  };
}

/** Explainable "insight scores" per service, 0-100, used by the heat map page. */
export function serviceInsights(prices: PricesSnapshot, items: UpdateItem[]) {
  const upd = countBy(items, (u) => u.products);
  const updMap = new Map(upd.map((u) => [u.key.toLowerCase(), u.count]));
  const maxRegions = Math.max(1, ...prices.services.map((s) => s.regions.length));
  const maxMeters = Math.max(1, ...prices.services.map((s) => s.meters));
  return prices.services.map((s) => {
    const hits = updMap.get(s.name.toLowerCase()) || 0;
    const reach = clamp(Math.round((s.regions.length / maxRegions) * 100), 0, 100);
    const depth = clamp(Math.round((Math.log10(1 + s.meters) / Math.log10(1 + maxMeters)) * 100), 0, 100);
    const momentum = clamp(hits * 12, 0, 100);
    return { service: s.name, id: s.id, reach, depth, momentum, updates: hits, regions: s.regions.length };
  });
}

export function familySummary(prices: PricesSnapshot) {
  return countBy(prices.services, (s) => s.family)
    .map((f) => {
      const svcs = prices.services.filter((s) => s.family === f.key);
      return { ...f, regions: Math.max(...svcs.map((s) => s.regions.length), 0), meters: svcs.reduce((n, s) => n + s.meters, 0) };
    })
    .sort((a, b) => b.count - a.count);
}
