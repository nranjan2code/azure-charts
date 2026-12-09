import type { Metadata } from "next";
import { getUpdates } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { LifecycleView } from "./view";

export const metadata: Metadata = { title: "Lifecycle", description: "Previews, general availability and deprecations across Azure - board and timeline views." };
export const revalidate = 300;

export default function LifecyclePage() {
  const { items } = getUpdates();
  return (
    <>
      <PageHeader
        eyebrow="Lifecycle"
        title="Lifecycle Board"
        desc="Where every Azure update sits in its life: in preview, generally available, announced, or on the way out. Two views - a board and a chronological feed."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <LifecycleView items={items} />
      </div>
    </>
  );
}
