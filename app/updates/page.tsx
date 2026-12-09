import type { Metadata } from "next";
import { getUpdates } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { UpdatesView } from "./view";

export const metadata: Metadata = { title: "Signals · Updates", description: "The full Azure updates feed with filters, search and cadence charts." };
export const revalidate = 300;

export default async function UpdatesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { items } = getUpdates();
  return (
    <>
      <PageHeader
        eyebrow="Signals"
        title="Latest Updates"
        desc="Every announcement, preview, launch and retirement published on Microsoft's Azure updates feed - searchable, filterable and charted."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <UpdatesView items={items} initialQuery={q || ""} />
      </div>
    </>
  );
}
