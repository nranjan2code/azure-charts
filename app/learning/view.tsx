"use client";

import { useMemo, useState } from "react";
import { Award, BookOpen, Clock, ExternalLink, GraduationCap, Route, ScrollText } from "lucide-react";
import type { LearningSnapshot, Product } from "@/lib/types";
import { learningStats } from "@/lib/analytics";
import { num } from "@/lib/format";
import { Badge, Card, EmptyState, Meter } from "@/components/ui";
import { BarList, Donut } from "@/components/charts/Simple";
import { Chips, LoadMore, SearchBox, Select, StatStrip, Toolbar } from "@/components/explorer";

type Tab = "modules" | "paths" | "certifications" | "exams";

const LEVEL_LABEL: Record<string, string> = {
  beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", "applied-skill": "Applied skill",
};
const pretty = (id: string) => id.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

export function LearningView({ learning, products, initialQuery = "" }: { learning: LearningSnapshot; products: Product[]; initialQuery?: string }) {
  const [tab, setTab] = useState<Tab>("modules");
  const [q, setQ] = useState(initialQuery);
  const [level, setLevel] = useState("all");
  const [role, setRole] = useState("all");
  const [product, setProduct] = useState("all");
  const [shown, setShown] = useState(18);

  const productName = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);
  const stats = useMemo(() => learningStats(learning), [learning]);

  const roles = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of learning.modules) for (const r of x.roles || []) m.set(r, (m.get(r) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [learning.modules]);

  const moduleProducts = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of learning.modules) for (const p of x.products || []) m.set(p, (m.get(p) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
  }, [learning.modules]);

  const matches = (x: { title: string; summary?: string; levels?: string[]; roles?: string[]; products?: string[] }) => {
    if (level !== "all" && !(x.levels || []).includes(level)) return false;
    if (role !== "all" && !(x.roles || []).includes(role)) return false;
    if (product !== "all" && !(x.products || []).includes(product)) return false;
    if (q) {
      const hay = `${x.title} ${x.summary || ""} ${(x.products || []).map((p) => productName.get(p) || p).join(" ")}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  };

  const lists = useMemo(() => ({
    modules: learning.modules.filter(matches).sort((a, b) => b.popularity - a.popularity),
    paths: learning.paths.filter(matches).sort((a, b) => b.popularity - a.popularity),
    certifications: learning.certifications.filter((c) => matches({ ...c, summary: c.title })),
    exams: learning.exams.filter((e) => matches({ ...e, summary: e.title })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [learning, q, level, role, product]);

  const activeList = lists[tab];
  const reset = () => setShown(18);

  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: "Azure modules", value: num(stats.modules), hint: `${num(stats.hours)} hours of content` },
          { label: "Learning paths", value: num(stats.paths), hint: "guided sequences" },
          { label: "Certifications", value: num(stats.certifications), hint: "Azure credentials" },
          { label: "Exams", value: num(stats.exams), hint: "associated exams" },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><GraduationCap className="h-3.5 w-3.5 text-accent" /> Learning highlights</div>
            <Badge tone="accent">top popularity</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {stats.top.slice(0, 4).map((m, i) => (
              <a key={m.uid} href={m.url} target="_blank" rel="noreferrer" className="group rounded-xl border border-line bg-surface p-3 transition hover:border-line-strong">
                <div className="flex items-center justify-between text-[10px] text-faint">
                  <span className="num">#{i + 1}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {m.minutes || "?"} min</span>
                </div>
                <div className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-ink group-hover:underline">{m.title}</div>
                <div className="mt-2"><Meter value={m.popularity * 100} label="" hint={`${Math.round(m.popularity * 100)} pop`} /></div>
              </a>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><BookOpen className="h-3.5 w-3.5 text-accent" /> Study map</div>
          <div className="grid grid-cols-2 gap-4">
            <Donut segments={stats.byLevel.slice(0, 5).map((l) => ({ label: LEVEL_LABEL[l.key] || l.key, value: l.count }))} size={118} thickness={12} center={{ value: String(stats.modules), label: "modules" }} />
            <div>
              <div className="mb-1 text-[10px] uppercase tracking-wider text-faint">Top roles</div>
              <BarList items={roles.slice(0, 5).map(([r, n]) => ({ label: pretty(r), value: n }))} />
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chips
          options={[
            { key: "modules", label: "Modules" }, { key: "paths", label: "Paths" }, { key: "certifications", label: "Certifications" }, { key: "exams", label: "Exams" },
          ]}
          value={tab}
          onChange={(v) => { setTab(v as Tab); reset(); }}
          showAll={false}
          counts={{ all: learning.modules.length, modules: learning.modules.length, paths: learning.paths.length, certifications: learning.certifications.length, exams: learning.exams.length }}
        />
      </div>

      <Toolbar>
        <SearchBox value={q} onChange={(v) => { setQ(v); reset(); }} placeholder="Search titles, summaries, products…" className="min-w-52 flex-1" />
        <Select label="Level" value={level} onChange={(v) => { setLevel(v); reset(); }} options={[{ value: "all", label: "All levels" }, ...[...new Set(learning.modules.flatMap((m) => m.levels || []))].map((l) => ({ value: l, label: LEVEL_LABEL[l] || l }))]} />
        <Select label="Role" value={role} onChange={(v) => { setRole(v); reset(); }} options={[{ value: "all", label: "All roles" }, ...roles.slice(0, 16).map(([r]) => ({ value: r, label: pretty(r) }))]} />
        <Select label="Product" value={product} onChange={(v) => { setProduct(v); reset(); }} options={[{ value: "all", label: "All products" }, ...moduleProducts.map(([p, n]) => ({ value: p, label: `${productName.get(p) || pretty(p)} (${n})` }))]} />
      </Toolbar>

      {activeList.length === 0 ? (
        <EmptyState title="Nothing matches those filters" hint="Try a different level, role or product." />
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {(activeList as (typeof learning.modules[number] & { exams?: number; duration?: number; modules?: number })[]).slice(0, shown).map((m) => (
            <a key={m.uid} href={m.url} target="_blank" rel="noreferrer" className="card group flex flex-col p-3.5 transition hover:border-line-strong">
              <div className="flex items-center justify-between gap-2 text-[10px] text-faint">
                <span className="inline-flex items-center gap-1">
                  {tab === "modules" && <><Clock className="h-3 w-3" /> {m.minutes || "?"} min</>}
                  {tab === "paths" && <><Route className="h-3 w-3" /> {m.modules || "?"} modules</>}
                  {tab === "certifications" && <><Award className="h-3 w-3" /> {m.exams || "?"} exams</>}
                  {tab === "exams" && <><ScrollText className="h-3 w-3" /> {m.duration || "?"} min exam</>}
                </span>
                <ExternalLink className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
              </div>
              <h3 className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug text-ink group-hover:underline">{m.title}</h3>
              {"summary" in m && m.summary && <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{m.summary}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-1 pt-2.5">
                {(m.levels || []).slice(0, 1).map((l) => <Badge key={l} tone="accent">{LEVEL_LABEL[l] || l}</Badge>)}
                {(m.products || []).slice(0, 2).map((p) => <span key={p} className="rounded border border-line px-1.5 py-0.5 text-[9px] text-faint">{productName.get(p) || pretty(p)}</span>)}
              </div>
            </a>
          ))}
        </div>
      )}
      <LoadMore shown={Math.min(shown, activeList.length)} total={activeList.length} onMore={() => setShown((s) => s + 18)} />
    </div>
  );
}
