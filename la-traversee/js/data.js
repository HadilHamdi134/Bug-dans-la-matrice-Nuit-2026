/* La Traversée — chargement des voyages, calcul des heures locales, formatage (€, £, durées).

   Principe de cohérence : le JSON ne contient que l'heure de DÉPART (heure de Paris) et les durées.
   Toutes les heures d'arrivée sont calculées ici, étape par étape, avec le fuseau de chaque lieu.
   Londres a toujours 1 h de moins que Paris (les deux changent d'heure le même jour). */

import { transformationsAnomalies } from "./anomalies.js";

const DONNEES_URL = new URL("../data/voyages.json", import.meta.url);
const NBSP = " ";

/* ---------- Heures et fuseaux ---------- */
export const heureEnMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const deuxChiffres = (n) => String(n).padStart(2, "0");

export const minutesEnHeure = (minutes) => {
  const dansLaJournee = ((minutes % 1440) + 1440) % 1440;
  return `${deuxChiffres(Math.floor(dansLaJournee / 60))}:${deuxChiffres(dansLaJournee % 60)}`;
};

/** Convertit un instant (minutes depuis minuit, heure de Paris) en heure locale d'un fuseau.
 *  `jourPlus` vaut 1 si l'heure locale tombe le lendemain, -1 la veille. */
export function heureLocale(minutesParis, fuseau, meta) {
  const local = minutesParis + meta.fuseaux[fuseau].decalageMin;
  return { heure: minutesEnHeure(local), jourPlus: Math.floor(local / 1440), fuseau };
}

export const libelleFuseau = (fuseau, meta) => meta.fuseaux[fuseau].libelle;

/* ---------- Formatage ---------- */
export function formatDuree(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}${NBSP}min`;
  return `${h}${NBSP}h${NBSP}${deuxChiffres(m)}`;
}

/* Un seul format par devise, partout sur le site (cartes, détail, récapitulatif, billet) :
   - les € sont toujours des euros entiers (contrat des données : prix et totaux entiers) ;
   - les £ ont toujours deux décimales (67,15 £). Aucun paramètre ne permet de changer cela,
     pour qu'un arrondi différent d'une page à l'autre ne puisse jamais apparaître. */
const formatNombre = (n, decimales) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(n);

export const formatEur = (eur) => `${formatNombre(eur, 0)}${NBSP}€`;
export const formatGbp = (gbp) => `${formatNombre(gbp, 2)}${NBSP}£`;

/** Conversion € → £ avec le taux unique de l'agence (meta.tauxEurGbp), arrondie au penny. */
export const convertirEurEnGbp = (eur, taux) => Math.round(eur * taux * 100) / 100;

/** Prix prêt à afficher dans les deux devises : { eur: "89 €", gbp: "75,65 £" }. */
export const formatPrixDouble = (eur, taux) => ({ eur: formatEur(eur), gbp: formatGbp(convertirEurEnGbp(eur, taux)) });

/** Prix d'un voyage en classe donnée, arrondi à l'euro. */
export function prixPourClasse(voyage, classeId, meta) {
  const classe = meta.classes.find((c) => c.id === classeId) ?? meta.classes[0];
  return Math.round(voyage.prixEur * classe.coef);
}

/* ---------- Point d'extension : transformations d'affichage ----------
   Fonctions `(voyage, donnees) => voyage | undefined` appliquées à chaque voyage APRÈS tous les
   calculs ci-dessous. Elles reçoivent une copie superficielle du voyage : elles peuvent modifier
   ses champs (prixGbp, dureeMin, arrivee…) mais ne doivent pas modifier les objets imbriqués.
   Si elles ne renvoient rien, la copie (éventuellement modifiée) est conservée.
   Les fonctions sont déclarées dans anomalies.js ; la logique de calcul n'a besoin d'aucune modification. */
export const transformationsAffichage = [...transformationsAnomalies];

function appliquerTransformations(voyage, donnees) {
  return transformationsAffichage.reduce((courant, transformation) => {
    const copie = { ...courant };
    return transformation(copie, donnees) ?? copie;
  }, voyage);
}

/* ---------- Normalisation d'un voyage ---------- */
function normaliserVoyage(brut, donnees) {
  const { meta, lieux, compagnies } = donnees;
  let instant = heureEnMinutes(brut.depart);                      // heure de Paris, en minutes
  const origine = lieux[brut.origine];
  const depart = heureLocale(instant, origine.fuseau, meta);

  const etapes = brut.segments.map((segment) => {
    const de = lieux[segment.de];
    const vers = lieux[segment.vers];
    const etape = {
      ...segment,
      deLieu: de,
      versLieu: vers,
      compagnieNom: segment.compagnie ? compagnies[segment.compagnie].nom : null,
      debut: heureLocale(instant, de.fuseau, meta),
      fin: heureLocale(instant + segment.dureeMin, vers.fuseau, meta),
    };
    instant += segment.dureeMin;
    return etape;
  });

  const dureeMin = etapes.reduce((total, e) => total + e.dureeMin, 0);
  const trajets = etapes.filter((e) => e.type === "trajet");
  const modes = [...new Set(trajets.map((e) => e.mode))];
  const destination = lieux[brut.destination];

  return {
    ...brut,
    origineLieu: origine,
    destinationLieu: destination,
    etapes,
    dureeMin,
    depart,
    arrivee: heureLocale(heureEnMinutes(brut.depart) + dureeMin, destination.fuseau, meta),
    modes,
    mode: modes.length === 1 ? modes[0] : "combine",
    compagnieNoms: [...new Set(trajets.map((e) => e.compagnieNom))],
    direct: trajets.length === 1,
    nbCorrespondances: trajets.length - 1,
    prixGbp: convertirEurEnGbp(brut.prixEur, meta.tauxEurGbp),
    tauxApplique: meta.tauxEurGbp,                                // taux utilisé par le récapitulatif de réservation
    ajustementTotalEur: 0,                                        // supplément éventuel ajouté au total du récapitulatif
  };
}

export function normaliserDonnees(brut) {
  const donnees = { meta: brut.meta, lieux: brut.lieux, compagnies: brut.compagnies };
  donnees.voyages = brut.voyages.map((voyage) =>
    appliquerTransformations(normaliserVoyage(voyage, donnees), donnees)
  );
  return donnees;
}

/* ---------- Chargement (une seule requête, mise en cache) ---------- */
let enCache = null;

export function chargerDonnees() {
  if (!enCache) {
    enCache = fetch(DONNEES_URL)
      .then((reponse) => {
        if (!reponse.ok) throw new Error(`Réponse ${reponse.status}`);
        return reponse.json();
      })
      .then(normaliserDonnees)
      .catch((erreur) => {
        enCache = null;                                           // permet de réessayer
        throw new Error(`Impossible de charger les voyages (${erreur.message}).`);
      });
  }
  return enCache;
}

/** Oublie les données en cache : le prochain chargerDonnees() recalcule tout
 *  (utile après avoir modifié `transformationsAffichage`). */
export const viderCache = () => { enCache = null; };

export const trouverVoyage = (donnees, id) => donnees.voyages.find((v) => v.id === id) ?? null;

/* ---------- Filtres et tri de la liste des voyages ---------- */
/** criteres : { origine, destination, mode, budgetMax } : une valeur vide ou absente = pas de filtre.
 *  Le mode « train » (ou « ferry »…) inclut les voyages combinés qui utilisent ce mode. */
export function filtrerVoyages(voyages, { origine = "", destination = "", mode = "", budgetMax = Infinity } = {}) {
  return voyages.filter(
    (v) =>
      (!origine || v.origine === origine) &&
      (!destination || v.villeDestination === destination) &&
      (!mode || (mode === "combine" ? v.mode === "combine" : v.modes.includes(mode))) &&
      v.prixEur <= budgetMax
  );
}

const CLES_TRI = {
  depart: (v) => heureEnMinutes(v.depart.heure),
  prix: (v) => v.prixEur,
  duree: (v) => v.dureeMin,
};

/** Tri stable (à valeur égale : heure de départ puis identifiant). Ne modifie pas le tableau reçu. */
export function trierVoyages(voyages, cle = "depart") {
  const valeur = CLES_TRI[cle] ?? CLES_TRI.depart;
  return [...voyages].sort(
    (a, b) => valeur(a) - valeur(b) || CLES_TRI.depart(a) - CLES_TRI.depart(b) || a.id.localeCompare(b.id)
  );
}
