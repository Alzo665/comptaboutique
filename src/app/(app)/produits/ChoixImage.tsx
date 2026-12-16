"use client";

import { useRef, useState } from "react";
import { useT } from "@/components/Langue";
import { ImageProduit } from "@/components/ImageProduit";
import { Camera, LayoutGrid, Trash2 } from "lucide-react";
import { ICONES, suggererIcone } from "@/lib/icones";
import { COULEURS_FAMILLE, picto } from "@/lib/pictos";

const COTE = 192; // pixels : assez net sur téléphone, ≈ 10 Ko

/** Réduit la photo du téléphone (souvent 3 à 5 Mo) en un petit carré de 192 px, avant tout envoi. */
async function reduire(fichier: File): Promise<string> {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url;
    });
    const c = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = COTE; canvas.height = COTE;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, COTE, COTE);
    ctx.drawImage(img, (img.naturalWidth - c) / 2, (img.naturalHeight - c) / 2, c, c, 0, 0, COTE, COTE);
    const webp = canvas.toDataURL("image/webp", 0.72);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ChoixImage({ produit, nom }: {
  produit: { id: number; icone: string | null; photo_v: number } | null; nom: string;
}) {
  const t = useT();
  // Image choisie à la main ; sinon celle devinée d'après le nom (« Riz » donne le bol de riz)
  // (seule l'image choisie est enregistrée : l'image devinée suit le nom s'il change)
  const [choisie, setChoisie] = useState(produit?.icone ?? "");
  const icone = choisie || suggererIcone(nom) || "";
  const [photo, setPhoto] = useState<string | null>(null); // nouvelle photo (data URL)
  const [retirer, setRetirer] = useState(false);
  const [erreur, setErreur] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const fichier = useRef<HTMLInputElement>(null);
  const photoActuelle = Boolean(produit?.photo_v) && !retirer && !photo;
  const action = photo ? "nouvelle" : retirer ? "retirer" : "garder";

  async function choisirFichier(f: File | undefined) {
    if (!f) return;
    setErreur(false);
    try { setPhoto(await reduire(f)); setRetirer(false); } catch { setErreur(true); }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-encre-200 bg-encre-50/50 p-4 sm:col-span-2">
      <input type="hidden" name="icone" value={choisie} />
      <input type="hidden" name="photoAction" value={action} />
      {photo && <input type="hidden" name="photo" value={photo} />}
      <div className="flex items-center gap-4">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={64} height={64} className="h-16 w-16 rounded-2xl object-cover ring-1 ring-inset ring-encre-900/5" />
        ) : (
          <ImageProduit p={{ id: produit?.id ?? 0, nom: nom || "?", icone: icone || null, photo_v: photoActuelle ? produit!.photo_v : 0 }} taille={64} />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-encre-900">{t("image.titre")}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-encre-500">{t("image.aide")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-sec px-3.5 py-2 text-sm" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}>
          <LayoutGrid size={16} aria-hidden />{t("image.choisir")}
        </button>
        <button type="button" className="btn-sec px-3.5 py-2 text-sm" onClick={() => fichier.current?.click()}>
          <Camera size={16} aria-hidden />{t("image.photo")}
        </button>
        {(photo || photoActuelle) && (
          <button type="button" className="btn-danger"
            onClick={() => { setPhoto(null); if (produit?.photo_v) setRetirer(true); }}><Trash2 size={15} aria-hidden />{t("image.retirer")}</button>
        )}
      </div>
      <input ref={fichier} type="file" accept="image/*" capture="environment" className="hidden" data-photo-produit
        onChange={(e) => { choisirFichier(e.target.files?.[0]); e.target.value = ""; }} />
      {erreur && <p className="text-sm text-red-600">{t("err.photo")}</p>}
      {(ouvert || (!icone && !photo && !photoActuelle && nom.trim().length >= 3)) && (
        <div className="barre-defilement-fine grid max-h-64 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl border border-encre-200 bg-white p-2 sm:grid-cols-10" role="listbox" aria-label={t("image.choisir")}>
          {ICONES.map((i) => {
            const pi = picto(i.e);
            if (!pi) return null;
            const Icone = pi.icone;
            const sel = icone === i.e;
            return (
              <button key={i.e} type="button" title={i.n} aria-label={i.n} aria-selected={sel}
                onClick={() => { setChoisie(i.e); setPhoto(null); if (produit?.photo_v) setRetirer(true); setOuvert(false); }}
                className={`flex aspect-square items-center justify-center rounded-xl ring-1 ring-inset transition hover:scale-105 ${COULEURS_FAMILLE[pi.famille]} ${sel ? "ring-2 ring-marque-600" : ""}`}>
                <Icone size={20} strokeWidth={1.8} aria-hidden />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
