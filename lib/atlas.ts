// Intelligence for the Atlas: service similarity, region proximity and gap finding.
// All pure functions - deterministic, explainable, no model involved.

import type { Region, Service } from "./types";

export type Coords = Record<string, [number, number]>;

export function haversineKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/** Great-circle distance when both regions have coordinates; heuristic fallbacks otherwise. */
export function regionDistanceKm(a: Region, b: Region, coords: Coords): number {
  if (a.slug === b.slug) return 0;
  const ca = coords[a.slug];
  const cb = coords[b.slug];
  if (ca && cb) return haversineKm(ca, cb);
  if (a.geography === b.geography) return 400;
  if (a.pairedRegion === b.name || b.pairedRegion === a.name) return 800;
  return 12000;
}

export const normName = (s: string) =>
  s.toLowerCase().replace(/^azure\s+/, "").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

/** Co-mention graph from the updates feed: product -> product -> count. */
export function buildCoMention(productUpdates: string[][]): Map<string, Map<string, number>> {
  const m = new Map<string, Map<string, number>>();
  const bump = (a: string, b: string) => {
    if (!m.has(a)) m.set(a, new Map());
    const inner = m.get(a)!;
    inner.set(b, (inner.get(b) || 0) + 1);
  };
  for (const products of productUpdates) {
    const ps = [...new Set(products.map(normName))];
    for (const a of ps) for (const b of ps) if (a !== b) bump(a, b);
  }
  return m;
}

/** Best matching update-feed product key for a pricing service name. */
export function matchProduct(serviceName: string, keys: string[]): string | null {
  const n = normName(serviceName);
  if (keys.includes(n)) return n;
  return keys.find((k) => k.startsWith(n) || n.startsWith(k)) ?? null;
}

export type RelatedService = {
  service: Service;
  jaccard: number;
  shared: number;
  sameFamily: boolean;
  coMention: number;
  score: number;
};

export function relatedServices(
  target: Service,
  all: Service[],
  co: Map<string, Map<string, number>>,
  productKeys: string[],
  limit = 12,
): RelatedService[] {
  const targetSet = new Set(target.regions);
  const ka = matchProduct(target.name, productKeys);
  const ranked = all
    .filter((s) => s.id !== target.id)
    .map((s) => {
      const shared = s.regions.filter((r) => targetSet.has(r)).length;
      const union = new Set([...target.regions, ...s.regions]).size;
      const jaccard = union ? shared / union : 0;
      const sameFamily = s.family === target.family;
      const kb = matchProduct(s.name, productKeys);
      const coMention = ka && kb ? co.get(ka)?.get(kb) || 0 : 0;
      // Footprint matters, but ubiquity makes it nearly constant for popular
      // services - so family and co-announcements carry real weight, and the
      // list is diversified with at most two services per family.
      const score = jaccard * 30 + (sameFamily ? 30 : 0) + Math.min(coMention, 5) * 8;
      return { service: s, jaccard, shared, sameFamily, coMention, score };
    })
    .sort((x, y) => y.score - x.score || y.coMention - x.coMention || y.shared - x.shared);
  const perFamily = new Map<string, number>();
  const picked: RelatedService[] = [];
  for (const r of ranked) {
    const n = perFamily.get(r.service.family) || 0;
    if (n >= 2) continue;
    perFamily.set(r.service.family, n + 1);
    picked.push(r);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function nearestAvailable(
  service: Service,
  from: Region,
  regionBySlug: Map<string, Region>,
  coords: Coords,
): { region: Region; km: number } | null {
  let best: { region: Region; km: number } | null = null;
  for (const slug of service.regions) {
    const reg = regionBySlug.get(slug);
    if (!reg || reg.slug === from.slug) continue;
    const km = regionDistanceKm(from, reg, coords);
    if (!best || km < best.km) best = { region: reg, km };
  }
  return best;
}

export function nearestRegions(from: Region, regions: Region[], coords: Coords, limit = 24) {
  return regions
    .filter((r) => r.slug !== from.slug)
    .map((r) => ({ region: r, km: regionDistanceKm(from, r, coords) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

/** Regions where a service is absent but several of its closest peers are present. */
export function serviceGaps(service: Service, peers: Service[], regions: Region[], limit = 8) {
  const have = new Set(service.regions);
  return regions
    .filter((r) => r.kind === "public" && !have.has(r.slug))
    .map((r) => ({ region: r, peers: peers.filter((p) => p.regions.includes(r.slug)) }))
    .filter((x) => x.peers.length >= 3)
    .sort((a, b) => b.peers.length - a.peers.length)
    .slice(0, limit);
}
