import type { Metadata } from "next";
import { getLearning, getProducts } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { LearningView } from "./view";

export const metadata: Metadata = { title: "Learning", description: "Azure learning modules, paths, certifications and exams from the Microsoft Learn catalog." };
export const revalidate = 300;

export default async function LearningPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const learning = getLearning();
  const { products } = getProducts();
  return (
    <>
      <PageHeader
        eyebrow="Learning"
        title="Learning Explorer"
        desc="Modules, paths, certifications and exams from the Microsoft Learn catalog, filtered to Azure and ranked by popularity."
      />
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <LearningView learning={learning} products={products} initialQuery={q || ""} />
      </div>
    </>
  );
}
