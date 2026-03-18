import type { MetadataRoute } from "next";

import { appConfig } from "@/modules/shared/core/config/app.config";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/pricing", "/templates", "/login", "/register", "/legal", "/privacy", "/terms"];

  return routes.map((route) => ({
    url: `${appConfig.url}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
