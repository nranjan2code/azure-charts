// Lightweight SVG chart primitives - server-renderable, no chart dependency.

function hash(values: number[]) {
  let h = 0;
  for (const v of values) h = (h * 31 + Math.round(v * 1000)) | 0;
  return Math.abs(h).toString(36);
}

export function Sparkline({
  values,
  width = 220,
  height = 44,
  className = "",
  stroke = "var(--accent)",
  fill = true,
}: {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
  stroke?: string;
  fill?: boolean;
}) {
  if (!values.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [ (i / Math.max(1, values.length - 1)) * width, height - 3 - ((v - min) / span) * (height - 6) ] as const);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const id = `sp-${hash(values)}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="1" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function BarList({
  items,
  max,
  valueFormat = (n: number) => String(n),
  className = "",
  barClass = "bg-gradient-to-r from-accent/80 to-accent-2/80",
}: {
  items: { label: string; value: number; hint?: string; href?: string }[];
  max?: number;
  valueFormat?: (n: number) => string;
  className?: string;
  barClass?: string;
}) {
  const m = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className={`space-y-1.5 ${className}`}>
      {items.map((it) => (
        <li key={it.label} className="group relative grid grid-cols-[1fr_auto] items-center gap-3 text-xs">
          <div className="relative h-7 overflow-hidden rounded-md bg-surface-2/70">
            <div className={`absolute inset-y-0 left-0 rounded-md ${barClass} opacity-90 transition-all`} style={{ width: `${Math.max(2, (it.value / m) * 100)}%` }} />
            <div className="relative flex h-full items-center justify-between gap-2 px-2">
              <span className="truncate font-medium text-ink">{it.href ? <a href={it.href} target="_blank" rel="noreferrer" className="hover:underline">{it.label}</a> : it.label}</span>
              {it.hint && <span className="shrink-0 text-[10px] text-muted/90">{it.hint}</span>}
            </div>
          </div>
          <span className="num w-12 text-right text-[11px] tabular-nums text-muted">{valueFormat(it.value)}</span>
        </li>
      ))}
    </ul>
  );
}

const DONUT_COLORS = ["var(--accent)", "var(--accent-2)", "#7c9cff", "#9b7bff", "#f2b54c", "#45d18c", "#ff7a70", "#93a4bf"];

export function Donut({
  segments,
  size = 160,
  thickness = 16,
  center,
  className = "",
}: {
  segments: { label: string; value: number }[];
  size?: number;
  thickness?: number;
  center?: { value: string; label?: string };
  className?: string;
}) {
  const total = segments.reduce((n, s) => n + s.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className={`flex items-center gap-5 ${className}`}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="shrink-0" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={thickness} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            >
              <title>{`${s.label}: ${s.value}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
        {center && (
          <>
            <text x="50%" y="47%" textAnchor="middle" className="num" fill="var(--ink)" fontSize={size * 0.15} fontWeight={600}>{center.value}</text>
            {center.label && <text x="50%" y="60%" textAnchor="middle" fill="var(--muted)" fontSize={size * 0.07}>{center.label}</text>}
          </>
        )}
      </svg>
      <ul className="min-w-0 flex-1 space-y-1">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex min-w-0 items-center gap-1.5 text-muted">
              <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="num text-ink">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
