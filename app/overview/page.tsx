import type { Metadata } from "next";
import { getIcons, getPrices } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { OverviewView } from "./view";

export const metadata: Metadata = { title: "Services overview", description: "The Azure service directory with real price ranges, regional reach and sampled meters." };
export const revalidate = 300;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const prices = getPrices();
  return (
    <>
      <PageHeader
        eyebrow="Overview · General"
        title="Azure Services"
        desc="The service directory, rebuilt from live retail pricing records - each service with its regional reach, entry price and sampled meters."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <OverviewView services={prices.services} regionNames={prices.regions} scannedItems={prices.scannedItems} initialQuery={q || ""} icons={getIcons().icons} />
      </div>
    </>
  );
}
