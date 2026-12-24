import type { MetadataRoute } from "next";
import { IS_PUBLIC, SITE_URL } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return IS_PUBLIC ? { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
