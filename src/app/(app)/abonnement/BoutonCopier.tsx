"use client";

import { useState } from "react";
import { useT } from "@/components/Langue";
import { Check, Copy } from "lucide-react";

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
      {copie ? <><Check size={16} className="text-marque-600" aria-hidden />{t("abo.copie")}</> : <><Copy size={16} aria-hidden />{t("abo.copier")}</>}
    </button>
  );
}
