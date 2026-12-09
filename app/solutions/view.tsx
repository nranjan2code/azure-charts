"use client";

import { useMemo, useState } from "react";
import { BookMarked, ChevronDown, Compass, FolderTree, Github, Search } from "lucide-react";
import type { SolutionsSnapshot, TemplatesSnapshot } from "@/lib/types";
import { Badge, Card, EmptyState } from "@/components/ui";
import { Chips, SearchBox } from "@/components/explorer";

export function SolutionsView({ solutions, templates }: { solutions: SolutionsSnapshot; templates: TemplatesSnapshot }) {
  const [tab, setTab] = useState<"arch" | "templates">("arch");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [open, setOpen] = useState<string | null>(templates.groups[0]?.name || null);

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of solutions.items) m.set(s.category, (m.get(s.category) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [solutions.items]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    return solutions.items.filter((s) => (cat === "all" || s.category === cat) && (!needle || `${s.title} ${s.description} ${s.category}`.toLowerCase().includes(needle)));
  }, [solutions.items, q, cat]);

  return (
    <div className="space-y-4">
      <Chips
        options={[{ key: "arch", label: "Architecture references" }, { key: "templates", label: "Quickstart templates" }]}
        value={tab}
        onChange={(v) => setTab(v as "arch" | "templates")}
        showAll={false}
        counts={{ all: solutions.items.length, arch: solutions.items.length, templates: templates.groups.reduce((n, g) => n + g.templates.length, 0) }}
      />

      {tab === "arch" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Search architectures…" className="min-w-52 flex-1" />
          </div>
          <Chips options={categories.map(([c]) => ({ key: c, label: c }))} value={cat} onChange={setCat} allLabel="All domains" />
          {filtered.length === 0 ? (
            <EmptyState title="No architecture references match" />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="card group flex flex-col p-4 transition hover:border-line-strong">
                  <div className="flex items-center justify-between">
                    <Badge tone="accent">{s.category}</Badge>
                    <Compass className="h-3.5 w-3.5 text-faint" />
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-ink group-hover:underline">{s.title}</h3>
                  <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-muted">{s.description}</p>
                  <span className="mt-auto pt-2 text-[10px] text-faint">{new URL(s.url).pathname.split("/").slice(0, 4).join("/")}</span>
                </a>
              ))}
            </div>
          )}
          <p className="text-[10px] text-faint">
            Architecture references are discovered live via the Microsoft Learn search API ({solutions.items.length} unique pages across {categories.length} domains). Open one to read it on Microsoft Learn.
          </p>
        </>
      ) : (
        <div className="space-y-2.5">
          <Card className="flex items-center gap-2 p-3 text-[11px] text-muted">
            <Github className="h-4 w-4 text-ink" />
            Browsing the official <a className="text-accent hover:underline" href="https://github.com/Azure/azure-quickstart-templates" target="_blank" rel="noreferrer">Azure/azure-quickstart-templates</a> repository, grouped by folder.
          </Card>
          {templates.groups.map((g) => {
            const isOpen = open === g.name;
            return (
              <Card key={g.name} className="overflow-hidden">
                <button onClick={() => setOpen(isOpen ? null : g.name)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={isOpen}>
                  <span className="flex items-center gap-2">
                    <FolderTree className="h-3.5 w-3.5 text-accent" />
                    <span className="text-xs font-semibold text-ink">{g.name}</span>
                    <span className="num rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] text-muted">{g.templates.length}</span>
                  </span>
                  <span className="flex items-center gap-2 text-[10px] text-faint">
                    <a href={g.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="hidden hover:text-ink sm:inline">open on GitHub ↗</a>
                    <ChevronDown className={`h-3.5 w-3.5 transition ${isOpen ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {isOpen && (
                  <div className="flex flex-wrap gap-1 border-t border-line p-3">
                    {g.templates.map((t) => (
                      <a key={t.url} href={t.url} target="_blank" rel="noreferrer" className="rounded-md border border-line bg-surface px-2 py-1 text-[10px] text-muted transition hover:border-accent/40 hover:text-ink">
                        {t.name}
                      </a>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
          <p className="flex items-center gap-1 text-[10px] text-faint"><BookMarked className="h-3 w-3" /> Each folder is a deployable ARM/Bicep template with its own README and azuredeploy.json.</p>
        </div>
      )}
    </div>
  );
}
