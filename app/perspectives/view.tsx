"use client";

import { useMemo, useState } from "react";
import { GitBranch, Radar, ShieldCheck, Sparkles } from "lucide-react";
import type { PricesSnapshot, UpdateItem } from "@/lib/types";
import { affinity, productProfiles } from "@/lib/analytics";
import { Badge, Card, EmptyState } from "@/components/ui";
import { BarList } from "@/components/charts/Simple";
import { Chips, SearchBox } from "@/components/explorer";

type Tab = "affinity" | "compliance" | "versatility";

export function PerspectivesView({ updates, prices }: { updates: UpdateItem[]; prices: PricesSnapshot }) {
  const [tab, setTab] = useState<Tab>("affinity");
  const [q, setQ] = useState("");

  const pairs = useMemo(() => affinity(updates, 60), [updates]);
  const profiles = useMemo(() => productProfiles(updates), [updates]);
  const maxScore = pairs[0]?.score || 1;

  const filteredPairs = useMemo(() => pairs.filter((p) => !q || `${p.a} ${p.b}`.toLowerCase().includes(q.toLowerCase())), [pairs, q]);
  const filteredCompliance = useMemo(() => profiles.compliance.filter((p) => !q || p.product.toLowerCase().includes(q.toLowerCase())), [profiles.compliance, q]);
  const filteredVersatility = useMemo(() => profiles.versatile.filter((p) => !q || p.product.toLowerCase().includes(q.toLowerCase())), [profiles.versatile, q]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Chips
          options={[{ key: "affinity", label: "Affinity map" }, { key: "compliance", label: "Compliance map" }, { key: "versatility", label: "Versatility map" }]}
          value={tab}
          onChange={(v) => setTab(v as Tab)}
          showAll={false}
        />
        <SearchBox value={q} onChange={setQ} placeholder="Filter products…" className="w-56" />
      </div>

      {tab === "affinity" && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><GitBranch className="h-3.5 w-3.5 text-accent" /> Product affinities</div>
              <Badge tone="accent">{filteredPairs.length} pairs</Badge>
            </div>
            {filteredPairs.length === 0 ? <EmptyState title="No pairs match" /> : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {filteredPairs.slice(0, 24).map((p) => (
                  <li key={`${p.a}-${p.b}`} className="rounded-xl border border-line bg-surface p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 text-[11px] text-ink">
                        <span className="truncate">{p.a}</span>
                        <span className="mx-1 text-faint">×</span>
                        <span className="truncate">{p.b}</span>
                      </div>
                      <span className="num shrink-0 rounded-full bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">{p.count}</span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${(p.score / maxScore) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div className="space-y-4">
            <Card className="p-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">How to read it</div>
              <p className="text-[11px] leading-relaxed text-muted">
                Two products are <em>affine</em> when they appear in the same Azure updates. The score normalizes co-occurrence by each
                product&apos;s own volume, so a niche pair that always ships together can outrank a popular pair that merely shares a feed.
              </p>
              <div className="mt-3"><BarList items={profiles.versatile.slice(0, 5).map((p) => ({ label: p.product, value: p.updates, hint: `${p.areas} areas` }))} /></div>
            </Card>
            <Card className="p-4 text-[11px] leading-relaxed text-muted">
              <div className="mb-1 flex items-center gap-1 font-medium text-ink"><Sparkles className="h-3 w-3 text-accent" /> AI-powered, honestly</div>
              This is a deterministic co-occurrence model over {updates.length} real updates - no black box, and every number can be traced back to the feed.
            </Card>
          </div>
        </div>
      )}

      {tab === "compliance" && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Card className="p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><ShieldCheck className="h-3.5 w-3.5 text-accent" /> Compliance-tagged products</div>
            <BarList items={filteredCompliance.slice(0, 18).map((p) => ({ label: p.product, value: p.compliance, hint: `${p.areas} areas` }))} />
          </Card>
          <Card className="p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Method</div>
            <p className="text-[11px] leading-relaxed text-muted">
              An update counts as compliance-related when its title or categories mention security, governance, identity,
              policy, sovereign clouds, privacy or protection. Products are ranked by how often they ship such updates.
            </p>
            <div className="mt-3 flex flex-wrap gap-1">
              {["security", "governance", "identity", "policy", "sovereign", "privacy", "protection"].map((t) => <span key={t} className="rounded border border-line px-1.5 py-0.5 text-[9px] text-faint">{t}</span>)}
            </div>
          </Card>
        </div>
      )}

      {tab === "versatility" && (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Card className="p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted"><Radar className="h-3.5 w-3.5 text-accent" /> Most versatile products</div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {filteredVersatility.slice(0, 16).map((p) => (
                <li key={p.product} className="rounded-xl border border-line p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] font-medium text-ink">{p.product}</span>
                    <span className="num shrink-0 text-[10px] text-faint">{p.areas} areas</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {p.areaList.slice(0, 4).map((a) => <span key={a} className="rounded bg-surface-2 px-1.5 py-0.5 text-[9px] text-muted">{a}</span>)}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">Method</div>
            <p className="text-[11px] leading-relaxed text-muted">
              Versatility counts the distinct Azure solution areas a product appears under across the feed - a proxy for
              how broadly it is positioned. {prices.services.length} priced services and {updates.length} updates feed the maps on this page.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
