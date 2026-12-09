import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col items-center px-4 py-24 text-center sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
        <Compass className="h-7 w-7" />
      </div>
      <div className="num mt-4 text-xs uppercase tracking-[0.3em] text-faint">404 · off the map</div>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">This region doesn&apos;t exist.</h1>
      <p className="mt-2 max-w-md text-sm text-muted">The page you&apos;re looking for isn&apos;t in the catalog. Try the command palette (⌘K) or head back to the explorer.</p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>
        <Link href="/overview" className="rounded-xl border border-line px-4 py-2 text-sm text-ink">Browse services</Link>
      </div>
    </div>
  );
}
