"use client";

import { useState } from "react";
import Shell from "@/components/Shell";
import { CATS, especes, type Espece } from "@/data";
import { urlFiche } from "@/lib/seo";
import { AccesDemo, Paywall } from "@/components/Freemium";
import { delai, quota, useDemo, utiliser } from "@/lib/demo";

type Terme = { texte: string; score: number };
type Reponse = { devinette: string[]; entites: Terme[]; libelles: Terme[] };
type Piste = { e: Espece; score: number };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const genre = (e: Espece) => norm(e.la).split(" ")[0];
const contient = (texte: string, mot: string) => mot.length >= 4 && ` ${texte} `.includes(` ${mot} `);

// Réduit la photo à 1024 px de côté au plus, en JPEG : envoi plus rapide et moins cher
function reduire(fichier: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(fichier);
    img.onload = () => {
      const k = Math.min(1, 1024 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
    img.src = url;
  });
}

// Rapproche les mots-clés de Google des noms latins et français de nos fiches
function rapprocher(r: Reponse): { pistes: Piste[]; memeGenre: Espece[] } {
  const termes: Terme[] = [
    ...r.devinette.map((t) => ({ texte: t, score: 1 })),
    ...r.entites,
    ...r.libelles.map((l) => ({ texte: l.texte, score: l.score * 0.3 })),
  ].map((t) => ({ texte: norm(t.texte), score: t.score }));

  const scores = new Map<string, number>();
  const genres = new Set<string>();
  for (const e of especes) {
    const la = norm(e.la);
    const fr = norm(e.fr);
    for (const t of termes) {
      if (contient(t.texte, la) || t.texte === la) scores.set(e.id, (scores.get(e.id) ?? 0) + t.score);
      else if (contient(t.texte, fr) || t.texte === fr) scores.set(e.id, (scores.get(e.id) ?? 0) + t.score * 0.9);
      else if (t.texte === genre(e) || t.texte.startsWith(genre(e) + " ")) genres.add(genre(e));
    }
  }
  const pistes = especes
    .filter((e) => scores.has(e.id))
    .map((e) => ({ e, score: scores.get(e.id) ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  const dejaVues = new Set(pistes.map((p) => p.e.id));
  const memeGenre = especes.filter((e) => genres.has(genre(e)) && !dejaVues.has(e.id)).slice(0, 6);
  return { pistes, memeGenre };
}

const Coche = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ok)" strokeWidth="2.5" aria-hidden="true" style={{ flex: "none", marginTop: 1 }}><path d="M5 12l5 5L19 7" /></svg>
);

const IconCam = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);

function Ligne({ e }: { e: Espece }) {
  const cat = CATS.find((c) => c.key === e.cat);
  return (
    <a className="row" href={urlFiche(e.id)}>
      <div className="row-main">
        <span className="row-name">{e.fr}{e.mortel && <span className="pill pill-mortel">MORTEL</span>}</span>
        <span className="row-la">{e.la}</span>
      </div>
      <span className={`badge b-${e.cat}`}>{cat?.court}</span>
    </a>
  );
}

export default function Scanner() {
  const d = useDemo();
  const [paywall, setPaywall] = useState(false);
  const [apercu, setApercu] = useState<string | null>(null);
  const [etat, setEtat] = useState<"attente" | "analyse" | "fini" | "erreur">("attente");
  const [erreur, setErreur] = useState("");
  const [rep, setRep] = useState<Reponse | null>(null);

  const usage = d?.premium ? "scanPremium" : "scan";
  const q = d ? quota(usage) : null;

  async function envoyer(fichier: File | undefined) {
    if (!fichier) return;
    if (quota(usage).restant === 0) { if (!d?.premium) setPaywall(true); return; }
    utiliser(usage);
    setEtat("analyse");
    setRep(null);
    try {
      const image = await reduire(fichier);
      setApercu(image);
      const r = await fetch("/api/scanner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.erreur || "Analyse impossible");
      setRep(data);
      setEtat("fini");
    } catch (e) {
      setErreur(e instanceof Error && e.message !== "image" ? e.message : "Cette photo n'a pas pu être lue.");
      setEtat("erreur");
    }
  }

  const resultat = rep ? rapprocher(rep) : null;
  const vu = rep ? [...rep.devinette, ...rep.entites.slice(0, 6).map((e) => e.texte)] : [];

  if (!d?.demo) {
    return (
      <Shell tab="scanner">
        <div className="head"><h1 style={{ margin: 0, fontSize: 24 }}>Scanner</h1></div>
        {d && <AccesDemo texte="Le scanner est en test. Saisissez le code d'accès pour l'essayer." />}
      </Shell>
    );
  }

  // Scanner réservé aux inscrits (compte gratuit suffisant)
  if (!d.profil) {
    return (
      <Shell tab="scanner">
        <div className="head"><h1 style={{ margin: 0, fontSize: 24 }}>Scanner</h1></div>
        <div className="scan">
          <div className="encart">
            <span className="encart-icone" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </span>
            <h2>Crée ton compte gratuit pour scanner</h2>
            <p className="note">Le scanner est réservé aux inscrits. Le compte est gratuit et donne droit à 3 scans par semaine.</p>
            <ul className="pw-liste">
              <li><Coche />3 scans photo par semaine</li>
              <li><Coche />Fiches, quiz et carte autour de toi</li>
              <li><Coche />30 scans par semaine avec Premium</li>
            </ul>
            <a className="btn" href="/compte?retour=scanner">Créer mon compte gratuit</a>
            <p className="note">Mode démo : la connexion à un compte existant arrivera avec les vrais comptes.</p>
          </div>
        </div>
      </Shell>
    );
  }

  // Limite atteinte : écran d'attente avec la remise à zéro
  if (q && q.restant === 0 && etat !== "analyse" && etat !== "fini") {
    return (
      <Shell tab="scanner">
        <div className="head head-row">
          <h1 style={{ margin: 0, fontSize: 24 }}>Scanner</h1>
          <span className="quota quota-off">{`${q.max} scans sur ${q.max} · 7 jours`}</span>
        </div>
        <div className="limite">
          <div className="limite-rond"><span>{delai(q.prochain - Date.now())}</span><small>avant le prochain scan</small></div>
          <h2>{d.premium ? "Tes 30 scans de la semaine sont utilisés" : "Tes 3 scans gratuits sont utilisés"}</h2>
          <p className="note">Ils reviennent 7 jours après le premier scan. En attendant, les fiches restent ouvertes.</p>
          {!d.premium && <a className="btn" href="/premium">30 scans par semaine avec Premium</a>}
          <a className="btn btn-ghost" href="/">Chercher dans les fiches</a>
        </div>
      </Shell>
    );
  }

  return (
    <Shell tab="scanner">
      <div className="head">
        <div className="head-row">
          <h1 style={{ margin: 0, fontSize: 24 }}>Scanner</h1>
          {q && <span className="quota">{`${q.max - q.restant} scan${q.max - q.restant > 1 ? "s" : ""} sur ${q.max} · 7 jours`}</span>}
        </div>
        <div className="alert alert-danger" role="note">
          <div>
            <h2>Des pistes, pas une identification</h2>
            <p>Comparez chaque critère avec la fiche (dessous, pied, odeur) et faites vérifier par un pharmacien ou une association mycologique avant toute consommation.</p>
          </div>
        </div>
      </div>

      <div className="scan">
        {apercu && <img className="scan-apercu" src={apercu} alt="Photo envoyée" />}
        <label className="btn">
          <IconCam />{apercu ? "Scanner une autre photo" : "Prendre ou choisir une photo"}
          <input type="file" accept="image/*" className="sr-only" disabled={etat === "analyse"} onChange={(ev) => { envoyer(ev.target.files?.[0]); ev.target.value = ""; }} />
        </label>
        <p className="note">Photographiez le champignon entier, de côté, avec le dessous du chapeau visible si possible.</p>
      </div>

      {etat === "analyse" && <p className="empty" role="status">Analyse en cours…</p>}
      {etat === "erreur" && <p className="empty" role="alert">{erreur}</p>}

      {etat === "fini" && resultat && (
        <section aria-label="Résultats">
          <h2 className="mono scan-titre">Pistes dans nos fiches</h2>
          {resultat.pistes.length > 0 ? (
            <div className="list">{resultat.pistes.map((p) => <Ligne key={p.e.id} e={p.e} />)}</div>
          ) : (
            <p className="empty">Aucune espèce de nos fiches ne correspond clairement à cette photo.</p>
          )}
          {resultat.memeGenre.length > 0 && (
            <>
              <h2 className="mono scan-titre">Du même genre</h2>
              <div className="list">{resultat.memeGenre.map((e) => <Ligne key={e.id} e={e} />)}</div>
            </>
          )}
          {vu.length > 0 && (
            <p className="note scan-vu">Mots-clés trouvés par l'analyse : {vu.join(", ")}</p>
          )}
        </section>
      )}
      {paywall && <Paywall raison="scan" prochain={quota(usage).prochain} onClose={() => setPaywall(false)} />}
    </Shell>
  );
}
