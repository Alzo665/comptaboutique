"use client";

import { useRef, useState } from "react";
import { useT } from "@/components/Langue";
import { ImageProduit } from "@/components/ImageProduit";
import { ICONES, suggererIcone } from "@/lib/icones";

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
  // Image choisie à la main ; sinon celle devinée d'après le nom (« Riz » → 🍚)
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
    <div className="space-y-2 rounded-lg border border-gray-200 p-3 sm:col-span-2">
      <input type="hidden" name="icone" value={choisie} />
      <input type="hidden" name="photoAction" value={action} />
      {photo && <input type="hidden" name="photo" value={photo} />}
      <div className="flex items-center gap-3">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={64} height={64} className="h-16 w-16 rounded-lg object-cover" />
        ) : (
          <ImageProduit p={{ id: produit?.id ?? 0, nom: nom || "?", icone: icone || null, photo_v: photoActuelle ? produit!.photo_v : 0 }} taille={64} />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-medium">{t("image.titre")}</p>
          <p className="text-sm text-gray-600">{t("image.aide")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-sec px-3 py-2 text-sm" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}>🖼️ {t("image.choisir")}</button>
        <button type="button" className="btn-sec px-3 py-2 text-sm" onClick={() => fichier.current?.click()}>📷 {t("image.photo")}</button>
        {(photo || photoActuelle) && (
          <button type="button" className="px-2 py-2 text-sm text-red-600 hover:underline"
            onClick={() => { setPhoto(null); if (produit?.photo_v) setRetirer(true); }}>{t("image.retirer")}</button>
        )}
      </div>
      <input ref={fichier} type="file" accept="image/*" capture="environment" className="hidden" data-photo-produit
        onChange={(e) => { choisirFichier(e.target.files?.[0]); e.target.value = ""; }} />
      {erreur && <p className="text-sm text-red-600">{t("err.photo")}</p>}
      {(ouvert || (!icone && !photo && !photoActuelle && nom.trim().length >= 3)) && (
        <div className="grid max-h-56 grid-cols-6 gap-1 overflow-y-auto rounded-lg bg-gray-50 p-1 sm:grid-cols-10" role="listbox" aria-label={t("image.choisir")}>
          {ICONES.map((i) => (
            <button key={i.e} type="button" title={i.n} aria-label={i.n} aria-selected={icone === i.e}
              onClick={() => { setChoisie(i.e); setPhoto(null); if (produit?.photo_v) setRetirer(true); setOuvert(false); }}
              className={`flex aspect-square items-center justify-center rounded-lg text-3xl leading-none hover:bg-white ${icone === i.e ? "bg-white ring-2 ring-marque-500" : ""}`}>
              {i.e}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
