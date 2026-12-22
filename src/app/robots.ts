import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

const site = siteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/student", "/account", "/dashboard", "/auth", "/reset-password"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
