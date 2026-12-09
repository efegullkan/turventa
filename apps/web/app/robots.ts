import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/dashboard-demo", "/admin", "/onboarding", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email"],
      },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
