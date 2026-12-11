"use client";

import { useState } from "react";
import { useT } from "@/components/Langue";

export function BoutonCopier({ texte }: { texte: string }) {
  const t = useT();
  const [copie, setCopie] = useState(false);
  return (
    <button
      type="button"
      className="btn-sec"
      onClick={async () => {
        try { await navigator.clipboard.writeText(texte.replace(/\s/g, "")); setCopie(true); } catch { /* ignoré */ }
      }}
    >
      {copie ? t("abo.copie") : t("abo.copier")}
    </button>
  );
}
