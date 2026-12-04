/* La Traversée — plan des sièges et calcul du prix d'une réservation (fonctions pures).

   Cohérence avec la liste des voyages :
   - si le plan représente tout le véhicule (sièges = capacité), le nombre de sièges libres est
     EXACTEMENT « places restantes » ;
   - sinon (voiture 7 d'un train, cabine d'un avion…), le plan est une partie du véhicule et les
     places libres y sont proportionnelles, avec au moins une place libre tant qu'il en reste ailleurs.
   Les sièges occupés sont tirés de façon déterministe (identifiant + date) : le même voyage le même
   jour montre toujours le même plan. */
import { prixPourClasse, convertirEurEnGbp } from "./data.js";
import { siegesBloques } from "./anomalies.js";

const LETTRES = "ABCDEFGH";

/** Empreinte 32 bits d'un texte (FNV-1a). */
export function empreinte(texte) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function aleatoire(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nombre de sièges libres sur le plan (voir l'en-tête du fichier). */
export function siegesLibres(voyage) {
  const { sieges } = voyage.plan;
  if (sieges >= voyage.capacite) return Math.min(sieges, voyage.placesRestantes);
  if (voyage.placesRestantes === 0) return 0;
  const libres = Math.round((voyage.placesRestantes / voyage.capacite) * sieges);
  return Math.min(sieges, Math.max(1, libres));
}

/** Plan complet : sièges numérotés par rang (« 12A »), avec leur état.
 *  `dejaPris` : identifiants de sièges à considérer comme occupés en plus (réservations de l'utilisateur). */
export function planSieges(voyage, date, dejaPris = []) {
  const { sieges: total, colonnes, libelle } = voyage.plan;
  const lettres = LETTRES.slice(0, colonnes).split("");
  const rangs = Math.ceil(total / colonnes);
  const tous = [];
  for (let r = 1; r <= rangs; r++) {
    lettres.forEach((lettre, c) => {
      if (tous.length < total) tous.push({ id: `${r}${lettre}`, rang: r, lettre, colonne: c, fenetre: c === 0 || c === colonnes - 1, libre: true });
    });
  }
  const libres = siegesLibres(voyage);
  const alea = aleatoire(empreinte(`${voyage.id}|${date}`));
  const ordre = tous.map((s, i) => [alea(), i]).sort((a, b) => a[0] - b[0]);
  // Sièges bloqués : comptés parmi les sièges occupés (le nombre de libres reste « places restantes »).
  const bloques = new Set(siegesBloques(voyage));
  tous.forEach((s) => { if (bloques.has(s.id)) s.libre = false; });
  const aOccuper = Math.max(0, total - libres - tous.filter((s) => !s.libre).length);
  ordre.filter(([, i]) => tous[i].libre).slice(0, aOccuper).forEach(([, i]) => { tous[i].libre = false; });
  const pris = new Set(dejaPris);
  tous.forEach((s) => { if (pris.has(s.id)) s.libre = false; });
  return {
    libelle, colonnes, lettres, rangs, sieges: tous, total,
    libres: tous.filter((s) => s.libre).length,
    partiel: total < voyage.capacite,
    // un couloir au milieu : après la moitié des colonnes
    couloirApres: Math.ceil(colonnes / 2) - 1,
  };
}

/** Prix d'une réservation : prix unitaire de la classe × nombre de voyageurs.
 *  Les montants en € sont entiers ; 0,85 × un entier a au plus 2 décimales, donc le total en £
 *  est toujours exactement la somme des prix unitaires en £. */
export function prixReservation(voyage, classeId, nombre, meta) {
  const unitaireEur = prixPourClasse(voyage, classeId, meta);
  const totalEur = unitaireEur * nombre;
  const taux = voyage.tauxApplique ?? meta.tauxEurGbp;
  return {
    unitaireEur,
    unitaireGbp: convertirEurEnGbp(unitaireEur, meta.tauxEurGbp),
    totalEur,
    totalGbp: convertirEurEnGbp(totalEur, meta.tauxEurGbp),
    // Montants du récapitulatif (taux et supplément propres au voyage ; identiques aux précédents pour la plupart)
    tauxAffiche: taux,
    totalAfficheEur: totalEur + (voyage.ajustementTotalEur ?? 0),
  };
}
