import type { Metadata } from "next";
import { getPrices, getRegions, getUpdates } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { HeatmapView } from "./view";

export const metadata: Metadata = { title: "Heat Maps", description: "Activity over time and regional reach across the Azure cloud, as dense heat maps." };
export const revalidate = 300;

export default function HeatmapPage() {
  const { items } = getUpdates();
  const prices = getPrices();
  const { regions } = getRegions();
  return (
    <>
      <PageHeader
        eyebrow="Signals · Heat Maps"
        title="Azure Heat Maps"
        desc="Two lenses over the same cloud: how much is moving (activity), and where it lives (regional reach). Cells are values - hover for exact numbers."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <HeatmapView updates={items} prices={prices} regions={regions} />
      </div>
    </>
  );
}
