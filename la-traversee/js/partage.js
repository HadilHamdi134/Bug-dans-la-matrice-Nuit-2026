/* La Traversée — aides d'affichage partagées par l'accueil, le détail, la réservation et le billet. */
import { icone } from "./icones.js";

/* ---------- Dates ---------- */
export const dateIso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Une date AAAA-MM-JJ réellement existante (refuse 2026-02-31). */
export function dateValide(texte) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte ?? "")) return false;
  const d = new Date(`${texte}T12:00:00`);
  return !Number.isNaN(d.getTime()) && dateIso(d) === texte;
}

export const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const dateLongue = (iso) =>
  majuscule(new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${iso}T12:00:00`)));

export const dateLongueAvecAnnee = (iso) =>
  majuscule(new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${iso}T12:00:00`)));

/** Lendemain d'une date AAAA-MM-JJ. */
export function jourSuivant(iso, n = 1) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dateIso(d);
}

/* ---------- Libellés d'un voyage ---------- */
export const nomMode = (meta, id) => meta.modes.find((m) => m.id === id).nom;

export const libelleMode = (v, meta) =>
  v.mode === "combine" ? v.modes.map((m) => nomMode(meta, m)).join(" + ") : nomMode(meta, v.mode);

export const numerosTrajets = (v) => v.etapes.filter((e) => e.type === "trajet").map((e) => e.numero).join(" · ");

const OPTIONS = { pmr: "Accessible PMR", wifi: "Wi-Fi", animaux: "Animaux acceptés" };
const SEUIL_DERNIERES_PLACES = 15;

export function badgesVoyage(v) {
  const html = [v.direct ? "Direct" : `${v.nbCorrespondances} correspondance${v.nbCorrespondances > 1 ? "s" : ""}`].map(
    (texte) => `<span class="badge">${texte}</span>`
  );
  v.badges.forEach((b) => html.push(`<span class="badge">${icone(b)}${OPTIONS[b]}</span>`));
  if (v.nouveau) html.push('<span class="badge badge--gold">Nouveau départ</span>');
  if (v.placesRestantes <= SEUIL_DERNIERES_PLACES) html.push('<span class="badge badge--accent">Dernières places</span>');
  return html.join("");
}

/** Paramètres d'URL « id » et « date » : la date est celle du voyage (aujourd'hui si absente ou invalide). */
export function lireParametres(recherche = location.search) {
  const p = new URLSearchParams(recherche);
  const date = p.get("date");
  return { id: p.get("id") ?? "", date: dateValide(date) ? date : dateIso(new Date()) };
}

export const requeteVoyage = (id, date) => `id=${encodeURIComponent(id)}&date=${encodeURIComponent(date)}`;
