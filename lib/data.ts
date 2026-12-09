import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import type {
  LearningSnapshot, Meta, PricesSnapshot, ProductsSnapshot, Region,
  SlaSnapshot, SolutionsSnapshot, StatusSnapshot, TemplatesSnapshot, UpdateItem,
} from "./types";

const DATA = path.join(process.cwd(), "data");

// Note: no cross-request memoization on purpose - data is re-read per request so
// refreshed snapshots become visible as soon as pages revalidate. React's
// cache() dedupes reads within a single request.
function read<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, `${name}.json`), "utf8")) as T;
  } catch {
    return fallback;
  }
}

export const getMeta = cache((): Meta => read("meta", { generatedAt: "", sources: {} }));
export const getUpdates = cache((): { fetchedAt: string; items: UpdateItem[] } =>
  read("updates", { fetchedAt: "", items: [] }),
);
export const getPrices = cache((): PricesSnapshot =>
  read("services", { fetchedAt: "", source: "", scannedItems: 0, currency: "USD", regions: {}, services: [] }),
);
export const getRegions = cache((): { fetchedAt: string; regions: Region[] } => read("regions", { fetchedAt: "", regions: [] }));
export const getLearning = cache((): LearningSnapshot =>
  read("learning", { fetchedAt: "", source: "", modules: [], paths: [], certifications: [], exams: [] }),
);
export const getProducts = cache((): ProductsSnapshot => read("products", { fetchedAt: "", source: "", products: [] }));
export const getStatus = cache((): StatusSnapshot => read("status", { fetchedAt: "", source: "", incidents: [] }));
export const getSolutions = cache((): SolutionsSnapshot => read("solutions", { fetchedAt: "", source: "", items: [] }));
export const getTemplates = cache((): TemplatesSnapshot => read("templates", { fetchedAt: "", source: "", groups: [] }));
export const getSla = cache((): SlaSnapshot => read("sla", { fetchedAt: "", source: "", curated: "", services: [] }));
export const getRegionCoordinates = cache((): Record<string, [number, number]> => {
  const doc = read<{ coords?: Record<string, [number, number]> }>("curated/region-coordinates", {});
  return doc.coords || {};
});
export const getIcons = cache((): { source: string; icons: Record<string, string> } => {
  const doc = read<{ source?: string; icons?: Record<string, string> }>("icons", {});
  return { source: doc.source || "", icons: doc.icons || {} };
});

export const DATA_DIR = DATA;
