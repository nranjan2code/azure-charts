# Azure Charts

**A live, clarity-focused explorer for the Microsoft Azure cloud** - an open replica of [azurecharts.com](https://azurecharts.com), rebuilt as a self-hostable Next.js app on top of refreshable public data.

[![CI](https://github.com/nranjan2code/azure-charts/actions/workflows/ci.yml/badge.svg)](https://github.com/nranjan2code/azure-charts/actions/workflows/ci.yml)
[![refresh-data](https://github.com/nranjan2code/azure-charts/actions/workflows/refresh.yml/badge.svg)](https://github.com/nranjan2code/azure-charts/actions/workflows/refresh.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![React 19](https://img.shields.io/badge/React-19-087ea4)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8)
![Node 22+](https://img.shields.io/badge/Node-22%2B-5fa04e)

---

Azure moves fast and its surface is enormous. Azure Charts turns Microsoft's public endpoints into dense, legible charts: **what changed, where it runs, what it costs, what is coming, what is leaving, and how to learn it**.

All live data comes from public Microsoft endpoints (no credentials required), is normalized into JSON snapshots by a small Node pipeline, and is kept fresh by a scheduled GitHub Actions workflow.

## Sections

| Route | What you get |
| --- | --- |
| `/` | Live dashboard: cloud pulse, signals ticker, section shortcuts |
| `/updates` | **Signals** - every announcement, preview, launch and retirement, searchable and filterable |
| `/overview` | **Services** - service directory with real price ranges, regional reach and SKU details |
| `/heatmap` | **Heat Maps** - activity over time and family × region reach, with region multi-select |
| `/atlas` | **Intelligent Atlas** - pick a service to see what ships with it; pick a region to see what's available there and the nearest region for anything missing |
| `/lifecycle` | **Lifecycle** - previews, GA and retirements as a board and a timeline |
| `/regions` | **Regions & Geos** - geographies, pairings, availability zones, region compare |
| `/presence` | **Presence** - service × region dot matrix and leaderboards |
| `/learning` | **Learning** - Microsoft Learn modules, paths, certifications and exams, ranked by popularity |
| `/solutions` | **Solutions** - architecture references and quickstart template families |
| `/perspectives` | **Perspectives** - affinity, compliance and versatility maps derived from signals |
| `/pricing` | **Price Explorer** - compare entry prices across up to 4 regions and drill into live SKU meters |
| `/sla` | **SLA** - service level agreements at a glance, with official links |
| `/macro` | **MacroState** - the whole cloud in aggregate, plus the source ledger |
| `/quiz` | A quiz generated from the live data |
| `/about` | Provenance, freshness and pipeline details |

## Data sources

Everything is public and refreshable:

| Source | Used for |
| --- | --- |
| [Azure Updates RSS](https://www.microsoft.com/releasecommunications/api/v2/azure/rss) | Signals feed, lifecycle, perspectives |
| [Azure Retail Prices API](https://prices.azure.com/api/retail/prices) | Services, price ranges, regional presence, live SKU prices |
| [Azure regions list](https://learn.microsoft.com/en-us/azure/reliability/regions-list) | Regions, geographies, pairings, availability zones |
| [Microsoft Learn Catalog API](https://learn.microsoft.com/api/catalog/) | Modules, paths, certifications, exams, products |
| [Microsoft Learn search API](https://learn.microsoft.com/api/search) | Architecture references |
| [Azure Status RSS](https://azure.status.microsoft/en-us/status/feed/) | Service incidents |
| [Azure quickstart templates](https://github.com/Azure/azure-quickstart-templates) | ARM/Bicep template families |
| Curated (`data/curated/`) | SLA table and region coordinates - Microsoft publishes these as documents, not data |

The price catalog is swept in full (~965k records, 190 services, 117 regions). Prices are sampled retail USD meters - indicative, not quotes. The SLA table and region coordinates are hand-maintained and labeled as curated in the UI.

## Quick start

```bash
npm install
npm run refresh     # pull live data into ./data (snapshots are seeded in the repo)
npm run dev         # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

Requires Node 22+.

## Keeping data fresh

All views read JSON snapshots from `data/`. `scripts/refresh.mjs` fetches Microsoft's public endpoints, normalizes them and writes new snapshots atomically; pages revalidate every 5 minutes, so fresh data appears without a redeploy.

```bash
npm run refresh                                  # all sources
npm run refresh:fast                             # updates + status only
node scripts/refresh.mjs --only=prices --price-pages=60
AZURE_PRICE_PAGES=1000 node scripts/refresh.mjs --only=prices   # full catalog sweep
```

From the running app:

```bash
curl -X POST http://localhost:3000/api/refresh                    # dev: open
curl -X POST -H "Authorization: Bearer $REFRESH_TOKEN" \
     "http://localhost:3000/api/refresh?only=updates"             # prod with token
curl http://localhost:3000/api/refresh                            # current ledger
```

Set `REFRESH_TOKEN` in production to protect the refresh endpoint. The bundled workflow (`.github/workflows/refresh.yml`) refreshes and commits the snapshots every 6 hours; cron works too:

```cron
0 */6 * * * cd /path/to/app && npm run refresh
```

## Architecture

```
Microsoft public endpoints
        │  scripts/refresh.mjs   (plain Node, no SDKs)
        ▼
data/*.json snapshots + data/meta.json ledger
        │  lib/data.ts           (per-request fs reads, React cache())
        ▼
app/**/page.tsx (server)  →  app/**/view.tsx (client: filters, drawers, heat maps)
        │
components/ (shell, UI kit, SVG charts, explorer kit)   lib/ (types, analytics, atlas)
```

- **Next.js 16** App Router, **React 19**, **TypeScript** strict, **Tailwind CSS 4**
- Charts are hand-rolled SVG - **no chart library**
- Live price detail via `/api/prices` (server-side proxy, 10-minute cache); everything else is snapshot-backed
- Self-contained: no database, no external services

## Project docs

- [`AGENTS.md`](AGENTS.md) - conventions for contributors and AI coding agents
- [`SKILLS.md`](SKILLS.md) - playbook: using, refreshing, extending, troubleshooting
- [`HANDOVER.md`](HANDOVER.md) - current state, decisions, known limitations, next steps

## Notes

Inspired by [azurecharts.com](https://azurecharts.com) by Aleksei Polkovnikov. This is an independent, unaffiliated replica for exploration and learning.

Not affiliated with Microsoft. Azure, Microsoft Learn and related marks belong to Microsoft Corporation. Prices and SLAs are indicative - always verify against official sources.
