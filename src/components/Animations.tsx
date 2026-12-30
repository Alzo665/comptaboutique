"use client";
import { useEffect } from "react";

/**
 * Animations de la page d'accueil, sans bibliothèque :
 * - data-apparait : le bloc glisse en place quand on arrive dessus en faisant défiler ;
 * - data-relief : la maquette s'incline en 3D en suivant la souris (ordinateur seulement).
 * Sans JavaScript, ou si l'appareil demande moins d'animations, tout reste simplement affiché.
 */
export function Animations() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const html = document.documentElement;
    const minuteries: number[] = [];

    const blocs = [...document.querySelectorAll<HTMLElement>("[data-apparait]")];
    // Ce qui est déjà à l'écran reste affiché : pas de clignotement au chargement.
    const caches = blocs.filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    blocs.filter((el) => !caches.includes(el)).forEach((el) => el.removeAttribute("data-apparait"));
    html.classList.add("anim-ok");
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add("visible");
        obs.unobserve(el);
        // Une fois en place, le bloc retrouve ses propres effets de survol.
        minuteries.push(window.setTimeout(() => { el.removeAttribute("data-apparait"); el.classList.remove("visible"); }, 1500));
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    caches.forEach((el) => obs.observe(el));

    const relief = document.querySelector<HTMLElement>("[data-relief]");
    let image = 0;
    const suivre = (e: PointerEvent) => {
      if (!relief) return;
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => {
        const r = relief.getBoundingClientRect();
        const borne = (v: number) => Math.max(-1, Math.min(1, v));
        relief.style.setProperty("--ry", `${borne((e.clientX - r.left - r.width / 2) / window.innerWidth * 2) * 9}deg`);
        relief.style.setProperty("--rx", `${borne((e.clientY - r.top - r.height / 2) / window.innerHeight * 2) * -7}deg`);
      });
    };
    const souris = relief && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (souris) window.addEventListener("pointermove", suivre, { passive: true });

    return () => {
      obs.disconnect();
      minuteries.forEach(clearTimeout);
      cancelAnimationFrame(image);
      if (souris) window.removeEventListener("pointermove", suivre);
      html.classList.remove("anim-ok");
    };
  }, []);
  return null;
}
