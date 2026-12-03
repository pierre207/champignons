"use client";

import { useState } from "react";
import Shell from "@/components/Shell";
import { AccesDemo } from "@/components/Freemium";
import { deconnecter, enregistrerProfil, passerPremium, remettreCompteurs, useDemo } from "@/lib/demo";

export default function Compte() {
  const d = useDemo();
  const [f, setF] = useState({ email: "", prenom: "", nom: "", adresse: "", majeur: false, cgu: false, mdp: "" });
  const [erreur, setErreur] = useState("");
  const versScanner = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("retour") === "scanner";
  const champ = (k: "email" | "prenom" | "nom" | "adresse" | "mdp") => ({
    value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setF({ ...f, [k]: e.target.value }); setErreur(""); },
  });

  if (!d) return <Shell><p className="empty">Chargement…</p></Shell>;
  if (!d.demo) return <Shell><div className="head"><h1 className="h1-page">Mon compte</h1></div><AccesDemo /></Shell>;

  if (d.profil) {
    return (
      <Shell>
        <div className="head"><h1 className="h1-page">Mon compte</h1></div>
        <div className="scan">
          <div className="carte-profil">
            <div className="head-row">
              <strong style={{ fontSize: 17 }}>{d.profil.prenom} {d.profil.nom}</strong>
              <span className={`badge ${d.premium ? "b-premium" : "b-gratuit"}`}>{d.premium ? "PREMIUM" : "GRATUIT"}</span>
            </div>
            <span className="note">{d.profil.email}</span>
            <span className="note">{d.profil.adresse}</span>
          </div>
          {d.premium
            ? <button type="button" className="btn btn-ghost" onClick={() => passerPremium(false)}>Revenir en gratuit (démo)</button>
            : <a className="btn" href="/premium">Passer Premium</a>}
          <button type="button" className="btn btn-ghost" onClick={remettreCompteurs}>Remettre les compteurs à zéro (démo)</button>
          <button type="button" className="btn btn-ghost" onClick={deconnecter}>Se déconnecter</button>
          <p className="note">Mode démo : le compte est enregistré seulement sur cet appareil.</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="head">
        <span className="mono">{versScanner ? "Compte gratuit" : "Étape 1 sur 2 · Compte"}</span>
        <h1 className="h1-page">Crée ton compte</h1>
        <p className="note">{versScanner ? "Gratuit, il donne accès au scanner : 3 scans par semaine." : "Ensuite, tu choisis ta formule Premium."}</p>
      </div>
      <form className="scan form-compte" noValidate onSubmit={(e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErreur("Adresse e-mail invalide.");
        if (!f.prenom.trim() || !f.nom.trim() || !f.adresse.trim()) return setErreur("Tous les champs sont obligatoires.");
        if (f.mdp.length < 8) return setErreur("Le mot de passe doit faire au moins 8 caractères.");
        if (!f.majeur) return setErreur("Le compte est réservé aux personnes de 18 ans ou plus.");
        if (!f.cgu) return setErreur("Il faut accepter les conditions d'utilisation.");
        enregistrerProfil({ email: f.email.trim(), prenom: f.prenom.trim(), nom: f.nom.trim(), adresse: f.adresse.trim() });
        window.location.href = versScanner ? "/scanner" : "/premium";
      }}>
        <label>E-mail<input type="email" autoComplete="email" placeholder="prenom@exemple.fr" {...champ("email")} /></label>
        <div className="deux">
          <label>Prénom<input type="text" autoComplete="given-name" {...champ("prenom")} /></label>
          <label>Nom<input type="text" autoComplete="family-name" {...champ("nom")} /></label>
        </div>
        <label>Adresse<input type="text" autoComplete="street-address" placeholder="Rue, code postal, commune" {...champ("adresse")} /></label>
        <label>Mot de passe<input type="password" autoComplete="new-password" {...champ("mdp")} /></label>
        <label className="case"><input type="checkbox" checked={f.majeur} onChange={(e) => setF({ ...f, majeur: e.target.checked })} />J&apos;ai 18 ans ou plus.</label>
        <label className="case"><input type="checkbox" checked={f.cgu} onChange={(e) => setF({ ...f, cgu: e.target.checked })} />J&apos;accepte les conditions d&apos;utilisation et la politique de confidentialité.</label>
        {erreur && <p className="note" role="alert" style={{ color: "var(--danger)" }}>{erreur}</p>}
        <button type="submit" className="btn">Continuer</button>
        <p className="note">Mode démo : rien n&apos;est envoyé, le mot de passe n&apos;est pas enregistré.</p>
      </form>
    </Shell>
  );
}
