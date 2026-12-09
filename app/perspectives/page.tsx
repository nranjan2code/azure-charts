import type { Metadata } from "next";
import { getPrices, getUpdates } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { PerspectivesView } from "./view";

export const metadata: Metadata = { title: "Perspectives", description: "Affinity, compliance and versatility maps derived from live Azure signals." };
export const revalidate = 300;

export default function PerspectivesPage() {
  const { items } = getUpdates();
  const prices = getPrices();
  return (
    <>
      <PageHeader
        eyebrow="Perspectives · Associations"
        title="Association Maps"
        desc="Three ways of looking at the same cloud: what ships together (affinity), what touches compliance, and what spans the most solution areas."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <PerspectivesView updates={items} prices={prices} />
      </div>
    </>
  );
}
