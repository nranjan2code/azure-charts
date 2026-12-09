import Link from "next/link";
import type { UpdateItem } from "@/lib/types";
import { shortDate } from "@/lib/format";
import { updateKind } from "@/lib/analytics";

const DOT: Record<string, string> = {
  launched: "bg-good",
  preview: "bg-accent",
  retirement: "bg-bad",
  development: "bg-warn",
  update: "bg-faint",
};

export function Ticker({ items }: { items: UpdateItem[] }) {
  if (!items.length) return null;
  const slice = items.slice(0, 14);
  const row = (ariaHidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={ariaHidden}>
      {slice.map((u) => (
        <Link
          key={`${u.id}-${ariaHidden}`}
          href={u.link}
          target="_blank"
          rel="noreferrer"
          className="group mx-5 inline-flex items-center gap-2 text-xs text-muted transition-colors hover:text-ink"
        >
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[updateKind(u)] || DOT.update}`} />
          <span className="num text-[10px] uppercase tracking-wider text-faint">{shortDate(u.date)}</span>
          <span className="max-w-[420px] truncate group-hover:underline">{u.title}</span>
        </Link>
      ))}
    </div>
  );
  return (
    <div className="ticker-wrap relative overflow-hidden border-y border-line bg-surface/60">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-bg to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-bg to-transparent" />
      <div className="flex w-max animate-ticker py-2.5">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
