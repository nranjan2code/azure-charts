import type { Metadata } from "next";
import { getSolutions, getTemplates } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { SolutionsView } from "./view";

export const metadata: Metadata = { title: "Solutions", description: "Azure architecture references and quickstart ARM/Bicep template families." };
export const revalidate = 300;

export default function SolutionsPage() {
  const solutions = getSolutions();
  const templates = getTemplates();
  return (
    <>
      <PageHeader
        eyebrow="Solutions"
        title="Solution Explorer"
        desc="Reference architectures discovered from Microsoft Learn, plus the official Azure quickstart template repository, organized for browsing."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <SolutionsView solutions={solutions} templates={templates} />
      </div>
    </>
  );
}
