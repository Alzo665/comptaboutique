import type { MetadataRoute } from "next";

const SITE = "https://comptaboutique.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    // Seules les pages publiques intéressent Google ; les pages des boutiques sont privées.
    rules: { userAgent: "*", allow: ["/", "/inscription", "/connexion"], disallow: ["/admin", "/compte", "/tableau-de-bord", "/ventes", "/produits", "/depenses", "/dettes", "/abonnement"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
