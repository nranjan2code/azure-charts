// Shapes of the JSON snapshots produced by scripts/refresh.mjs.

export type SourceMeta = {
  label: string;
  url: string;
  snapshot: string;
  fetchedAt: string;
  count?: number;
  status: "ok" | "error" | "curated";
  error?: string;
};

export type Meta = { generatedAt: string; sources: Record<string, SourceMeta> };

export type UpdateItem = {
  id: string;
  title: string;
  link: string;
  description: string;
  categories: string[];
  date: string;
  status: string;
  areas: string[];
  products: string[];
};

export type ServiceSample = { sku: string; product: string; price: number; unit: string; region: string };

export type Service = {
  id: string;
  name: string;
  family: string;
  regions: string[];
  productCount: number;
  meters: number;
  units: Record<string, { min: number; max: number }>;
  samples: ServiceSample[];
};

export type PricesSnapshot = {
  fetchedAt: string;
  source: string;
  scannedItems: number;
  currency: string;
  regions: Record<string, string>;
  services: Service[];
};

export type Region = {
  slug: string;
  name: string;
  availabilityZones: number;
  pairedRegion: string | null;
  physicalLocation: string;
  geography: string;
  kind: "public" | "government" | "china";
};

export type LearningModule = {
  uid: string;
  title: string;
  summary?: string;
  url: string;
  minutes?: number;
  levels?: string[];
  roles?: string[];
  products?: string[];
  subjects?: string[];
  popularity: number;
  modified?: string;
  icon?: string;
};

export type LearningPath = Omit<LearningModule, "minutes" | "subjects" | "modified"> & { minutes?: number; modules?: number };
export type Certification = { uid: string; title: string; url: string; levels?: string[]; roles?: string[]; products?: string[]; exams?: number };
export type Exam = { uid: string; title: string; url: string; levels?: string[]; products?: string[]; duration?: number };

export type LearningSnapshot = {
  fetchedAt: string;
  source: string;
  modules: LearningModule[];
  paths: LearningPath[];
  certifications: Certification[];
  exams: Exam[];
};

export type Product = { id: string; name: string };
export type ProductsSnapshot = { fetchedAt: string; source: string; products: Product[] };

export type StatusIncident = { id: string; title: string; description: string; date: string; link: string; categories: string[] };
export type StatusSnapshot = { fetchedAt: string; source: string; incidents: StatusIncident[] };

export type SolutionItem = { title: string; url: string; description: string; category: string };
export type SolutionsSnapshot = { fetchedAt: string; source: string; items: SolutionItem[] };

export type TemplateGroup = { name: string; url: string; templates: { name: string; url: string }[] };
export type TemplatesSnapshot = { fetchedAt: string; source: string; groups: TemplateGroup[] };

export type SlaService = { name: string; slug: string; category: string; sla: string; note?: string; url: string };
export type SlaSnapshot = { fetchedAt: string; source: string; curated: string; services: SlaService[] };
