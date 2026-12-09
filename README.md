# Azure Charts - live Azure cloud explorer

An open replica of [azurecharts.com](https://azurecharts.com): a clarity-focused dashboard for the Microsoft Azure cloud, built on live public data with a refresh pipeline that keeps it current.

Sections: **Signals** (updates feed) · **Services** overview · **Heat Maps** (activity × time, family × region reach) · **Atlas** (cross-linked intelligent explorer: what a service ships with, what a region offers, nearest region for anything missing) · **Lifecycle** board · **Regions & Geos** · **Presence** · **Learning** explorer · **Solutions** & templates · **Perspectives** (affinity / compliance / versatility) · **SLA** · **MacroState** · **Quiz**.

## Quick start

```bash
npm install
npm run refresh     # pull live data into ./data (already seeded in this repo)
npm run dev         # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

## Keeping it up to date

All views read JSON snapshots from `data/`. `scripts/refresh.mjs` fetches Microsoft's public endpoints, normalizes them and writes new snapshots atomically; pages revalidate every 5 minutes, so fresh data shows up without a redeploy.

```bash
npm run refresh                                  # all sources
node scripts/refresh.mjs --only=updates,status    # subset
node scripts/refresh.mjs --only=prices --price-pages=60
```

Or from the running app:

```bash
curl -X POST http://localhost:3000/api/refresh
curl -X POST "http://localhost:3000/api/refresh?only=updates"
curl http://localhost:3000/api/refresh            # current snapshot metadata
```

Schedule it with cron (`0 */6 * * * cd /path/to/app && npm run refresh`), CI, or any job runner.
A ready-made GitHub Actions workflow lives in `.github/workflows/refresh.yml` (every 6 hours, commits new snapshots).
Set `REFRESH_TOKEN` in production to require `Authorization: Bearer <token>` on the refresh endpoint.

## Live data sources

| Source | Used for |
| --- | --- |
| Azure Updates RSS | signals feed, lifecycle, perspectives |
| Azure Retail Prices API | services, price ranges, regional presence |
| Microsoft Learn regions list | regions, geographies, pairings, AZs |
| Microsoft Learn Catalog API | modules, paths, certifications, exams, products |
| Microsoft Learn search API | architecture references |
| Azure Status RSS | service incidents |
| GitHub quickstart templates | ARM/Bicep template families |
| Azure SLAs (curated) | SLA browser - Microsoft publishes these as documents, not data |

## Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · hand-rolled SVG charts · zero chart dependencies.

```
app/          routes (each section has a server page + client view)
components/   shell (header, palette, ticker), ui kit, charts, explorer kit
lib/          data access, analytics, types, formatting
scripts/      refresh pipeline
data/         JSON snapshots + curated/sla.json
```

## Notes

- Not affiliated with Microsoft. Inspired by azurecharts.com by Aleksei Polkovnikov.
- Prices are sampled retail USD meters - indicative, not quotes. SLAs are curated; verify at the official pages.
- The price scan pages the API in parallel (`--price-pages`, default 150 pages ≈ 150k records). The scheduled workflow sweeps the whole catalog with `AZURE_PRICE_PAGES=1000`; the scan stops automatically at the end of the catalog.
