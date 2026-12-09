"use client";

import { Search, X } from "lucide-react";
import type { ReactNode } from "react";

export function SearchBox({
  value,
  onChange,
  placeholder = "Search…",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-line bg-surface pl-8 pr-8 text-xs text-ink outline-none transition placeholder:text-faint focus:border-accent"
        aria-label={placeholder}
      />
      {value && (
        <button onClick={() => onChange("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink" aria-label="Clear search">
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  allLabel = "All",
  counts,
  className = "",
  showAll = true,
}: {
  options: { key: T; label: string }[];
  value: T | "all";
  onChange: (v: T | "all") => void;
  allLabel?: string;
  counts?: Partial<Record<T | "all", number>>;
  className?: string;
  showAll?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`} role="tablist">
      {showAll && (
        <button
          role="tab"
          aria-selected={value === "all"}
          onClick={() => onChange("all")}
          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${value === "all" ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-ink"}`}
        >
          {allLabel}
          {counts?.all !== undefined && <span className="num ml-1 opacity-60">{counts.all}</span>}
        </button>
      )}
      {options.map((o) => (
        <button
          key={o.key}
          role="tab"
          aria-selected={value === o.key}
          onClick={() => onChange(o.key)}
          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${value === o.key ? "border-accent/40 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-ink"}`}
        >
          {o.label}
          {counts?.[o.key] !== undefined && <span className="num ml-1 opacity-60">{counts[o.key]}</span>}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label?: string;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[11px] text-muted">
      {label && <span>{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-8 rounded-lg border border-line bg-surface px-2 text-[11px] text-ink outline-none focus:border-accent"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

export function LoadMore({ shown, total, onMore, label = "Load more" }: { shown: number; total: number; onMore: () => void; label?: string }) {
  if (shown >= total) return <div className="py-6 text-center text-[11px] text-faint">That&apos;s everything · {total} items</div>;
  return (
    <div className="flex items-center justify-center gap-3 py-6">
      <button onClick={onMore} className="rounded-lg border border-line bg-surface px-4 py-1.5 text-xs font-medium text-ink transition hover:border-line-strong">
        {label}
      </button>
      <span className="num text-[11px] text-faint">{shown} / {total}</span>
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

export function StatStrip({ items }: { items: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="rounded-xl border border-line bg-surface px-3 py-2.5">
          <div className="num text-lg font-semibold leading-none text-ink">{s.value}</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-faint">{s.label}</div>
          {s.hint && <div className="mt-0.5 text-[10px] text-muted">{s.hint}</div>}
        </div>
      ))}
    </div>
  );
}
