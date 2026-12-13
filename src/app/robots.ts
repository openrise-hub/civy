import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/edition";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/try", "/privacy", "/terms", "/refunds", "/p/"],
        disallow: [
          "/dashboard",
          "/editor",
          "/onboarding",
          "/upgrade",
          "/api/",
          "/callback",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
