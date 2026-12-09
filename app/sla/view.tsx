"use client";

import { useMemo, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import type { SlaSnapshot } from "@/lib/types";
import { Card, EmptyState } from "@/components/ui";
import { Chips, SearchBox, Select, StatStrip, Toolbar } from "@/components/explorer";

const pct = (s: string) => parseFloat(s.replace("%", "")) || 0;

export function SlaView({ sla }: { sla: SlaSnapshot }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [sort, setSort] = useState<"sla" | "name" | "category">("sla");

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sla.services) m.set(s.category, (m.get(s.category) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [sla.services]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    return sla.services
      .filter((s) => (cat === "all" || s.category === cat) && (!needle || `${s.name} ${s.note || ""} ${s.category}`.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === "sla" ? pct(b.sla) - pct(a.sla) : sort === "name" ? a.name.localeCompare(b.name) : a.category.localeCompare(b.category) || pct(b.sla) - pct(a.sla)));
  }, [sla.services, q, cat, sort]);

  const highest = Math.max(...sla.services.map((s) => pct(s.sla)));
  const lowest = Math.min(...sla.services.map((s) => pct(s.sla)));
  const nines = sla.services.filter((s) => pct(s.sla) >= 99.99).length;

  return (
    <div className="space-y-4">
      <StatStrip
        items={[
          { label: "Services listed", value: sla.services.length, hint: "curated set" },
          { label: "Highest commitment", value: `${highest}%`, hint: "financial-backed" },
          { label: "99.99%+", value: nines, hint: "four nines or better" },
          { label: "Lowest", value: `${lowest}%`, hint: "base tier" },
        ]}
      />

      <Card className="border-warn/30 bg-warn/5 p-3 text-[11px] leading-relaxed text-muted">
        <span className="mr-1 inline-flex items-center gap-1 font-medium text-warn"><ShieldCheck className="h-3.5 w-3.5" /> Curated, not scraped.</span>
        {sla.curated}
      </Card>

      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search services or notes…" className="min-w-52 flex-1" />
        <Select label="Sort" value={sort} onChange={setSort} options={[{ value: "sla", label: "SLA high → low" }, { value: "name", label: "Name A→Z" }, { value: "category", label: "Category" }]} />
      </Toolbar>
      <Chips options={categories.map(([c]) => ({ key: c, label: c }))} value={cat} onChange={setCat} allLabel="All categories" />

      <Card className="overflow-hidden">
        <div className="grid grid-cols-[1.6fr_0.8fr_0.6fr_1fr] gap-3 border-b border-line bg-surface-2/50 px-4 py-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-faint sm:grid-cols-[1.6fr_0.7fr_0.5fr_1.1fr_18px]">
          <span>Service</span><span>Category</span><span className="text-right">SLA</span><span className="hidden sm:block">Notes</span><span />
        </div>
        {filtered.length === 0 && <div className="p-6"><EmptyState title="No SLA entries match" /></div>}
        <ul className="divide-y divide-line">
          {filtered.map((s) => {
            const v = pct(s.sla);
            const tone = v >= 99.99 ? "text-good" : v >= 99.9 ? "text-accent" : "text-warn";
            return (
              <li key={s.name}>
                <a href={s.url} target="_blank" rel="noreferrer" className="group grid grid-cols-[1.6fr_0.8fr_0.6fr_1fr] items-center gap-3 px-4 py-2.5 text-[11px] transition hover:bg-surface-2/60 sm:grid-cols-[1.6fr_0.7fr_0.5fr_1.1fr_18px]">
                  <span className="truncate font-medium text-ink group-hover:underline">{s.name}</span>
                  <span className="truncate text-muted">{s.category}</span>
                  <span className={`num text-right text-sm font-semibold ${tone}`}>{s.sla}</span>
                  <span className="hidden truncate text-[10px] text-faint sm:block">{s.note || "—"}</span>
                  <ExternalLink className="hidden h-3 w-3 text-faint opacity-0 transition group-hover:opacity-100 sm:block" />
                </a>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
