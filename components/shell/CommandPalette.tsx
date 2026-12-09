"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CornerDownLeft, Search } from "lucide-react";

export type PaletteEntry = { title: string; href: string; group: string; meta?: string };

function score(q: string, e: PaletteEntry) {
  const hay = `${e.title} ${e.group} ${e.meta || ""}`.toLowerCase();
  const needle = q.toLowerCase();
  if (!needle) return 1;
  const idx = hay.indexOf(needle);
  if (idx === 0) return 100;
  if (idx > 0) return 50 - idx / 100;
  // subsequence match
  let i = 0;
  for (const c of hay) if (c === needle[i]) i++;
  return i === needle.length ? 10 : -1;
}

export function CommandPalette({ entries }: { entries: PaletteEntry[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [open]);

  const results = useMemo(() => {
    return entries
      .map((e) => ({ e, s: score(q, e) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 30)
      .map((x) => x.e);
  }, [q, entries]);

  const groups = useMemo(() => {
    const g = new Map<string, PaletteEntry[]>();
    for (const r of results) {
      if (!g.has(r.group)) g.set(r.group, []);
      g.get(r.group)!.push(r);
    }
    return [...g.entries()];
  }, [results]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && results[active]) go(results[active].href);
  }

  let running = -1;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-muted transition hover:border-line-strong hover:text-ink"
        aria-label="Search everything"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden text-xs sm:inline">Search</span>
        <kbd className="num hidden rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-faint sm:inline">⌘K</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="card relative w-full max-w-xl overflow-hidden p-0 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 text-faint" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setActive(0); }}
                onKeyDown={onInputKey}
                placeholder="Jump to a service, region or view..."
                className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
                aria-label="Search"
              />
              <kbd className="num rounded border border-line px-1.5 py-0.5 text-[10px] text-faint">ESC</kbd>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {groups.length === 0 && <div className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{q}”.</div>}
              {groups.map(([group, items]) => (
                <div key={group} className="mb-2">
                  <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-faint">{group}</div>
                  {items.map((e) => {
                    running++;
                    const isActive = running === active;
                    return (
                      <button
                        key={e.href + e.title}
                        onMouseEnter={() => setActive(running)}
                        onClick={() => go(e.href)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${isActive ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
                      >
                        <span className="truncate">{e.title}</span>
                        <span className="flex shrink-0 items-center gap-2 text-[10px] text-faint">
                          {e.meta}
                          {isActive ? <CornerDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3 opacity-0" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
