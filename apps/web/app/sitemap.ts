import type { MetadataRoute } from "next";
import { competitorPath, competitors, competitorsUpdated } from "@/features/marketing/compare/competitors";
import { guides, guidesIndexUpdated } from "@/features/guides/content";
import { guidePath, guidesPath } from "@/features/guides/guide-page";
import { comparePath, compareUpdated } from "@/features/marketing/compare/content";
import { pricingPath } from "@/features/marketing/limits";
import { references, tools, toolsIndexUpdated } from "@/features/tools/catalog";
import { siteURL } from "@/lib/site";

// Bump these when the page's content changes.
const pages = [
  { path: "", updated: "2026-11-29", priority: 1 },
  { path: comparePath, updated: compareUpdated, priority: 0.8 },
  { path: pricingPath, updated: "2026-11-26", priority: 0.8 },
  { path: "/support", updated: "2026-11-30", priority: 0.5 },
  { path: "/terms", updated: "2026-11-30", priority: 0.2 },
  { path: "/privacy", updated: "2026-11-30", priority: 0.2 },
  { path: "/refunds", updated: "2026-11-23", priority: 0.2 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages.map((page) => ({ url: siteURL + page.path, lastModified: page.updated, priority: page.priority })),
    ...competitors.map((competitor) => ({ url: siteURL + competitorPath(competitor), lastModified: competitorsUpdated, priority: 0.8 })),
    { url: siteURL + "/tools", lastModified: toolsIndexUpdated, priority: 0.6 },
    ...tools.map((tool) => ({ url: siteURL + tool.href, lastModified: tool.updated, priority: 0.8 })),
    ...references.map((reference) => ({ url: siteURL + reference.href, lastModified: reference.updated, priority: 0.7 })),
    { url: siteURL + guidesPath, lastModified: guidesIndexUpdated, priority: 0.6 },
    ...guides.map((guide) => ({ url: siteURL + guidePath(guide), lastModified: guide.updated, priority: 0.7 })),
  ];
}
