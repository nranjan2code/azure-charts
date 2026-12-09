import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Globe2, MapPinned } from "lucide-react";
import { getPrices, getRegions } from "@/lib/data";
import { presence } from "@/lib/analytics";
import { num } from "@/lib/format";
import { Card, PageHeader, SectionHeader } from "@/components/ui";
import { BarList } from "@/components/charts/Simple";
import { Heatmap } from "@/components/charts/Heatmap";

export const metadata: Metadata = { title: "Presence", description: "How Azure service presence distributes across regions and clouds." };
export const revalidate = 300;

export default function PresencePage() {
  const prices = getPrices();
  const { regions } = getRegions();
  const pres = presence(prices, regions);
  const publicRegions = regions.filter((r) => r.kind === "public");
  const govRegions = regions.filter((r) => r.kind === "government");
  const chinaRegions = regions.filter((r) => r.kind === "china");

  const topRegions = pres.official.filter((r) => r.services > 0).slice(0, 24);
  const topServices = prices.services.slice(0, 26);
  const rows = topServices.map((s) => ({
    label: s.name,
    values: topRegions.map((r) => (s.regions.includes(r.slug) ? 1 : 0)),
  }));

  const sovereign = [
    { label: "Public cloud", regions: publicRegions.length, tone: "text-accent" },
    { label: "Azure Government", regions: govRegions.length, tone: "text-warn" },
    { label: "Azure China", regions: chinaRegions.length, tone: "text-bad" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Regions · Presence"
        title="Presence Board"
        desc="Which services are priced in which regions - a dense dot-matrix of the Azure footprint, plus leaderboards for regions and sovereign clouds."
      />
      <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {sovereign.map((s) => (
            <Card key={s.label} className="flex items-center justify-between p-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-faint">{s.label}</div>
                <div className={`num mt-1 text-2xl font-semibold ${s.tone}`}>{s.regions}</div>
              </div>
              <Globe2 className="h-5 w-5 text-faint" />
            </Card>
          ))}
        </div>

        <section>
          <SectionHeader
            eyebrow="Dot matrix"
            title="Service × region presence"
            desc={`Top ${topServices.length} services by priced meters against the ${topRegions.length} busiest regions. A filled cell means the service has at least one priced meter there.`}
            action={<Link href="/heatmap" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">Interactive version <ArrowRight className="h-3 w-3" /></Link>}
          />
          <Card className="overflow-x-auto p-4">
            <Heatmap
              rows={rows}
              cols={topRegions.map((r) => r.name)}
              max={1}
              format="presence"
              cellHeight={18}
              labelWidth={190}
              colLabelEvery={2}
              legendLabel="presence"
            />
          </Card>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <SectionHeader eyebrow="Leaderboard" title="Busiest regions" desc="Sampled priced services present per region." />
            <Card className="p-4">
              <BarList items={pres.official.slice(0, 12).map((r) => ({ label: r.name, value: r.services, hint: r.geography }))} />
            </Card>
          </div>
          <div>
            <SectionHeader eyebrow="Leaderboard" title="Widest services" desc="Regions in which each service is priced." />
            <Card className="p-4">
              <BarList items={prices.services.slice(0, 12).map((s) => ({ label: s.name, value: s.regions.length, hint: s.family }))} />
            </Card>
          </div>
        </div>

        <Card className="flex items-start gap-3 p-4 text-[11px] leading-relaxed text-muted">
          <MapPinned className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p>
            Presence is inferred from retail price records, so a service with no public price list may be missing even if it is available.
            {num(pres.matched)} of {regions.length} named regions currently have at least one sampled priced service. Refresh the price snapshot for a wider scan.
          </p>
        </Card>
      </div>
    </>
  );
}
