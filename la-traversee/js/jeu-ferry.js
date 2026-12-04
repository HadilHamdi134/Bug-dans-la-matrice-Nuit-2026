/* La Traversée — « Traversée du détroit » : moteur du jeu (fonctions pures, sans DOM ni canvas).
   Un ferry glisse de gauche à droite et évite les bouées et les cargos qui descendent ; les billets ramassés donnent des points.
   Tout dépend d'un générateur pseudo-aléatoire à graine : une partie est reproductible, donc testable. */
import { aleatoire } from "./sieges.js";

export const LARGEUR = 360;
export const HAUTEUR = 540;
export const FERRY = { largeur: 58, hauteur: 32, y: 470, vitesse: 250 };
const VIES = 3;
const INVINCIBILITE = 1.4;                      // secondes d'immunité après un choc

export function creerPartie(graine = 1, { calme = false } = {}) {
  return {
    alea: aleatoire(graine),
    calme,
    temps: 0,
    score: 0,
    billets: 0,
    vies: VIES,
    fini: false,
    ferry: { x: LARGEUR / 2 },
    objets: [],
    prochain: 0.8,
    immunite: 0,
    evenements: [],                              // « choc », « billet », « fin » : lus puis vidés par l'affichage
  };
}

/** Vitesse de chute (px/s) : monte doucement avec le temps, plafonnée. */
export const vitesseChute = (p) => (110 + Math.min(210, 14 * Math.sqrt(p.temps) * 3)) * (p.calme ? 0.65 : 1);
/** Délai entre deux apparitions : de 0,95 s à 0,38 s. */
export const delaiApparition = (p) => Math.max(0.38, 0.95 - p.temps * 0.012) * (p.calme ? 1.3 : 1);

/** Un objet qui descend : billet à ramasser (28 %), bouée (34 %, petit danger) ou cargo (38 %, gros danger). */
function apparition(p) {
  const tirage = p.alea();
  const type = tirage < 0.28 ? "billet" : tirage < 0.62 ? "bouee" : "cargo";
  const rayon = type === "billet" ? 13 : type === "bouee" ? 11 + Math.floor(p.alea() * 4) : 19 + Math.floor(p.alea() * 8);
  p.objets.push({
    type,
    x: rayon + p.alea() * (LARGEUR - 2 * rayon),
    y: -rayon,
    rayon,
    derive: (p.alea() - 0.5) * 30,
  });
}

/** Collision cercle / rectangle du ferry. */
export function touche(objet, ferry) {
  const gauche = ferry.x - FERRY.largeur / 2, droite = ferry.x + FERRY.largeur / 2;
  const haut = FERRY.y - FERRY.hauteur / 2, bas = FERRY.y + FERRY.hauteur / 2;
  const px = Math.max(gauche, Math.min(objet.x, droite));
  const py = Math.max(haut, Math.min(objet.y, bas));
  return (objet.x - px) ** 2 + (objet.y - py) ** 2 < (objet.rayon * 0.85) ** 2;
}

/** Fait avancer la partie de `dt` secondes. entree = { dir: -1 | 0 | 1, cible: x | null }. */
export function avancer(p, dt, entree = { dir: 0, cible: null }) {
  if (p.fini) return p;
  p.temps += dt;
  p.immunite = Math.max(0, p.immunite - dt);

  const vitesse = FERRY.vitesse * (p.calme ? 0.8 : 1);
  if (entree.dir) p.ferry.x += entree.dir * vitesse * dt;
  else if (entree.cible !== null && entree.cible !== undefined) {
    const ecart = entree.cible - p.ferry.x;
    p.ferry.x += Math.sign(ecart) * Math.min(Math.abs(ecart), vitesse * 1.4 * dt);
  }
  p.ferry.x = Math.max(FERRY.largeur / 2, Math.min(LARGEUR - FERRY.largeur / 2, p.ferry.x));

  p.prochain -= dt;
  while (p.prochain <= 0) { apparition(p); p.prochain += delaiApparition(p); }

  const chute = vitesseChute(p);
  p.objets.forEach((o) => { o.y += chute * dt; o.x += o.derive * dt; });

  p.objets = p.objets.filter((o) => {
    if (o.y - o.rayon > HAUTEUR) return false;
    if (!touche(o, p.ferry)) return true;
    if (o.type === "billet") { p.billets += 1; p.score += 10; p.evenements.push("billet"); return false; }
    if (p.immunite > 0) return true;              // pendant l'immunité, l'obstacle traverse sans dégât
    p.vies -= 1;
    p.immunite = INVINCIBILITE;
    p.evenements.push("choc");
    return false;
  });

  p.score += dt * 5;                              // la distance parcourue rapporte aussi des points
  if (p.vies <= 0) { p.fini = true; p.evenements.push("fin"); }
  return p;
}

export const scoreEntier = (p) => Math.floor(p.score);
