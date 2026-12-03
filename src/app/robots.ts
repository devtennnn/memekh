import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/settings", "/saved", "/following", "/notifications", "/welcome", "/auth/", "/reset-password"] }],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
