"use client";

import { useEffect, useRef, useState } from "react";
import { CODE_DEMO, PRIX, RAYON_KM, activerDemo, delai, useDemo } from "@/lib/demo";

const Coche = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" strokeWidth="2.5" aria-hidden="true" style={{ flex: "none", marginTop: 1 }}><path d="M5 12l5 5L19 7" /></svg>
);

/** Formulaire du code d'accès au mode démo. */
export function AccesDemo({ texte = "Cette partie est en test. Saisissez le code d'accès pour l'essayer." }: { texte?: string }) {
  const [code, setCode] = useState("");
  const [faux, setFaux] = useState(false);
  return (
    <form className="scan" onSubmit={(ev) => {
      ev.preventDefault();
      if (code.trim() === CODE_DEMO) activerDemo(); else setFaux(true);
    }}>
      <p className="note">{texte}</p>
      <label className="search">
        <span className="sr-only">Code d&apos;accès</span>
        <input type="password" inputMode="numeric" autoComplete="off" placeholder="Code d'accès" value={code} onChange={(ev) => { setCode(ev.target.value); setFaux(false); }} />
      </label>
      {faux && <p className="note" role="alert" style={{ color: "var(--danger)" }}>Code incorrect.</p>}
      <button type="submit" className="btn">Entrer</button>
    </form>
  );
}

export type Raison = "recherche" | "zone" | "scan" | "previsions";

const TITRES: Record<Raison, string> = {
  recherche: "Cherche tes coins partout en France",
  zone: "Toute la carte de France avec Premium",
  scan: "Scanne sans attendre",
  previsions: "Prépare ta sortie du week-end",
};

/** Fenêtre Premium, affichée quand une limite gratuite est atteinte. */
export function Paywall({ raison, prochain, onClose }: { raison: Raison; prochain?: number; onClose: () => void }) {
  const fermer = useRef<HTMLButtonElement>(null);
  const rappel = useRef(onClose);
  rappel.current = onClose;
  useEffect(() => {
    fermer.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") rappel.current(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const d = useDemo();
  const attente = prochain ? delai(prochain - Date.now()) : "";
  const intro = raison === "recherche"
    ? `Tu as utilisé ta recherche gratuite${attente ? `, la prochaine revient dans ${attente}` : ""}. Avec Premium, la carte s'ouvre où tu veux, sans limite.`
    : raison === "previsions"
      ? "En gratuit, les prévisions couvrent aujourd'hui et demain. Avec Premium, tu vois les 5 jours pour choisir le meilleur moment."
    : raison === "zone"
      ? `En gratuit, la carte couvre ${RAYON_KM} km autour de toi. Avec Premium, elle s'ouvre partout en France.`
      : `Tes scans gratuits sont utilisés${attente ? `, ils reviennent dans ${attente}` : ""}. Avec Premium, tu scannes jusqu'à 30 fois par semaine.`;
  return (
    <div className="pw-fond" onClick={onClose}>
      <div className="pw" role="dialog" aria-modal="true" aria-labelledby="pw-titre" onClick={(e) => e.stopPropagation()}>
        <div className="pw-haut">
          <span className="mono" style={{ color: "var(--accent)" }}>{raison === "previsions" ? "GRATUIT · 2 JOURS DE PRÉVISIONS" : raison === "zone" ? `GRATUIT · ${RAYON_KM} KM AUTOUR DE TOI` : attente ? `PROCHAIN ESSAI DANS ${attente.toUpperCase()}` : "LIMITE GRATUITE ATTEINTE"}</span>
          <button ref={fermer} type="button" className="icon-btn" aria-label="Fermer" onClick={onClose} style={{ marginRight: -10, background: "transparent", border: 0, color: "var(--muted)", cursor: "pointer" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <h2 id="pw-titre">{TITRES[raison]}</h2>
        <p className="pw-texte">{intro}</p>
        <ul className="pw-liste">
          <li><Coche />Recherches de lieu illimitées, toute la France</li>
          <li><Coche />Scanner photo jusqu&apos;à 30 fois par semaine</li>
          <li><Coche />Prévisions de pousse sur 5 jours</li>
          <li><Coche />Fiches et quiz restent gratuits</li>
        </ul>
        <div className="pw-prix"><span>Premium</span><strong>{PRIX}<small> / an</small></strong></div>
        {d?.profil ? <a className="btn" href="/premium">Passer Premium</a> : <a className="btn" href="/compte">Créer mon compte et passer Premium</a>}
        <a className="btn btn-ghost" href="/premium">Voir les formules</a>
        <button type="button" className="pw-plus-tard" onClick={onClose}>Plus tard</button>
      </div>
    </div>
  );
}

/** Lien « Mon compte » en pied de page, visible seulement en mode démo. */
export function LienCompte() {
  const d = useDemo();
  if (!d?.demo) return null;
  return (
    <>
      {" · "}<a href="/compte">{d.profil ? `Mon compte${d.premium ? " (Premium)" : ""}` : "Créer un compte"}</a>
      {" · "}<a href="/premium">Premium</a>
    </>
  );
}
