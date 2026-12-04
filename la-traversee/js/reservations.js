/* La Traversée — réservations enregistrées dans le navigateur (localStorage, jamais envoyées). */
import { storage } from "./main.js";

const CLE = "traversee.reservations";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";     // sans 0/O/1/I : lisible sur un billet

export const listerReservations = () => {
  const lues = storage.get(CLE, []);
  return Array.isArray(lues) ? lues : [];                          // valeur absente ou abîmée : liste vide
};

export function genererReference(existantes = listerReservations().map((r) => r.reference)) {
  let reference;
  do {
    reference = "LT-" + Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");
  } while (existantes.includes(reference));
  return reference;
}

export function enregistrerReservation(reservation) {
  const toutes = listerReservations();
  toutes.push(reservation);
  storage.set(CLE, toutes);
  return reservation;
}

export const lireReservation = (reference) => listerReservations().find((r) => r.reference === reference) ?? null;

/** Sièges déjà pris par l'utilisateur pour ce voyage et cette date. */
export const siegesReserves = (voyageId, date) =>
  listerReservations()
    .filter((r) => r.voyageId === voyageId && r.date === date)
    .flatMap((r) => r.voyageurs.map((v) => v.siege));

export function supprimerReservation(reference) {
  storage.set(CLE, listerReservations().filter((r) => r.reference !== reference));
}
