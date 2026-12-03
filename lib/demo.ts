"use client";

import { useCallback, useEffect, useState } from "react";

// Mode freemium simulé : tout est stocké dans le navigateur, rien sur un serveur.
// Il ne s'active qu'après le code d'accès ; les autres visiteurs gardent le site sans limite.

export const CODE_DEMO = "666"; // pas une vraie protection : le code est lisible dans le JavaScript
const K_DEMO = "lamelle-demo";
const K_DEMO_ANCIEN = "lamelle-scanner"; // code déjà saisi sur le scanner
const K_PROFIL = "lamelle-profil";
const K_PREMIUM = "lamelle-premium";
const K_USAGE = "lamelle-usage-";
const EVT = "lamelle-demo";

export const PRIX = "15,99 €";
export const RAYON_KM = 10;
export const LIMITES = {
  recherche: { max: 1, fenetre: 6 * 3600_000, libelle: "1 recherche toutes les 6 h" },
  scan: { max: 3, fenetre: 7 * 24 * 3600_000, libelle: "3 scans par semaine" },
  scanPremium: { max: 30, fenetre: 7 * 24 * 3600_000, libelle: "30 scans par semaine" },
} as const;
export type Usage = keyof typeof LIMITES;

export interface Profil { email: string; prenom: string; nom: string; adresse: string }

const lire = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const ecrire = (k: string, v: string | null) => {
  try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event(EVT));
};

export const activerDemo = () => ecrire(K_DEMO, "1");

/** Utilisations encore permises dans la fenêtre, et date de la prochaine remise à zéro. */
export function quota(u: Usage) {
  const { max, fenetre } = LIMITES[u];
  const now = Date.now();
  let liste: number[] = [];
  try { liste = JSON.parse(lire(K_USAGE + u) || "[]").filter((t: number) => now - t < fenetre); } catch { liste = []; }
  return { restant: Math.max(0, max - liste.length), max, prochain: liste.length ? Math.min(...liste) + fenetre : 0 };
}

export function utiliser(u: Usage) {
  const { fenetre } = LIMITES[u];
  const now = Date.now();
  let liste: number[] = [];
  try { liste = JSON.parse(lire(K_USAGE + u) || "[]").filter((t: number) => now - t < fenetre); } catch { liste = []; }
  liste.push(now);
  ecrire(K_USAGE + u, JSON.stringify(liste));
}

export const remettreCompteurs = () => (Object.keys(LIMITES) as Usage[]).forEach((u) => ecrire(K_USAGE + u, null));
export const enregistrerProfil = (p: Profil) => ecrire(K_PROFIL, JSON.stringify(p));
export const deconnecter = () => { ecrire(K_PROFIL, null); ecrire(K_PREMIUM, null); };
export const passerPremium = (oui: boolean) => ecrire(K_PREMIUM, oui ? "1" : null);

/** Temps restant lisible : « 3 j 4 h », « 5 h 12 », « 12 min ». */
export function delai(ms: number) {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(min / 60);
  if (h >= 24) return `${Math.floor(h / 24)} j ${h % 24} h`;
  return h ? `${h} h ${String(min % 60).padStart(2, "0")}` : `${min} min`;
}

/** État du mode démo, mis à jour quand une page change le stockage. null = pas encore lu (premier rendu). */
export function useDemo() {
  const lireEtat = useCallback(() => {
    let profil: Profil | null = null;
    try { profil = JSON.parse(lire(K_PROFIL) || "null"); } catch { profil = null; }
    return { demo: lire(K_DEMO) === "1" || lire(K_DEMO_ANCIEN) === "1", premium: lire(K_PREMIUM) === "1", profil };
  }, []);
  const [etat, setEtat] = useState<ReturnType<typeof lireEtat> | null>(null);
  useEffect(() => {
    const maj = () => setEtat(lireEtat());
    maj();
    window.addEventListener(EVT, maj);
    window.addEventListener("storage", maj);
    return () => { window.removeEventListener(EVT, maj); window.removeEventListener("storage", maj); };
  }, [lireEtat]);
  return etat;
}
