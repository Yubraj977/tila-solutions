import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

const site = siteUrl();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCatalog();
  return [
    ...["/", "/courses", "/login", "/terms", "/privacy", "/refunds"].map((path) => ({ url: `${site}${path}` })),
    ...courses.map((c) => ({ url: `${site}/courses/${c.id}` })),
  ];
}
