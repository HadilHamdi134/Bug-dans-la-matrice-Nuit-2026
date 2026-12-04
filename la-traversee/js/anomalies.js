/* La Traversée — réglages d'affichage complémentaires : avis supplémentaires, lecture des horloges et du
   compte à rebours, plan des sièges, météo, billet, tarif d'un voyage. Chaque réglage est une petite
   fonction appelée depuis la page concernée ; aucune d'elles ne touche au style des éléments.
   Ce module n'importe rien : il peut être chargé partout, y compris hors du navigateur. */

const CLE_REPARE = "traversee.repare";
const CLE_TROUVEES = "traversee.trouvees";
const CLE_ENQUETE = "traversee.enquete";

/* ---------- État conservé dans le navigateur (avec repli en mémoire) ---------- */
const memoire = new Map();
const lire = (cle, repli) => {
  try {
    const brut = globalThis.localStorage?.getItem(cle);
    if (brut !== null && brut !== undefined) return JSON.parse(brut);
  } catch { /* stockage indisponible : repli ci-dessous */ }
  return memoire.has(cle) ? memoire.get(cle) : repli;
};
const ecrire = (cle, valeur) => {
  memoire.set(cle, valeur);
  try { globalThis.localStorage?.setItem(cle, JSON.stringify(valeur)); } catch { /* repli en mémoire */ }
};

/** Accès au stockage pour les autres modules (même protection et même repli en mémoire). */
export const lireStockage = lire;
export const ecrireStockage = ecrire;

let repare = lire(CLE_REPARE, false) === true;

/** Vrai tant que les réglages complémentaires sont appliqués. */
export const actives = () => !repare;

export function reparer() {
  repare = true;
  ecrire(CLE_REPARE, true);
}

export function reinitialiser() {
  repare = false;
  for (const cle of [CLE_REPARE, CLE_TROUVEES, CLE_ENQUETE]) {
    memoire.delete(cle);
    try { globalThis.localStorage?.removeItem(cle); } catch { /* rien à effacer */ }
  }
}

/* ---------- Signalements ---------- */
export const trouvees = () => {
  const lues = lire(CLE_TROUVEES, []);
  return Array.isArray(lues) ? lues : [];
};

export function enregistrer(code) {
  const deja = trouvees();
  if (deja.includes(code)) return false;
  ecrire(CLE_TROUVEES, [...deja, code]);
  globalThis.document?.dispatchEvent(new CustomEvent("traversee:signalement", { detail: { code } }));
  return true;
}

/** Message affiché quand le visiteur désigne la fausse piste (le vol de 1 h 00 qui part et arrive à 10:00). */
export const fausseNote = {
  voyage: "TRV-130",
  message: "Bien observé… mais c'est le décalage horaire. Cherchez encore.",
};

/* ---------- Reconnaissance d'un élément désigné par le visiteur ---------- */
const aujourdhuiIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Que désigne ce clic ? { code, zone } pour un réglage actif, { piste: true, zone } pour la fausse piste, sinon null. */
export function reconnaitre(element) {
  const dans = (selecteur) => element.closest(selecteur);
  const id = new URLSearchParams(globalThis.location?.search ?? "").get("id");
  let zone;
  if ((zone = dans('.trip[data-id="TRV-130"] .trip__times') || (id === "TRV-130" && dans(".resume, .frise")))) return { piste: true, zone };
  if (!actives()) return null;
  if ((zone = dans("[data-slide]")) && [...zone.querySelectorAll("time[datetime]")].some((t) => t.getAttribute("datetime") > aujourdhuiIso())) return { code: "A1", zone };
  if ((zone = dans(".clock")) && zone.querySelector('[data-horloge="Europe/London"]')) return { code: "A2", zone };
  if ((zone = dans('[data-siege="13A"]'))) return { code: "A3", zone };
  if ((zone = dans("[data-prochain]"))) return { code: "A4", zone };
  if ((zone = dans(".meteo")) && zone.querySelector("h3")?.textContent === "Douvres") return { code: "A5", zone };
  if ((zone = dans(".billet__infos > div")) && zone.querySelector("dt")?.textContent === "Durée") return { code: "A6", zone };
  if ((zone = dans(".billet .barres, .billet .billet__code"))) return { code: "A6", zone };
  if (id === "TRV-913" && (zone = dans(".recap"))) return { code: "A8", zone };
  return null;
}

/* ---------- Avis supplémentaire (carrousel de l'accueil) ---------- */
const AVIS_SUPPLEMENTAIRE = {
  id: "A-6",
  auteur: "V. du 13",
  trajet: "Paris-Nord → Londres St Pancras, en train",
  note: 5,
  texte: "Voyage parfait, j'y suis encore.",
  joursAvant: -1,
};

/** Liste des avis à afficher : les avis de la base, plus un avis inséré en quatrième position. */
export function avisAffiches(avis) {
  if (!actives()) return avis;
  const liste = [...avis];
  liste.splice(Math.min(3, liste.length), 0, AVIS_SUPPLEMENTAIRE);
  return liste;
}

/* ---------- Horloges (accueil) ---------- */
/** Texte affiché par une horloge. `formater(date, fuseau)` donne l'heure d'un fuseau. */
export function heureAffichee(date, fuseau, formater) {
  if (actives() && fuseau === "Europe/London") {
    const s = date.getUTCSeconds();
    if (s >= 28 && s <= 31) return formater(date, "Europe/Paris");
    if (s === 32) return formater(new Date(date.getTime() - 1000), fuseau);
  }
  return formater(date, fuseau);
}

/* ---------- Compte à rebours « prochain départ » (accueil) ---------- */
const compteur = { precedent: null, boucle: false, valeur: 0 };

/** Valeur à afficher pour le compte à rebours. `fige` : on garde le voyage déjà affiché. */
export function lectureCompteur(secondesRestantes) {
  if (!actives()) return { secondes: secondesRestantes, fige: false };
  if (!compteur.boucle) {
    const franchi = compteur.precedent !== null && compteur.precedent > 13 && secondesRestantes <= 13;
    compteur.precedent = secondesRestantes;
    if (!franchi) return { secondes: secondesRestantes, fige: false };
    compteur.boucle = true;
    compteur.valeur = 13;
  } else {
    compteur.valeur = compteur.valeur <= 13 ? 26 : compteur.valeur - 1;
  }
  return { secondes: compteur.valeur, fige: true };
}

/* ---------- Plan des sièges (réservation) ---------- */
const SIEGE_BLOQUE = "13A";

/** Sièges toujours indisponibles sur le plan d'un voyage. */
export const siegesBloques = () => (actives() ? [SIEGE_BLOQUE] : []);

/** Infobulle d'un siège occupé. */
export function noteSiege(idSiege) {
  return actives() && idSiege === SIEGE_BLOQUE ? "Occupé depuis le 14/11/1994" : "Occupé";
}

/* ---------- Météo (accueil) ---------- */
/** Phrase décrivant le temps d'une ville ; `normale` est la phrase calculée par défaut. */
export function phraseMeteo(entree, normale) {
  if (actives() && entree.id === "douvres") return "Brouillard épais, visibilité 40 km, ensoleillé";
  return normale;
}

/* ---------- Billet ---------- */
/** Durée imprimée sur un billet : `normale` est la durée calculée, `formater(minutes)` l'écrit en texte. */
export const dureeImprimee = (normale, formater) => (actives() ? `−${formater(60)}` : normale);

/** Texte montré sous le code-barres quand on le survole (null : rien de particulier). */
export function legendeCode(voyage) {
  if (!actives()) return null;
  return `${voyage.destinationLieu.ville.toUpperCase()} → ${voyage.origineLieu.ville.toUpperCase()}, retour non daté`;
}

/* ---------- Tarif d'un voyage (réservation) ---------- */
const VOYAGE_TARIF = "TRV-913";

/** Transformations appliquées par data.js à chaque voyage, après les calculs. */
export const transformationsAnomalies = [
  (voyage, donnees) => {
    if (!actives() || voyage.id !== VOYAGE_TARIF) return;
    voyage.tauxApplique = 1 / donnees.meta.tauxEurGbp;
    voyage.ajustementTotalEur = 1;
  },
];

/* ---------- Console du navigateur ---------- */
function exposerConsole() {
  if (typeof window === "undefined") return;
  window.traversee = {
    signaler() {
      if (!actives()) return "Rien à signaler.";
      enregistrer("A7");
      return "Signalement enregistré.";
    },
  };
  if (actives()) {
    console.log(
      "%cSi vous lisez ceci, vous voyez les fissures. Siège 13. Ne réservez pas le retour.%c\nPour signaler une fissure : traversee.signaler()",
      "font: 600 14px Georgia, serif; color: #C9A227; background: #0E2A47; padding: 8px 12px; border-radius: 4px;",
      "font: italic 12px Georgia, serif; color: #8A97A6;"
    );
  }
}
exposerConsole();
