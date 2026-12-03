"use client";

import Shell from "@/components/Shell";
import { AccesDemo } from "@/components/Freemium";
import { PRIX, RAYON_KM, passerPremium, useDemo } from "@/lib/demo";

const LIGNES: [string, string, string][] = [
  ["Fiches espèces", "Oui", "Oui"],
  ["Quiz", "Oui", "Oui"],
  ["Prévisions de pousse", "2 jours", "5 jours"],
  ["Carte", `${RAYON_KM} km autour de soi`, "Toute la France"],
  ["Recherches de lieu", "1 / 6 h", "Illimitées"],
  ["Scanner photo", "3 / semaine", "30 / semaine"],
];

export default function Premium() {
  const d = useDemo();
  if (!d) return <Shell><p className="empty">Chargement…</p></Shell>;
  if (!d.demo) return <Shell><div className="head"><h1 className="h1-page">Lamelle Premium</h1></div><AccesDemo /></Shell>;

  return (
    <Shell>
      <div className="head">
        {d.profil && !d.premium && <span className="mono">Étape 2 sur 2 · Formule</span>}
        <h1 className="h1-page">Lamelle Premium</h1>
      </div>
      <div className="scan">
        <div className="offre">
          <span className="mono" style={{ color: "var(--accent)" }}>Premium</span>
          <span className="offre-prix">{PRIX}<small> / an</small></span>
          <span className="note">Soit environ 1,33 € par mois. Renouvellement annuel, résiliable à tout moment.</span>
        </div>
        <table className="comparatif">
          <thead><tr><th scope="col"><span className="sr-only">Fonction</span></th><th scope="col">Gratuit</th><th scope="col" className="col-premium">Premium</th></tr></thead>
          <tbody>{LIGNES.map(([a, g, p]) => <tr key={a}><th scope="row">{a}</th><td>{g}</td><td>{p}</td></tr>)}</tbody>
        </table>
        <p className="note">Au-delà de 3 jours, les prévisions météo sont moins fiables : l&apos;indice des derniers jours est une tendance.</p>
        {d.premium ? (
          <>
            <p className="note" role="status" style={{ color: "var(--ok)" }}>Premium est actif sur cet appareil.</p>
            <a className="btn btn-ghost" href="/carte">Ouvrir la carte</a>
          </>
        ) : d.profil ? (
          <button type="button" className="btn" onClick={() => passerPremium(true)}>Activer Premium (simulation)</button>
        ) : (
          <a className="btn" href="/compte">Créer mon compte</a>
        )}
        <p className="note" style={{ textAlign: "center" }}>Paiement pas encore en place : l&apos;activation est simulée, aucun montant n&apos;est débité.</p>
        {!d.premium && <a href="/carte" style={{ textAlign: "center", fontSize: 13, color: "var(--muted)" }}>Rester en gratuit</a>}
      </div>
    </Shell>
  );
}
