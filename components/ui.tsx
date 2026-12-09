import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

export function Card({ children, className = "", as = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" }) {
  const Tag = as;
  return <Tag className={`card ${className}`}>{children}</Tag>;
}

type Tone = "default" | "accent" | "good" | "warn" | "bad" | "outline";
const TONES: Record<Tone, string> = {
  default: "bg-surface-2 text-muted border-line",
  accent: "bg-accent/10 text-accent border-accent/30",
  good: "bg-good/10 text-good border-good/30",
  warn: "bg-warn/10 text-warn border-warn/30",
  bad: "bg-bad/10 text-bad border-bad/30",
  outline: "bg-transparent text-muted border-line",
};

export function Badge({ children, tone = "default", className = "" }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Stat({ label, value, sub, icon, href }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; href?: string }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">{label}</span>
        {icon && <span className="text-faint">{icon}</span>}
      </div>
      <div className="num mt-2 text-2xl font-semibold leading-none text-ink">{value}</div>
      {sub && <div className="mt-1.5 text-[11px] leading-snug text-muted">{sub}</div>}
    </>
  );
  const cls = "card block p-4 transition hover:border-line-strong";
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function SectionHeader({ eyebrow, title, desc, action, className = "" }: { eyebrow?: string; title: ReactNode; desc?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`mb-5 flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div>
        {eyebrow && <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</div>}
        <h2 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">{title}</h2>
        {desc && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, desc, children }: { eyebrow?: string; title: ReactNode; desc?: ReactNode; children?: ReactNode }) {
  return (
    <div className="border-b border-line bg-surface/40">
      <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-10 sm:px-6 sm:pt-12">
        {eyebrow && <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">{eyebrow}</div>}
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {desc && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{desc}</p>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-1 px-6 py-14 text-center">
      <div className="text-sm font-medium text-ink">{title}</div>
      {hint && <div className="max-w-sm text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function Meter({ value, max = 100, label, hint }: { value: number; max?: number; label?: string; hint?: string }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div>
      {(label || hint) && (
        <div className="mb-1 flex items-baseline justify-between text-[11px]">
          <span className="font-medium text-muted">{label}</span>
          <span className="num text-faint">{hint}</span>
        </div>
      )}
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ExtLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`group inline-flex items-center gap-1 text-accent hover:underline ${className}`}>
      {children}
      <ArrowUpRight className="h-3 w-3 opacity-60 transition group-hover:opacity-100" />
    </a>
  );
}

export function Divider() {
  return <div className="h-px w-full bg-line" />;
}
