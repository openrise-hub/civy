import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/edition";

const TRAINING_SCRAPERS = [
  "GPTBot",
  "CCBot",
  "Bytespider",
  "Meta-ExternalAgent",
  "Amazonbot",
  "anthropic-ai",
  "Google-Extended",
] as const;

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/try", "/talent", "/privacy", "/terms", "/refunds", "/p/"],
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
      ...TRAINING_SCRAPERS.map((agent) => ({
        userAgent: agent,
        disallow: ["/"],
      })),
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
