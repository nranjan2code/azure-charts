"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, Filter } from "lucide-react";
import type { UpdateItem } from "@/lib/types";
import { KIND_LABEL, updateKind, updateStats, weekly, type UpdateKind } from "@/lib/analytics";
import { shortDate } from "@/lib/format";
import { Badge, Card, EmptyState } from "@/components/ui";
import { Sparkline } from "@/components/charts/Simple";
import { Chips, LoadMore, SearchBox, Select, StatStrip, Toolbar } from "@/components/explorer";

const TONE = { launched: "good", preview: "accent", retirement: "bad", development: "warn", update: "default" } as const;
const DOT = { launched: "bg-good", preview: "bg-accent", retirement: "bg-bad", development: "bg-warn", update: "bg-faint" } as const;

export function UpdatesView({ items, initialQuery = "" }: { items: UpdateItem[]; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [kind, setKind] = useState<UpdateKind | "all">("all");
  const [area, setArea] = useState<string>("all");
  const [product, setProduct] = useState<string>("all");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [shown, setShown] = useState(20);

  const stats = useMemo(() => updateStats(items), [items]);
  const weeks = useMemo(() => weekly(items, 10), [items]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    const list = items.filter((u) => {
      if (kind !== "all" && updateKind(u) !== kind) return false;
      if (area !== "all" && !u.areas.includes(area)) return false;
      if (product !== "all" && !u.products.includes(product)) return false;
      if (needle && !`${u.title} ${u.description} ${u.products.join(" ")}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    return list.sort((a, b) => (sort === "newest" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [items, q, kind, area, product, sort]);

  const kindCounts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const u of items) c[updateKind(u)] = (c[updateKind(u)] || 0) + 1;
    return c;
  }, [items]);

  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: "Updates in feed", value: stats.total, hint: `${stats.perDay}/day` },
          { label: "Window", value: `${stats.spanDays}d`, hint: `latest ${shortDate(stats.latest)}` },
          { label: "Launched / GA", value: stats.kinds.launched || 0, hint: "generally available" },
          { label: "In preview", value: stats.kinds.preview || 0, hint: "public previews" },
        ]}
      />

      <Card className="p-3">
        <Toolbar>
          <SearchBox value={q} onChange={(v) => { setQ(v); setShown(20); }} placeholder="Search updates, products, text…" className="min-w-52 flex-1" />
          <Select label="Area" value={area} onChange={setArea} options={[{ value: "all", label: "All areas" }, ...stats.byArea.map((a) => ({ value: a.key, label: `${a.label} (${a.count})` }))]} />
          <Select label="Product" value={product} onChange={setProduct} options={[{ value: "all", label: "All products" }, ...stats.byProduct.slice(0, 60).map((a) => ({ value: a.key, label: `${a.label} (${a.count})` }))]} />
          <Select label="Sort" value={sort} onChange={setSort} options={[{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }]} />
        </Toolbar>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Chips
            options={(["launched", "preview", "retirement", "development", "update"] as UpdateKind[]).map((k) => ({ key: k, label: KIND_LABEL[k] }))}
            value={kind}
            onChange={(v) => { setKind(v); setShown(20); }}
            counts={kindCounts}
          />
          <div className="hidden items-center gap-2 text-[10px] text-faint sm:flex">
            <Filter className="h-3 w-3" /> {filtered.length} matching
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">
          {filtered.length === 0 ? (
            <EmptyState title="No updates match those filters" hint="Try clearing the search or switching the status chip." />
          ) : (
            <ol className="space-y-2">
              {filtered.slice(0, shown).map((u) => {
                const k = updateKind(u);
                return (
                  <li key={u.id}>
                    <a href={u.link} target="_blank" rel="noreferrer" className="card group block p-4 transition hover:border-line-strong">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${DOT[k]}`} />
                        <Badge tone={TONE[k]}>{u.status}</Badge>
                        <span className="inline-flex items-center gap-1 text-[10px] text-faint"><CalendarDays className="h-3 w-3" /> {shortDate(u.date, { month: "short", day: "numeric", year: "numeric" })}</span>
                        {u.areas.slice(0, 2).map((a) => (
                          <span key={a} className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted">{a}</span>
                        ))}
                      </div>
                      <h3 className="mt-2 text-sm font-semibold leading-snug text-ink group-hover:underline">{u.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{u.description}</p>
                      {u.products.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {u.products.slice(0, 5).map((p) => (
                            <span key={p} className="rounded border border-line px-1.5 py-0.5 text-[10px] text-faint">{p}</span>
                          ))}
                        </div>
                      )}
                    </a>
                  </li>
                );
              })}
            </ol>
          )}
          <LoadMore shown={Math.min(shown, filtered.length)} total={filtered.length} onMore={() => setShown((s) => s + 20)} />
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">Cadence · 10 weeks</div>
            <Sparkline values={weeks.map((w) => w.count)} width={240} height={48} className="mt-2 h-12 w-full" />
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              <div><span className="num text-ink">{stats.byArea[0]?.label}</span><div className="text-faint">top area</div></div>
              <div><span className="num text-ink">{stats.byProduct[0]?.label}</span><div className="text-faint">top product</div></div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">Areas</div>
            <ul className="space-y-1.5">
              {stats.byArea.slice(0, 10).map((a) => (
                <li key={a.key}>
                  <button onClick={() => setArea(a.key)} className="flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-left text-[11px] text-muted hover:bg-surface-2 hover:text-ink">
                    <span className="truncate">{a.label}</span>
                    <span className="num text-faint">{a.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-4 text-[11px] leading-relaxed text-muted">
            <div className="mb-1 flex items-center gap-1 font-medium text-ink">Source <ArrowUpRight className="h-3 w-3" /></div>
            Azure service updates RSS, refreshed by <code className="num text-[10px]">scripts/refresh.mjs</code>. The feed window is whatever Microsoft publishes - currently {stats.total} items over {stats.spanDays} days.
          </Card>
        </aside>
      </div>
    </div>
  );
}
