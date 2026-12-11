import type { MetadataRoute } from "next";

const SITE = "https://comptaboutique.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/inscription`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/connexion`, changeFrequency: "monthly", priority: 0.5 },
  ];
}
