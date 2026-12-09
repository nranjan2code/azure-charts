#!/usr/bin/env node
/**
 * Azure Charts - data refresh pipeline
 *
 * Pulls live Azure data from public sources and writes normalized snapshots
 * into ./data. Run manually (`npm run refresh`) or on a schedule (cron / CI /
 * POST /api/refresh from the app).
 *
 * Usage:
 *   node scripts/refresh.mjs                    # all sources
 *   node scripts/refresh.mjs --only=updates,status
 *   node scripts/refresh.mjs --only=prices --price-pages=60
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const CURATED = path.join(DATA, "curated");
fs.mkdirSync(DATA, { recursive: true });

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.join("=") || "true"];
  }),
);
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const PRICE_PAGES = Number(args["price-pages"] || process.env.AZURE_PRICE_PAGES || 150);
const UA = { "user-agent": "azure-charts-replica/1.0 (+data refresh)" };

const SOURCES = {
  updates: { label: "Azure Updates", url: "https://www.microsoft.com/releasecommunications/api/v2/azure/rss" },
  prices: { label: "Azure Retail Prices", url: "https://prices.azure.com/api/retail/prices" },
  regions: { label: "Azure Regions", url: "https://learn.microsoft.com/en-us/azure/reliability/regions-list" },
  learning: { label: "Microsoft Learn Catalog", url: "https://learn.microsoft.com/api/catalog/" },
  products: { label: "Microsoft Learn Products", url: "https://learn.microsoft.com/api/catalog/?type=products" },
  status: { label: "Azure Status", url: "https://azure.status.microsoft/en-us/status/feed/" },
  solutions: { label: "Azure Architecture Center (search)", url: "https://learn.microsoft.com/api/search" },
  templates: { label: "Azure Quickstart Templates", url: "https://github.com/Azure/azure-quickstart-templates" },
  sla: { label: "Azure SLAs (curated)", url: "https://azure.microsoft.com/en-us/support/legal/sla/" },
};

// ---------------------------------------------------------------- utilities
const log = (...m) => console.log(...m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, { json = false, tries = 3, timeout = 45000 } = {}) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      const text = await res.text();
      return json ? JSON.parse(text) : text;
    } catch (e) {
      lastErr = e;
      await sleep(400 * (i + 1));
    }
  }
  throw lastErr;
}

function writeSnapshot(name, payload) {
  const file = path.join(DATA, `${name}.json`);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload));
  fs.renameSync(tmp, file);
  return payload;
}

const decode = (s = "") =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();

const stripTags = (s = "") => decode(s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));

function rssItems(xml) {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  return items.map((raw) => {
    const tag = (name) => {
      const m = raw.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
      return m ? decode(m[1]) : "";
    };
    const categories = [...raw.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((m) => decode(m[1]));
    return {
      id: tag("guid") || tag("link"),
      title: tag("title"),
      link: tag("link"),
      description: stripTags(tag("description")),
      categories,
      date: new Date(tag("pubDate").replace(/\sZ$/, " GMT")).toISOString(),
    };
  });
}

const CONCURRENCY = 6;
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return out;
}

// ---------------------------------------------------------------- sources
async function refreshUpdates() {
  const xml = await get(SOURCES.updates.url);
  const items = rssItems(xml).slice(0, 500).map((it) => {
    const cats = it.categories;
    const status =
      cats.find((c) => /^(Launched|Preview|In preview|Retirement|Retired|In development|Generally Available)/i.test(c)) ||
      (it.title.match(/^\[([^\]]+)\]/)?.[1] ?? "Update");
    const title = it.title.replace(/^\[[^\]]+\]\s*/, "");
    const areas = cats.filter((c) =>
      /^(AI|Analytics|Compute|Containers|Data|Databases|DevOps|Hybrid|Integration|Internet of Things|Management|Media|Migration|Mobile|Networking|Security|Storage|Web|Identity|Governance|Serverless|Edge|Linux|SAP)/i.test(c),
    );
    const GENERIC = /^(Feature|Features|Services|Updates|Microsoft Ignite|Launched|In preview|Preview|In development|Retirements|Generally available|Update)$/i;
    const products = cats.filter((c) => !areas.includes(c) && !GENERIC.test(c));
    return { ...it, title, status, areas, products };
  });
  return writeSnapshot("updates", { fetchedAt: new Date().toISOString(), source: SOURCES.updates.url, items });
}

async function refreshPrices() {
  const services = new Map();
  const locations = new Map();
  let scanned = 0;

  function addItem(it) {
    scanned++;
    if (it.armRegionName) locations.set(it.armRegionName, it.location);
    let s = services.get(it.serviceName);
    if (!s) {
      s = { name: it.serviceName, family: it.serviceFamily, regions: new Set(), products: new Set(), meters: 0, units: new Map(), samples: [] };
      services.set(it.serviceName, s);
    }
    s.meters++;
    if (it.armRegionName) s.regions.add(it.armRegionName);
    s.products.add(it.productName);
    const unit = it.unitOfMeasure || "unit";
    const price = it.retailPrice;
    if (typeof price === "number" && price > 0) {
      const cur = s.units.get(unit) || { min: Infinity, max: 0 };
      cur.min = Math.min(cur.min, price);
      cur.max = Math.max(cur.max, price);
      s.units.set(unit, cur);
    }
    if (s.samples.length < 4 && it.skuName && !s.samples.some((x) => x.sku === it.skuName)) {
      s.samples.push({ sku: it.skuName, product: it.productName, price, unit, region: it.armRegionName });
    }
  }

  // The API's NextPageLink starts returning HTTP 400 after a few pages, so page
  // explicitly with $skip. Pages are fetched in parallel batches; a short page
  // (or a 400 past the end of the catalog) ends the scan.
  const CONC = 5;
  let ended = false;
  for (let start = 0; start < PRICE_PAGES && !ended; start += CONC) {
    const pages = Array.from({ length: Math.min(CONC, PRICE_PAGES - start) }, (_, i) => start + i);
    const results = await Promise.all(
      pages.map(async (page) => {
        try {
          const data = await get(`${SOURCES.prices.url}?$top=1000&$skip=${page * 1000}`, { json: true, tries: 2 });
          return { page, items: data.Items || [] };
        } catch (e) {
          return { page, items: null, error: String(e.message || e) };
        }
      }),
    );
    for (const r of results) {
      if (r.items === null) {
        if (/HTTP 400/.test(r.error)) { ended = true; continue; }
        log(`  prices: page ${r.page + 1} failed (${r.error}) - skipping`);
        continue;
      }
      if (r.items.length < 1000) ended = true;
      for (const it of r.items) addItem(it);
    }
    log(`  prices: ${Math.min((start + CONC) * 1000, scanned)} items scanned, ${services.size} services, ${locations.size} regions`);
  }

  const out = [...services.values()]
    .map((s) => ({
      id: s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      name: s.name,
      family: s.family || "Other",
      regions: [...s.regions].sort(),
      productCount: s.products.size,
      meters: s.meters,
      units: Object.fromEntries([...s.units].map(([u, v]) => [u, { min: +v.min.toFixed(4), max: +v.max.toFixed(4) }])),
      samples: s.samples,
    }))
    .sort((a, b) => b.meters - a.meters);
  return writeSnapshot("services", {
    fetchedAt: new Date().toISOString(),
    source: SOURCES.prices.url,
    scannedItems: scanned,
    currency: "USD",
    regions: Object.fromEntries([...locations].sort()),
    services: out,
  });
}

function tableRows(html) {
  const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((m) => m[0]);
  const rows = [];
  for (const t of tables) {
    for (const tr of t.match(/<tr>[\s\S]*?<\/tr>/g) || []) {
      const cells = [...tr.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((m) => stripTags(m[1]));
      if (cells.length >= 6) rows.push(cells);
    }
  }
  return rows;
}

async function refreshRegions() {
  const html = await get(SOURCES.regions.url);
  const regions = tableRows(html).map(([name, az, paired, physical, geo, slug]) => {
    const s = slug.toLowerCase();
    const kind = s.startsWith("usgov") ? "government" : s.startsWith("china") ? "china" : "public";
    return {
      slug: s,
      name,
      availabilityZones: az === "N/A" ? 0 : Number(az) || 0,
      pairedRegion: paired === "N/A" ? null : paired,
      physicalLocation: physical,
      geography: geo,
      kind,
    };
  });
  const seen = new Set();
  const unique = regions.filter((r) => r.slug && !seen.has(r.slug) && seen.add(r.slug));
  return writeSnapshot("regions", { fetchedAt: new Date().toISOString(), source: SOURCES.regions.url, regions: unique });
}

const AZ_PRODUCT = /^azure/;
function flattenProducts(nodes, out = []) {
  for (const n of nodes || []) {
    out.push({ id: n.id, name: n.name });
    flattenProducts(n.children, out);
  }
  return out;
}

async function refreshLearning() {
  const [mods, paths, certs, exams, prod] = await Promise.all([
    get("https://learn.microsoft.com/api/catalog/?type=modules&locale=en-us", { json: true, timeout: 180000 }),
    get("https://learn.microsoft.com/api/catalog/?type=learningPaths&locale=en-us", { json: true, timeout: 180000 }),
    get("https://learn.microsoft.com/api/catalog/?type=certifications&locale=en-us", { json: true }),
    get("https://learn.microsoft.com/api/catalog/?type=exams&locale=en-us", { json: true }),
    get("https://learn.microsoft.com/api/catalog/?type=products&locale=en-us", { json: true }),
  ]);
  const products = flattenProducts(prod.products);
  writeSnapshot("products", { fetchedAt: new Date().toISOString(), source: SOURCES.products.url, products: products.filter((p) => AZ_PRODUCT.test(p.id)) });

  const isAzure = (x) => (x.products || []).some((p) => AZ_PRODUCT.test(p));
  const mod = mods.modules.filter(isAzure).map((m) => ({
    uid: m.uid, title: m.title, summary: m.summary, url: m.url, minutes: m.duration_in_minutes,
    levels: m.levels, roles: m.roles, products: m.products.filter((p) => AZ_PRODUCT.test(p)),
    subjects: m.subjects, popularity: +(m.popularity || 0).toFixed(4), modified: m.last_modified, icon: m.icon_url,
  }));
  const lp = paths.learningPaths.filter(isAzure).map((p) => ({
    uid: p.uid, title: p.title, summary: p.summary, url: p.url, minutes: p.duration_in_minutes,
    levels: p.levels, roles: p.roles, products: (p.products || []).filter((x) => AZ_PRODUCT.test(x)),
    popularity: +(p.popularity || 0).toFixed(4), icon: p.icon_url, modules: p.modules?.length || 0,
  }));
  const keepCert = (c) => /azure/i.test(c.title) || isAzure(c);
  const cer = certs.certifications.filter(keepCert).map((c) => ({ uid: c.uid, title: c.title, url: c.url, levels: c.levels, roles: c.roles, products: (c.products || []).filter((x) => AZ_PRODUCT.test(x)), exams: (c.exams || []).length }));
  const exm = exams.exams.filter(keepCert).map((e) => ({ uid: e.uid, title: e.title, url: e.url, levels: e.levels, products: (e.products || []).filter((x) => AZ_PRODUCT.test(x)), duration: e.duration_in_minutes }));
  return writeSnapshot("learning", { fetchedAt: new Date().toISOString(), source: SOURCES.learning.url, modules: mod, paths: lp, certifications: cer, exams: exm });
}

async function refreshStatus() {
  const xml = await get(SOURCES.status.url);
  return writeSnapshot("status", { fetchedAt: new Date().toISOString(), source: SOURCES.status.url, incidents: rssItems(xml).map((i) => ({ ...i, id: i.id || i.link, title: stripTags(i.title), description: stripTags(i.description) })) });
}

const SOLUTION_QUERIES = [
  ["AI & ML", "reference architecture azure ai"],
  ["Data", "azure data architecture reference"],
  ["Web", "azure web application architecture"],
  ["Security", "azure security architecture"],
  ["Networking", "azure hub spoke network architecture"],
  ["Containers", "azure kubernetes reference architecture"],
  ["Migration", "azure migration architecture"],
  ["Serverless", "azure serverless architecture"],
  ["Analytics", "azure analytics architecture"],
  ["Landing zones", "azure landing zone architecture"],
  ["Well-Architected", "azure well-architected framework"],
  ["Hybrid", "azure hybrid cloud architecture"],
];

async function refreshSolutions() {
  const seen = new Map();
  for (const [category, q] of SOLUTION_QUERIES) {
    const url = `https://learn.microsoft.com/api/search?search=${encodeURIComponent(q)}&locale=en-us&$top=10`;
    try {
      const data = await get(url, { json: true });
      for (const r of data.results || []) {
        if (!r.url?.includes("learn.microsoft.com") || seen.has(r.url)) continue;
        seen.set(r.url, { title: r.title, url: r.url, description: stripTags(r.description || "").slice(0, 240), category });
      }
    } catch (e) {
      log(`  solutions query failed (${category}): ${e.message}`);
    }
    await sleep(150);
  }
  return writeSnapshot("solutions", { fetchedAt: new Date().toISOString(), source: SOURCES.solutions.url, items: [...seen.values()] });
}

async function refreshTemplates() {
  const repo = "https://github.com/Azure/azure-quickstart-templates";
  const html = await get(repo);
  const top = [...new Set([...html.matchAll(/href="\/Azure\/azure-quickstart-templates\/tree\/master\/([a-z0-9-]+)"/g)].map((m) => m[1]))];
  const groups = [];
  for (const dir of top.filter((d) => !["test"].includes(d)).slice(0, 8)) {
    try {
      const page = await get(`${repo}/tree/master/${dir}`);
      const names = [...new Set([...page.matchAll(new RegExp(`href="/Azure/azure-quickstart-templates/tree/master/${dir}/([a-zA-Z0-9._-]+)"`, "g"))].map((m) => m[1]))]
        .filter((n) => !n.startsWith("."))
        .slice(0, 80);
      groups.push({ name: dir, url: `${repo}/tree/master/${dir}`, templates: names.map((n) => ({ name: n, url: `${repo}/tree/master/${dir}/${n}` })) });
    } catch (e) {
      log(`  templates group failed (${dir}): ${e.message}`);
    }
    await sleep(150);
  }
  return writeSnapshot("templates", { fetchedAt: new Date().toISOString(), source: repo, groups });
}

function refreshSla() {
  const file = path.join(CURATED, "sla.json");
  if (!fs.existsSync(file)) throw new Error(`missing curated SLA file: ${file}`);
  const curated = JSON.parse(fs.readFileSync(file, "utf8"));
  return writeSnapshot("sla", { fetchedAt: new Date().toISOString(), source: SOURCES.sla.url, curated: curated.curated, services: curated.services });
}

// ---------------------------------------------------------------- runner
const RUNNERS = {
  updates: refreshUpdates,
  prices: refreshPrices,
  regions: refreshRegions,
  learning: refreshLearning,
  status: refreshStatus,
  solutions: refreshSolutions,
  templates: refreshTemplates,
  sla: refreshSla,
};
// products is written by learning
const META_FILE = path.join(DATA, "meta.json");
function readMeta() {
  try { return JSON.parse(fs.readFileSync(META_FILE, "utf8")); } catch { return { sources: {} }; }
}

async function main() {
  const wanted = Object.keys(RUNNERS).filter((k) => !ONLY || ONLY.has(k) || (k === "learning" && ONLY.has("products")));
  const meta = readMeta();
  const results = [];
  for (const name of wanted) {
    const started = Date.now();
    log(`\n▶ ${name} (${SOURCES[name]?.label || name})`);
    try {
      await RUNNERS[name]();
      results.push({ name, status: "ok" });
      log(`✔ ${name} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
    } catch (e) {
      results.push({ name, status: "error", error: String(e.message || e) });
      log(`✖ ${name}: ${e.message}`);
    }
  }
  // rebuild meta from the snapshot files on disk
  const now = new Date().toISOString();
  const counts = {
    updates: (r) => r.items?.length,
    services: (r) => r.services?.length,
    regions: (r) => r.regions?.length,
    learning: (r) => (r.modules?.length || 0) + (r.paths?.length || 0) + (r.certifications?.length || 0) + (r.exams?.length || 0),
    products: (r) => r.products?.length,
    status: (r) => r.incidents?.length,
    solutions: (r) => r.items?.length,
    templates: (r) => r.groups?.reduce((n, g) => n + g.templates.length, 0),
    sla: (r) => r.services?.length,
  };
  const snapNames = { updates: "updates", prices: "services", regions: "regions", learning: "learning", products: "products", status: "status", solutions: "solutions", templates: "templates", sla: "sla" };
  for (const [src, snap] of Object.entries(snapNames)) {
    const file = path.join(DATA, `${snap}.json`);
    if (!fs.existsSync(file)) continue;
    const json = JSON.parse(fs.readFileSync(file, "utf8"));
    const run = results.find((r) => r.name === src || (src === "products" && r.name === "learning"));
    const prev = meta.sources?.[src] || {};
    meta.sources = meta.sources || {};
    meta.sources[src] = {
      label: SOURCES[src]?.label || src,
      url: SOURCES[src]?.url,
      snapshot: `${snap}.json`,
      fetchedAt: json.fetchedAt || now,
      count: counts[snap] ? counts[snap](json) : undefined,
      status: run ? run.status : prev.status || "ok",
      error: run?.error,
    };
  }
  meta.generatedAt = now;
  writeSnapshot("meta", meta);
  log("\n── summary ──");
  for (const r of results) log(` ${r.status === "ok" ? "✔" : "✖"} ${r.name}${r.error ? `: ${r.error}` : ""}`);
  log(`\nSnapshots written to ${DATA}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
