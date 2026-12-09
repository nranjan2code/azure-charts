import type { Metadata } from "next";
import { getIcons, getPrices, getRegions } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { PricingView } from "./view";

export const metadata: Metadata = { title: "Pricing", description: "Pick services and regions, compare entry prices across regions, and inspect live SKU-level meters." };
export const revalidate = 300;

export default function PricingPage() {
  const prices = getPrices();
  const { regions } = getRegions();
  return (
    <>
      <PageHeader
        eyebrow="Overview · Pricing"
        title="Price Explorer"
        desc="Pick a service and up to four regions: compare entry prices side by side, then drill into every live SKU meter. Retail USD prices from the Azure Retail Prices API."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <PricingView services={prices.services} regions={regions} icons={getIcons().icons} />
      </div>
    </>
  );
}
