import type { Metadata } from "next";
import { getSla } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { SlaView } from "./view";

export const metadata: Metadata = { title: "SLA", description: "Azure service level agreements at a glance, with official links." };
export const revalidate = 300;

export default function SlaPage() {
  const sla = getSla();
  return (
    <>
      <PageHeader
        eyebrow="SLA"
        title="Service Level Agreements"
        desc="The uptime commitments behind Azure services - sorted, searchable and linked to the official SLA documents."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <SlaView sla={sla} />
      </div>
    </>
  );
}
