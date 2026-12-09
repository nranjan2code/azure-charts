export type NavItem = { href: string; label: string; short?: string; desc?: string };

export const PRIMARY_NAV: NavItem[] = [
  { href: "/updates", label: "Signals", short: "Updates", desc: "The latest Azure announcements, previews and retirements" },
  { href: "/overview", label: "Services", desc: "The Azure service directory with real pricing signals" },
  { href: "/heatmap", label: "Heat Maps", desc: "Activity and regional reach across the cloud" },
  { href: "/atlas", label: "Atlas", desc: "Intelligent cross-linked explorer: services ↔ regions" },
  { href: "/lifecycle", label: "Lifecycle", desc: "Previews, GA and deprecation timelines" },
  { href: "/regions", label: "Regions", desc: "Azure geographies, pairings and presence" },
  { href: "/learning", label: "Learning", desc: "Microsoft Learn modules, paths and certifications" },
  { href: "/solutions", label: "Solutions", desc: "Architecture guidance and quickstart templates" },
  { href: "/perspectives", label: "Perspectives", desc: "Affinity, compliance and versatility maps" },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/pricing", label: "Pricing", desc: "Live SKU prices by service and region" },
  { href: "/presence", label: "Presence", desc: "Service availability across regions" },
  { href: "/sla", label: "SLA", desc: "Service level agreements at a glance" },
  { href: "/macro", label: "MacroState", desc: "The state of the cloud in aggregate" },
  { href: "/quiz", label: "Quiz", desc: "Test your Azure instincts" },
  { href: "/about", label: "About", desc: "Data sources, freshness and the refresh pipeline" },
];

export const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];
