import type { MetadataRoute } from "next";

import { appConfig } from "@/modules/shared/core/config/app.config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/documents", "/settings"],
    },
    sitemap: `${appConfig.url}/sitemap.xml`,
  };
}
