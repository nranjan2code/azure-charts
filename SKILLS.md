# SKILLS.md

A playbook of the concrete skills this project supports - how to use it, keep it fresh, and extend it. Each skill lists when it applies and the exact steps.

---

## 1. Explore the cloud (end-user skill)

**Use when:** you want to find a service, check a region, or discover what ships together.

| Task | Where | How |
| --- | --- | --- |
| Find any service | `/overview` | Search by name/SKU; filter by family; open a row for price ranges, sample meters and priced regions |
| Check what a region offers | `/atlas` → Region lens | Search the region, read "priced services here", grouped services, family coverage |
| Is service X in region Y? | `/atlas` → Region lens → "Is it available here?" | Type the service: green = available, otherwise nearest region + distance |
| Nearest region for a missing service | `/atlas` → Region lens → "Service alternatives" | Table sorted by great-circle distance |
| What goes with a service | `/atlas` → Service lens | "Goes with" affinity cards, coverage gaps, footprint directory |
| Compare without losing context | `/atlas` → "compare" on an affinity card | Intersection panel (overlap %, shared regions); Focus commits, Clear dismisses |
| Follow a thread | `/atlas` | Click any affinity card or region tile, then use Back / the trail |
| Live SKU pricing | `/pricing` | Pick a service + up to 4 regions; compare entry/median prices; filter meters |
| Latest announcements | `/updates` | Filter by status/area/product, search text |
| Previews / GA / retirements | `/lifecycle` | Board or timeline feed |
| SLA of a service | `/sla` | Search or category filter; always verify at the linked official page |
| Learning material | `/learning` | Tabs for modules/paths/certs/exams, filter by level/role/product |
| Big picture | `/macro` | Aggregate state + source ledger |

Tip: `⌘K` (or `Ctrl+K`) opens the command palette everywhere; `/` focuses the Atlas spotlight.

### Pricing explorer tips
- Fewer regions = faster: each picked region is one live API query (capped at 4).
- Big services (Virtual Machines, Storage) return up to 1,000 meters per region query - narrow with the meter filter or fewer regions.
- The raw endpoint is inspectable: `curl "http://localhost:3000/api/prices?service=Azure%20Kubernetes%20Service&region=eastus"`.

---

## 2. Refresh the data

**Use when:** snapshots are stale, a source changed, or before a demo/deploy.

```bash
npm run refresh                                    # all sources (~2-4 min with default price scan)
npm run refresh:fast                               # updates + status only (seconds)
node scripts/refresh.mjs --only=prices --price-pages=60
AZURE_PRICE_PAGES=1000 node scripts/refresh.mjs --only=prices   # full catalog sweep (~2 min)
```

From the running app (self-hosted):

```bash
curl -X POST http://localhost:3000/api/refresh                     # dev: open
curl -X POST -H "Authorization: Bearer $REFRESH_TOKEN" \
     "http://localhost:3000/api/refresh?only=updates"              # prod with token
curl http://localhost:3000/api/refresh                             # current ledger (GET)
```

Scheduled options: this repo's GitHub Actions workflow `.github/workflows/refresh.yml` (every 6h on `main`, commits snapshots as `azure-charts-bot`; run it on demand with `gh workflow run refresh-data`) or cron `0 */6 * * * cd /path && npm run refresh`.

**Verify:** `data/meta.json` - every source `status: "ok"`, counts non-zero (except Status incidents, which is legitimately 0 when Azure is healthy).

---

## 3. Add a new data source

**Use when:** wiring another Microsoft public endpoint into the app.

1. `scripts/refresh.mjs`: add an entry to `SOURCES`, write `async function refreshX()`, register it in `RUNNERS`, add its snapshot to `snapNames` and a counter to `counts` in `main()`.
2. `lib/types.ts`: add the snapshot type. `lib/data.ts`: add a `getX()` accessor with a safe fallback.
3. Run `node scripts/refresh.mjs --only=x`, inspect `data/x.json`.
4. Consume it in a page (server component) and - if needed - pass a serializable slice to a client view.

Rules: normalize aggressively, cap payloads, record the source URL in the snapshot, never store raw API dumps.

---

## 4. Add a page / view

1. `app/<route>/page.tsx` - server component, loads snapshots via `lib/data.ts`, renders `<PageHeader>` + a view.
2. `app/<route>/view.tsx` - `"use client"` only if it needs state; receive plain JSON props.
3. Add `export const revalidate = 300` unless the page is query-driven (`searchParams` makes it dynamic automatically).
4. Register in `lib/nav.ts` (`PRIMARY_NAV` or `SECONDARY_NAV`) - the command palette and footer pick it up.
5. Build, then smoke-test the route.

---

## 5. Add an insight (computed intelligence)

**Use when:** a view needs a new derived metric.

- Put a **pure function** in `lib/analytics.ts` (updates/learning/regions) or `lib/atlas.ts` (service similarity, proximity, gaps).
- Always explain it in one plain sentence in the UI ("momentum = mentions in the update feed…").
- Prefer explainable arithmetic over opaque scoring; keep it deterministic so server and client agree.

---

## 6. Restyle / theme

- Tokens only in `app/globals.css`: light values in `:root`, dark overrides in `.dark`, mapped through `@theme inline`.
- Heat scale is `--heat-0` … `--heat-5`; keep it monotonic in both themes.
- Add a utility with `@utility name { … }` (e.g. `card`, `num`, `grid-bg`).
- Respect `prefers-reduced-motion` (the file already disables animations).

---

## 7. Maintain curated datasets

| File | Content | Update by |
| --- | --- | --- |
| `data/curated/sla.json` | Service SLA table with official links | Checking https://azure.microsoft.com/support/legal/sla/ and editing by hand |
| `data/curated/region-coordinates.json` | Region lat/long for proximity | Adding new region slugs when Microsoft announces them |

Curated data is surfaced with an explicit "curated" badge - keep it that way.

---

## 8. Troubleshoot

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Pages render but every number is 0 | snapshot not found | Check `data/*.json` exists and `lib/data.ts` path ends with `.json` |
| Data doesn't change after refresh | cross-request cache | Confirm no module-level memo in `lib/data.ts`; pages revalidate every 300s or restart |
| `HTTP 400` from the prices API | followed `NextPageLink` | Use manual `$top=1000&$skip=N` paging (already implemented) |
| `Cannot read properties of undefined` at build | empty snapshot + indexing | Guard for empty arrays in views |
| `Functions cannot be passed to Client Components` | non-serializable prop | Pass a string union/enum and format inside the client component |
| Heatmap labels unreadable | too many narrow columns | `verticalLabels`, `colLabelEvery`, or fewer columns |
| Chips show duplicate labels | "All" button + an option with the same label | `showAll={false}` or drop the duplicate option |
| Quiz hydration mismatch | `Math.random()` during render | Use the seeded PRNG (already done) |
| Pricing page shows no meters | no public price list for that service/region, or upstream API unreachable | Try another region; hit `/api/prices?...` directly to see the error |
| Heat map labels truncated | too many narrow columns | Use `verticalLabels` / `colLabelEvery`, or filter regions |

---

## 9. QA before handing off

```bash
npm run build
npm start -- --port 3100 &
for r in / /updates /overview /heatmap /atlas /lifecycle /regions /presence /learning /solutions /perspectives /sla /macro /quiz /about /pricing; do
  curl -s -o /dev/null -w "%{http_code} $r\n" "http://localhost:3100$r"
done
```

In a browser: no console errors, `scrollWidth === innerWidth` on each page, and one interaction per page (filter, drawer, lens switch, quiz answer).

Then ship it and confirm CI:

```bash
git add <only the files you changed>
git commit -m "feat: ..."
git push
gh run watch "$(gh run list --limit 1 --json databaseId --jq '.[0].databaseId')" --exit-status
```

`ci.yml` runs `npm ci` + `npm run build` on every push and PR - don't call a handoff done until that run is green. Never stage unrelated files: the working tree can contain the user's in-flight work.
