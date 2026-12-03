// Fonction Vercel séparée (le site reste un export statique).
// Reçoit une photo en base64, interroge Google Cloud Vision (détection web + libellés)
// et renvoie uniquement les mots-clés trouvés. La clé reste côté serveur : GOOGLE_VISION_KEY.

const ORIGINES = [/^https:\/\/(www\.)?lamelle\.fr$/, /^https:\/\/[a-z0-9-]+\.vercel\.app$/, /^http:\/\/localhost(:\d+)?$/];
const MAX_OCTETS = 3_000_000; // base64, environ 2,2 Mo d'image
const LIMITE_PAR_HEURE = 10; // par adresse IP et par instance : simple garde-fou, pas un vrai quota

const vus = new Map();

function tropDeRequetes(ip) {
  const maintenant = Date.now();
  const liste = (vus.get(ip) || []).filter((t) => maintenant - t < 3_600_000);
  liste.push(maintenant);
  vus.set(ip, liste);
  return liste.length > LIMITE_PAR_HEURE;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ erreur: "Méthode non autorisée" });
  }

  const origine = req.headers.origin || "";
  if (origine && !ORIGINES.some((r) => r.test(origine))) {
    return res.status(403).json({ erreur: "Origine non autorisée" });
  }

  const cle = process.env.GOOGLE_VISION_KEY;
  if (!cle) return res.status(503).json({ erreur: "Scanner pas encore configuré" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "inconnue";
  if (tropDeRequetes(ip)) return res.status(429).json({ erreur: "Trop de scans, réessaie dans une heure" });

  const image = req.body && typeof req.body.image === "string" ? req.body.image : "";
  const contenu = image.replace(/^data:image\/[a-z]+;base64,/, "");
  if (!contenu || contenu.length > MAX_OCTETS || !/^[A-Za-z0-9+/=]+$/.test(contenu)) {
    return res.status(400).json({ erreur: "Photo manquante ou trop lourde" });
  }

  try {
    const r = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(cle)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [{
          image: { content: contenu },
          features: [{ type: "WEB_DETECTION", maxResults: 15 }, { type: "LABEL_DETECTION", maxResults: 10 }],
          imageContext: { webDetectionParams: { includeGeoResults: false } },
        }],
      }),
    });
    const data = await r.json();
    const rep = data.responses && data.responses[0];
    if (!r.ok || !rep || rep.error) {
      return res.status(502).json({ erreur: "Le service d'analyse n'a pas répondu" });
    }
    const web = rep.webDetection || {};
    return res.status(200).json({
      devinette: (web.bestGuessLabels || []).map((b) => b.label).filter(Boolean),
      entites: (web.webEntities || [])
        .filter((e) => e.description)
        .map((e) => ({ texte: e.description, score: Math.round((e.score || 0) * 100) / 100 })),
      libelles: (rep.labelAnnotations || []).map((l) => ({ texte: l.description, score: Math.round((l.score || 0) * 100) / 100 })),
    });
  } catch (e) {
    return res.status(502).json({ erreur: "Le service d'analyse n'a pas répondu" });
  }
};
