/* La Traversée — meilleurs scores des jeux, conservés dans ce navigateur (localStorage). */
import { storage } from "./main.js";

const CLE = "traversee.scores";
const MAX = 5;

export const lireScores = () => {
  const lu = storage.get(CLE, {});
  const brut = lu && typeof lu === "object" ? lu : {};          // valeur absente ou abîmée : on repart de zéro
  return { ferry: Array.isArray(brut.ferry) ? brut.ferry : [], quiz: Array.isArray(brut.quiz) ? brut.quiz : [] };
};

/** Enregistre un score ; renvoie { meilleur: boolean, rang } (rang 1 = meilleur score). */
export function enregistrerScore(jeu, score, details = {}) {
  const scores = lireScores();
  const avant = scores[jeu][0]?.score ?? -1;
  scores[jeu].push({ score, date: new Date().toISOString(), ...details });
  scores[jeu].sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
  scores[jeu] = scores[jeu].slice(0, MAX);
  storage.set(CLE, scores);
  return { meilleur: score > avant, rang: scores[jeu].findIndex((s) => s.score === score && s.date === scores[jeu].find((x) => x.score === score)?.date) + 1 };
}

export const effacerScores = () => storage.remove(CLE);
