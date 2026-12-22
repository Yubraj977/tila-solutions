import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/student", "/account", "/dashboard", "/auth", "/reset-password"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
