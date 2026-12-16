import type { Config } from "tailwindcss";

/** Les polices arabes sont ajoutées en secours à chaque famille : l'arabe s'affiche bien quelle que soit la page. */
const arabe = '"Noto Sans Arabic Variable"';
const secours = ["ui-sans-serif", "system-ui", arabe, "sans-serif"];

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Vert de la marque : confiance, argent, croissance
        marque: {
          50: "#eefbf3", 100: "#d6f5e2", 200: "#afe9c8", 300: "#7bd6a7", 400: "#45bb81",
          500: "#1f9d5c", 600: "#17804a", 700: "#14663d", 800: "#135233", 900: "#10432b", 950: "#062619",
        },
        // Neutres chauds (papier, encre)
        encre: {
          50: "#f8f7f4", 100: "#f1efea", 200: "#e4e1d9", 300: "#cfcabe", 400: "#a8a194",
          500: "#7d7668", 600: "#5f594d", 700: "#48433a", 800: "#2f2c26", 900: "#1d1b17", 950: "#11100d",
        },
        // Or : consignes, alertes douces, abonnement
        or: {
          50: "#fdf8ec", 100: "#faecc9", 200: "#f4d68e", 300: "#eebd55", 400: "#e8a52f",
          500: "#d4861a", 600: "#b36613", 700: "#8f4b14", 800: "#753d17", 900: "#623317",
        },
      },
      fontFamily: {
        // Interface de tous les jours
        sans: ['"Plus Jakarta Sans Variable"', ...secours],
        // Titres expressifs : accueil, connexion, en-têtes de page
        display: ['"Bricolage Grotesque Variable"', '"Plus Jakarta Sans Variable"', ...secours],
        // Montants et chiffres (chiffres à largeur fixe)
        chiffres: ['"Space Grotesk Variable"', '"Plus Jakarta Sans Variable"', ...secours],
        // Documents à imprimer (inventaire)
        serif: ['"Source Serif 4 Variable"', "ui-serif", "Georgia", arabe, "serif"],
        // Codes, numéros, données techniques
        mono: ['"JetBrains Mono Variable"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        carte: "0 1px 2px rgba(29,27,23,0.04), 0 1px 1px rgba(29,27,23,0.03)",
        levee: "0 1px 2px rgba(29,27,23,0.05), 0 8px 24px -8px rgba(29,27,23,0.12)",
        bouton: "inset 0 1px 0 rgba(255,255,255,0.14), 0 1px 2px rgba(6,38,25,0.25)",
      },
      borderRadius: { "2xl": "1.125rem" },
      letterSpacing: { titre: "-0.025em" },
    },
  },
  plugins: [],
} satisfies Config;
