/* La Traversée — mode inspecteur : la loupe de l'en-tête, la validation d'un clic, le compteur, le son,
   et l'état de l'enquête (partagé avec le carnet). Chargé à la demande par main.js. */
import { qs } from "./main.js";
import { actives, enregistrer, trouvees, reconnaitre, fausseNote, lireStockage, ecrireStockage } from "./anomalies.js";

const CLE = "traversee.enquete";
const TOTAL = 8;
const DUREE_GLITCH_MS = 900;
const DELAI_REVELATION_MS = 3600;
const INTERACTIF = "a[href], button, input, select, textarea, summary, label, [role=button], [role=checkbox]";

/* ---------- État conservé (clé traversee.enquete) ---------- */
const ETAT_VIDE = { loupe: false, son: true, indices: {}, trouveLe: {}, revele: false };

export function lireEtat() {
  const lu = lireStockage(CLE, null);
  return lu && typeof lu === "object" ? { ...ETAT_VIDE, ...lu, indices: { ...(lu.indices ?? {}) }, trouveLe: { ...(lu.trouveLe ?? {}) } } : { ...ETAT_VIDE, indices: {}, trouveLe: {} };
}
export const ecrireEtat = (etat) => ecrireStockage(CLE, etat);
export const modifierEtat = (fn) => { const etat = lireEtat(); fn(etat); ecrireEtat(etat); return etat; };

/* ---------- Textes du carnet ---------- */
let fiches = null;
export async function chargerFiches() {
  if (!fiches) {
    fiches = fetch(new URL("../data/enquete.json", import.meta.url))
      .then((r) => { if (!r.ok) throw new Error(`Réponse ${r.status}`); return r.json(); })
      .then((j) => j.fissures)
      .catch((e) => { fiches = null; throw e; });
  }
  return fiches;
}

/* ---------- Son (désactivable) ---------- */
let contexteAudio = null;
function jouerSon() {
  if (!lireEtat().son || !navigator.userActivation?.hasBeenActive) return;   // pas de son avant le premier geste du visiteur
  try {
    contexteAudio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (contexteAudio.state === "suspended") contexteAudio.resume();
    const t0 = contexteAudio.currentTime;
    [[880, 0], [660, 0.07], [990, 0.14], [440, 0.2]].forEach(([frequence, decalage]) => {
      const osc = contexteAudio.createOscillator();
      const gain = contexteAudio.createGain();
      osc.type = "square";
      osc.frequency.value = frequence;
      gain.gain.setValueAtTime(0.035, t0 + decalage);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + decalage + 0.06);
      osc.connect(gain).connect(contexteAudio.destination);
      osc.start(t0 + decalage);
      osc.stop(t0 + decalage + 0.07);
    });
  } catch { /* pas d'audio disponible : l'effet visuel suffit */ }
}

/* ---------- Interface : panneau, loupe ---------- */
let panneau = null, bouton = null;

function injecterStyle() {
  if (qs('link[href$="css/enquete.css"]')) return;
  const lien = document.createElement("link");
  lien.rel = "stylesheet";
  lien.href = new URL("../css/enquete.css", import.meta.url).href;
  document.head.append(lien);
}

function creerPanneau() {
  panneau = document.createElement("section");
  panneau.className = "enquete";
  panneau.dataset.enqueteUi = "";
  panneau.setAttribute("aria-label", "Mode inspecteur");
  panneau.hidden = true;
  panneau.innerHTML = `
    <p class="enquete__consigne">Mode inspecteur : cliquez sur ce qui vous semble anormal.</p>
    <p class="enquete__compteur">Fissures détectées : <strong data-enquete-compte>0 / ${TOTAL}</strong></p>
    <p class="enquete__message" role="status" aria-live="polite" data-enquete-message></p>
    <div class="enquete__actions">
      <a class="btn btn--secondary btn--sm" href="carnet.html">Carnet</a>
      <button class="btn btn--ghost btn--sm" type="button" data-enquete-son aria-pressed="true">Son</button>
      <button class="btn btn--ghost btn--sm" type="button" data-enquete-quitter>Quitter</button>
    </div>`;
  document.body.append(panneau);
  qs("[data-enquete-quitter]", panneau).addEventListener("click", () => basculer(false));
  qs("[data-enquete-son]", panneau).addEventListener("click", () => {
    const etat = modifierEtat((e) => { e.son = !e.son; });
    majSon(etat.son);
  });
}

const majSon = (actif) => {
  const b = qs("[data-enquete-son]", panneau);
  b.setAttribute("aria-pressed", String(actif));
  b.textContent = actif ? "Son" : "Son coupé";
};

export const compteur = () => `${trouvees().length} / ${TOTAL}`;
const majCompteur = () => { if (panneau) qs("[data-enquete-compte]", panneau).textContent = compteur(); };

function dire(texte, ton = "neutre") {
  if (!panneau) return;
  const m = qs("[data-enquete-message]", panneau);
  m.dataset.ton = ton;
  m.textContent = "";
  setTimeout(() => { m.textContent = texte; }, 40);   // vide puis remplit : le lecteur d'écran relit même un texte identique
}

function basculer(actif) {
  document.body.classList.toggle("mode-loupe", actif);
  bouton?.setAttribute("aria-pressed", String(actif));
  if (panneau) panneau.hidden = !actif;
  modifierEtat((e) => { e.loupe = actif; });
  if (actif) { majCompteur(); majSon(lireEtat().son); dire(""); }
}

/* ---------- Validation ---------- */
function glitch(zone) {
  const cible = zone ?? document.body;
  cible.classList.add("fissure-glitch");
  setTimeout(() => cible.classList.remove("fissure-glitch"), DUREE_GLITCH_MS);
}

let zonePendante = null;

/** Effets d'une nouvelle fissure (visibles aussi quand elle vient de la console). */
async function surSignalement(code, zone) {
  const fiche = (await chargerFiches().catch(() => []))?.find((f) => f.code === code);
  modifierEtat((e) => { e.trouveLe[code] = Date.now(); });
  glitch(zone);
  jouerSon();
  majCompteur();
  const ouvert = !panneau.hidden;
  panneau.hidden = false;
  if (!ouvert) setTimeout(() => { if (!document.body.classList.contains("mode-loupe")) panneau.hidden = true; }, 7000);
  dire(`Fissure détectée : « ${fiche?.titre ?? "une fissure"} ». ${fiche?.description ?? ""} Ajoutée au carnet.`, "trouve");
  if (trouvees().length >= TOTAL) annoncerRevelation();
}

async function validerFissure(code, zone) {
  zonePendante = zone;
  const nouvelle = enregistrer(code);                              // déclenche « traversee:signalement »
  zonePendante = null;
  if (nouvelle) return;
  const fiche = (await chargerFiches().catch(() => []))?.find((f) => f.code === code);
  dire(`Déjà dans votre carnet : « ${fiche?.titre ?? "cette fissure"} ».`, "deja");
}

function annoncerRevelation() {
  dire("Les huit fissures sont réunies. Quelqu'un vous attend dans le carnet…", "trouve");
  if (qs("#carnet")) { window.dispatchEvent(new CustomEvent("traversee:revelation")); return; }
  setTimeout(() => { location.href = "carnet.html#revelation"; }, DELAI_REVELATION_MS);
}

function surClic(evenement) {
  if (!document.body.classList.contains("mode-loupe")) return;
  const cible = evenement.target instanceof Element ? evenement.target : null;
  if (!cible || cible.closest("[data-enquete-ui], [data-loupe]")) return;
  const trouve = reconnaitre(cible);
  if (trouve) {
    evenement.preventDefault();
    evenement.stopPropagation();
    if (trouve.piste) dire(fausseNote.message, "piste");
    else validerFissure(trouve.code, trouve.zone);
    return;
  }
  if (cible.closest(INTERACTIF)) return;                         // les commandes du site restent utilisables
  dire(actives() ? "Rien d'anormal… en apparence." : "Le site est réparé : rien d'anormal.", "neutre");
}

/** Prépare la loupe sur la page courante (appelé par main.js). */
export function initEnquete() {
  bouton = qs("[data-loupe]");
  if (!bouton || panneau) return;
  injecterStyle();
  creerPanneau();
  bouton.addEventListener("click", () => basculer(!document.body.classList.contains("mode-loupe")));
  document.addEventListener("click", surClic, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("mode-loupe")) { basculer(false); bouton.focus(); } });
  document.addEventListener("traversee:signalement", (e) => surSignalement(e.detail.code, zonePendante));
  majCompteur();
  if (lireEtat().loupe) basculer(true);
}
