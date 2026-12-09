"use client";

import { useState } from "react";

export type HeatRow = { label: string; values: number[]; hint?: string };
type Tip = { x: number; y: number; title: string; value: string };

const LEVELS = ["var(--heat-0)", "var(--heat-1)", "var(--heat-2)", "var(--heat-3)", "var(--heat-4)", "var(--heat-5)"];

export function Heatmap({
  rows,
  cols,
  max,
  format = "number",
  legendLabel = "density",
  cellHeight = 22,
  labelWidth = 180,
  colLabelEvery,
  unit = "",
  verticalLabels = false,
  floor,
}: {
  rows: HeatRow[];
  cols: string[];
  max?: number;
  format?: "number" | "presence";
  legendLabel?: string;
  cellHeight?: number;
  labelWidth?: number;
  colLabelEvery?: number;
  unit?: string;
  verticalLabels?: boolean;
  /** Lower bound of the color scale (default 0). Useful when all values sit in a narrow high band. */
  floor?: number;
}) {
  const [tip, setTip] = useState<Tip | null>(null);
  const m = max ?? Math.max(1, ...rows.flatMap((r) => r.values));
  const lo = floor ?? 0;
  const span = Math.max(m - lo, 1e-9);
  const every = colLabelEvery ?? Math.max(1, Math.ceil(cols.length / 8));
  const level = (v: number) => (v <= 0 ? 0 : Math.min(5, 1 + Math.round((((v - lo) / span)) * 4)));
  const fmt = (n: number) => (format === "presence" ? (n ? "present" : "absent") : String(n));

  return (
    <div className="relative">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `${labelWidth}px repeat(${cols.length}, minmax(8px, 1fr))` }}>
        <div />
        {cols.map((c, i) => (
          <div
            key={c + i}
            className={`pb-1 text-center text-[9px] text-faint ${verticalLabels ? "flex h-[86px] items-end justify-center overflow-hidden" : "truncate"}`}
            title={c}
          >
            {i % every === 0
              ? verticalLabels
                ? <span className="block max-h-[86px] overflow-hidden whitespace-nowrap" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{c}</span>
                : c
              : ""}
          </div>
        ))}
        {rows.map((r) => (
          <div key={r.label} className="contents">
            <div className="flex items-center truncate pr-2 text-[11px] text-muted" title={r.label}>
              {r.label}
            </div>
            {r.values.map((v, i) => (
              <div
                key={i}
                className="heat-cell cursor-default rounded-[3px]"
                style={{ background: LEVELS[level(v)], height: cellHeight, outline: v > 0 ? "1px solid color-mix(in srgb, var(--line) 40%, transparent)" : "none", outlineOffset: -1 }}
                onMouseEnter={(e) => {
                  const rect = (e.target as HTMLElement).getBoundingClientRect();
                  setTip({ x: rect.right + 8, y: rect.top, title: r.label, value: `${cols[i]} · ${fmt(v)}${unit}` });
                }}
                onMouseLeave={() => setTip(null)}
                aria-label={`${r.label}, ${cols[i]}: ${fmt(v)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-[10px] text-faint">
        <span className="inline-flex items-center gap-1.5">
          {LEVELS.map((c, i) => (
            <span key={i} className="h-2.5 w-4 rounded-[2px]" style={{ background: c }} />
          ))}
          <span className="ml-1">{legendLabel} {fmt(lo)} → {fmt(m)}{unit}</span>
        </span>
        {rows.length > 0 && cols.length > 0 && <span className="num">{rows.length} × {cols.length} cells</span>}
      </div>
      {tip && (
        <div
          className="pointer-events-none fixed z-[90] max-w-[260px] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] shadow-xl"
          style={{ left: Math.min(tip.x, typeof window !== "undefined" ? window.innerWidth - 280 : tip.x), top: Math.max(8, tip.y - 10) }}
        >
          <div className="font-medium text-ink">{tip.title}</div>
          <div className="num text-muted">{tip.value}</div>
        </div>
      )}
    </div>
  );
}
