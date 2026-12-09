import type { Metadata } from "next";
import { getIcons, getLearning, getPrices, getRegionCoordinates, getRegions, getUpdates } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { AtlasView } from "./view";

export const metadata: Metadata = { title: "Atlas", description: "An intelligent heat map: explore services by what ships with them, or regions by what's available there and where else to find it." };
export const revalidate = 300;

export default async function AtlasPage({ searchParams }: { searchParams: Promise<{ mode?: string; service?: string; region?: string }> }) {
  const sp = await searchParams;
  const prices = getPrices();
  const { regions } = getRegions();
  const coords = getRegionCoordinates();
  const { items } = getUpdates();
  const learning = getLearning();
  const initial = {
    mode: sp.mode === "region" ? ("region" as const) : ("service" as const),
    serviceId: sp.service && prices.services.some((s) => s.id === sp.service) ? sp.service : "",
    regionSlug: sp.region && regions.some((r) => r.slug === sp.region) ? sp.region : "",
  };
  return (
    <>
      <PageHeader
        eyebrow="Heat Maps · Atlas"
        title="Intelligent Atlas"
        desc="Cross-linked heat maps with a brain: select a service to see everything that goes with it, or a region to see what's available there - and the nearest region for anything that isn't."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <AtlasView
          services={prices.services}
          regions={regions}
          regionNames={prices.regions}
          coords={coords}
          productUpdates={items.map((u) => u.products)}
          initial={initial}
          icons={getIcons().icons}
          mentions={{ updates: items.map((u) => u.title), learning: learning.modules.map((m) => m.title) }}
        />
      </div>
    </>
  );
}
