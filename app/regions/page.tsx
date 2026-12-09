import type { Metadata } from "next";
import { getPrices, getRegions } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { RegionsView } from "./view";

export const metadata: Metadata = { title: "Regions & Geos", description: "Azure regions, geographies, pairings, availability zones and priced service presence." };
export const revalidate = 300;

export default async function RegionsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { regions } = getRegions();
  const prices = getPrices();
  return (
    <>
      <PageHeader
        eyebrow="Regions · Geo Scope"
        title="Regions & Geographies"
        desc="Every Azure region across public, government and China clouds - with pairings, availability zones and the priced services present in each."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <RegionsView regions={regions} prices={prices} initialQuery={q || ""} />
      </div>
    </>
  );
}
