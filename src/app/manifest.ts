import type { MetadataRoute } from "next";

/** Application installable sur téléphone et ordinateur (bouton « Installer l'application »). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ComptaBoutique",
    short_name: "ComptaBoutique",
    description: "Gérez votre boutique depuis votre téléphone : stock, caisse, dépenses, dettes et bénéfices.",
    start_url: "/tableau-de-bord",
    scope: "/",
    display: "standalone",
    background_color: "#062619",
    theme_color: "#17804a",
    lang: "fr",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512m", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icone.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
