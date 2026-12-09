"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarClock, CircleDot, Hourglass, Rocket, ShieldAlert } from "lucide-react";
import type { UpdateItem } from "@/lib/types";
import { KIND_LABEL, lifecycle, updateKind, type UpdateKind } from "@/lib/analytics";
import { shortDate } from "@/lib/format";
import { Badge, Card, EmptyState } from "@/components/ui";
import { Chips, StatStrip } from "@/components/explorer";

const COLUMNS: { kind: UpdateKind; icon: typeof Rocket; tone: "accent" | "good" | "bad" | "warn"; blurb: string; groupKey: "previews" | "launched" | "retirements" | "development" }[] = [
  { kind: "preview", icon: Hourglass, tone: "accent", blurb: "Available for evaluation", groupKey: "previews" },
  { kind: "launched", icon: Rocket, tone: "good", blurb: "Generally available", groupKey: "launched" },
  { kind: "development", icon: CalendarClock, tone: "warn", blurb: "Announced, not yet shipped", groupKey: "development" },
  { kind: "retirement", icon: ShieldAlert, tone: "bad", blurb: "Deprecations to watch", groupKey: "retirements" },
];

const DOT: Record<UpdateKind, string> = { preview: "bg-accent", launched: "bg-good", retirement: "bg-bad", development: "bg-warn", update: "bg-faint" };
const TONE: Record<UpdateKind, "accent" | "good" | "bad" | "warn" | "default"> = { preview: "accent", launched: "good", retirement: "bad", development: "warn", update: "default" };

export function LifecycleView({ items }: { items: UpdateItem[] }) {
  const [tab, setTab] = useState<"board" | "feed">("board");
  const [kind, setKind] = useState<UpdateKind | "all">("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const groups = useMemo(() => lifecycle(items), [items]);

  const feed = useMemo(() => {
    const list = kind === "all" ? items : items.filter((u) => updateKind(u) === kind);
    return [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 90);
  }, [items, kind]);

  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: "In preview", value: groups.previews.length, hint: "evaluating now" },
          { label: "Launched / GA", value: groups.launched.length, hint: "shipped" },
          { label: "In development", value: groups.development.length, hint: "announced" },
          { label: "Retirements", value: groups.retirements.length, hint: "deprecations" },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chips options={[{ key: "board", label: "Lifecycle board" }, { key: "feed", label: "Timeline feed" }]} value={tab} onChange={(v) => setTab(v as "board" | "feed")} showAll={false} />
        {tab === "feed" && (
          <Chips
            options={(["preview", "launched", "development", "retirement"] as UpdateKind[]).map((k) => ({ key: k, label: KIND_LABEL[k] }))}
            value={kind}
            onChange={(v) => setKind(v as UpdateKind | "all")}
            allLabel="Everything"
          />
        )}
      </div>

      {tab === "board" ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const list = groups[col.groupKey];
            const show = expanded[col.kind] ? list : list.slice(0, 7);
            return (
              <Card key={col.kind} className="flex max-h-[70vh] flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-md ${col.tone === "accent" ? "bg-accent/10 text-accent" : col.tone === "good" ? "bg-good/10 text-good" : col.tone === "bad" ? "bg-bad/10 text-bad" : "bg-warn/10 text-warn"}`}>
                      <col.icon className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-ink">{KIND_LABEL[col.kind]}</div>
                      <div className="text-[10px] text-faint">{col.blurb}</div>
                    </div>
                  </div>
                  <span className="num text-xs text-muted">{list.length}</span>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-2">
                  {list.length === 0 && <div className="px-2 py-6 text-center text-[11px] text-faint">Nothing in this window.</div>}
                  <ul className="space-y-1.5">
                    {show.map((u) => (
                      <li key={u.id}>
                        <a href={u.link} target="_blank" rel="noreferrer" className="group block rounded-lg border border-line bg-surface px-2.5 py-2 transition hover:border-line-strong">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-faint">
                            <span className="inline-flex items-center gap-1"><CircleDot className={`h-2.5 w-2.5 ${DOT[updateKind(u)]}`} /> {shortDate(u.date)}</span>
                            <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                          </div>
                          <div className="mt-1 line-clamp-2 text-[11px] font-medium leading-snug text-ink">{u.title}</div>
                          {u.products[0] && <div className="mt-1 truncate text-[10px] text-muted">{u.products[0]}</div>}
                        </a>
                      </li>
                    ))}
                  </ul>
                  {list.length > 7 && (
                    <button onClick={() => setExpanded((e) => ({ ...e, [col.kind]: !e[col.kind] }))} className="mt-2 w-full rounded-md py-1 text-center text-[10px] text-accent hover:bg-surface-2">
                      {expanded[col.kind] ? "Show less" : `+ ${list.length - 7} more`}
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-4">
          {feed.length === 0 ? (
            <EmptyState title="No lifecycle entries for this filter" />
          ) : (
            <ol className="relative ml-2 space-y-4 border-l border-line pl-5">
              {feed.map((u) => {
                const k = updateKind(u);
                return (
                  <li key={u.id} className="relative">
                    <span className={`absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-bg ${DOT[k]}`} />
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-faint">
                      <span className="num">{shortDate(u.date, { month: "short", day: "numeric", year: "numeric" })}</span>
                      <Badge tone={TONE[k]}>{KIND_LABEL[k]}</Badge>
                      {u.areas.slice(0, 2).map((a) => <span key={a} className="rounded-full bg-surface-2 px-1.5 py-0.5">{a}</span>)}
                    </div>
                    <a href={u.link} target="_blank" rel="noreferrer" className="mt-1 block text-xs font-medium leading-snug text-ink hover:underline">{u.title}</a>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      )}
    </div>
  );
}
