import type { Metadata } from "next";
import { getPrices, getRegions, getUpdates } from "@/lib/data";
import { countBy } from "@/lib/analytics";
import { PageHeader } from "@/components/ui";
import { QuizView } from "./view";

export const metadata: Metadata = { title: "Azure Quiz", description: "A quiz generated from live Azure data - regions, services and update signals." };
export const revalidate = 300;

export default function QuizPage() {
  const { regions } = getRegions();
  const prices = getPrices();
  const { items } = getUpdates();
  const productCounts = countBy(items, (u) => u.products).filter((p) => p.count >= 3).map((p) => [p.label, p.count] as [string, number]);

  return (
    <>
      <PageHeader eyebrow="Fun" title="Azure Quiz" desc="Eight questions, generated fresh from the live snapshots. Regions, service families, prices and update counts - no trivia from memory." />
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <QuizView
          regions={regions.map((r) => ({ name: r.name, geography: r.geography }))}
          services={prices.services.map((s) => ({ name: s.name, family: s.family, regionCount: s.regions.length }))}
          productCounts={productCounts}
        />
      </div>
    </>
  );
}
