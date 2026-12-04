/* La Traversée — quiz : construction des questions (fonctions pures).
   Une partie mêle des questions de culture (data/quiz.json) et des questions CALCULÉES à partir des
   voyages du site : leurs bonnes réponses ne peuvent donc jamais contredire les pages de l'agence. */
import { heureEnMinutes, minutesEnHeure, formatDuree, formatGbp, convertirEurEnGbp } from "./data.js";
import { aleatoire } from "./sieges.js";

export const NOMBRE_DE_QUESTIONS = 10;
export const SECONDES_PAR_QUESTION = 20;

const melanger = (tableau, alea) => {
  const copie = [...tableau];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
};

/** Place la bonne réponse parmi les mauvaises (uniques, différentes de la bonne), dans un ordre aléatoire. */
function question(id, texte, bonne, mauvaises, explication, alea) {
  const uniques = [...new Set(mauvaises)].filter((m) => m !== bonne).slice(0, 3);
  const choix = melanger([bonne, ...uniques], alea);
  return { id, texte, choix, bonne: choix.indexOf(bonne), explication };
}

const libelle = (v) => `${v.origineLieu.nom} → ${v.destinationLieu.nom}`;

const generateurs = {
  duree(donnees, alea) {
    const trains = donnees.voyages.filter((v) => v.mode === "train" && v.direct);
    const v = trains[Math.floor(alea() * trains.length)];
    const faux = [v.dureeMin + 30, v.dureeMin - 30, v.dureeMin + 75, v.dureeMin + 15, v.dureeMin - 45].filter((m) => m > 0).map(formatDuree);
    return question(`duree-${v.id}`, `Combien de temps dure le train ${v.id} (${libelle(v)}) ?`, formatDuree(v.dureeMin), faux,
      `${v.id} met ${formatDuree(v.dureeMin)}, sans correspondance.`, alea);
  },
  arrivee(donnees, alea) {
    const v = donnees.voyages[Math.floor(alea() * donnees.voyages.length)];
    const dep = heureEnMinutes(v.depart.heure);
    const vrai = v.arrivee.heure;
    const sansDecalage = minutesEnHeure(dep + v.dureeMin);
    const faux = [sansDecalage, minutesEnHeure(dep + v.dureeMin - 120), minutesEnHeure(dep + v.dureeMin + 60), minutesEnHeure(dep + v.dureeMin - 30)];
    return question(`arrivee-${v.id}`, `Le voyage ${v.id} (${libelle(v)}) part à ${v.depart.heure}, heure de Paris. À quelle heure arrive-t-il, en heure locale ?`, vrai, faux,
      `Le trajet dure ${formatDuree(v.dureeMin)} : ${sansDecalage} à Paris, soit ${vrai} à l'arrivée puisque Londres a une heure de moins.`, alea);
  },
  prixLivres(donnees, alea) {
    const v = donnees.voyages[Math.floor(alea() * donnees.voyages.length)];
    const taux = donnees.meta.tauxEurGbp;
    const vrai = formatGbp(convertirEurEnGbp(v.prixEur, taux));
    const faux = [formatGbp(v.prixEur), formatGbp(convertirEurEnGbp(v.prixEur, 1.15)), formatGbp(convertirEurEnGbp(v.prixEur, 0.75)), formatGbp(convertirEurEnGbp(v.prixEur, 0.9))];
    return question(`prix-${v.id}`, `${v.id} (${libelle(v)}) coûte ${v.prixEur} € en classe standard. Combien cela fait-il en livres ?`, vrai, faux,
      `Le site convertit à ${String(taux).replace(".", ",")} £ par euro : ${v.prixEur} € font ${vrai}.`, alea);
  },
  moinsCher(donnees, alea) {
    const tries = [...donnees.voyages].sort((a, b) => a.prixEur - b.prixEur);
    const v = tries[0];
    const autres = melanger(tries.slice(1), alea).slice(0, 3);
    return question("moins-cher", "Quel est le voyage le moins cher de la liste ?", `${v.id} : ${libelle(v)}`,
      autres.map((a) => `${a.id} : ${libelle(a)}`), `${v.id} coûte ${v.prixEur} €, c'est le tarif le plus bas.`, alea);
  },
  lendemain(donnees, alea) {
    const oui = donnees.voyages.filter((v) => v.arrivee.jourPlus > 0);
    const non = donnees.voyages.filter((v) => v.arrivee.jourPlus === 0);
    if (!oui.length) return null;
    const v = oui[Math.floor(alea() * oui.length)];
    const autres = melanger(non, alea).slice(0, 3);
    return question("lendemain", "Lequel de ces voyages arrive à Londres le lendemain de son départ ?", `${v.id} : ${libelle(v)}`,
      autres.map((a) => `${a.id} : ${libelle(a)}`), `${v.id} part à ${v.depart.heure} et arrive à ${v.arrivee.heure}, le jour suivant.`, alea);
  },
};

/** Construit une partie de `nombre` questions, dans un ordre qui dépend de la graine. */
export function construireQuestions(donnees, quiz, graine = Date.now(), nombre = NOMBRE_DE_QUESTIONS) {
  const alea = aleatoire(graine);
  const dynamiques = Object.keys(generateurs);
  const choisies = melanger(dynamiques, alea).slice(0, Math.ceil(nombre / 2)).map((nom) => generateurs[nom](donnees, alea)).filter(Boolean);
  const restantes = nombre - choisies.length;
  const imposees = quiz.questions.filter((q) => q.toujours);
  const autres = melanger(quiz.questions.filter((q) => !q.toujours), alea);
  const statiques = [...imposees, ...autres].slice(0, restantes)
    .map((q) => {
      const bonne = q.choix[q.bonne];
      const choix = melanger(q.choix, alea);
      return { ...q, choix, bonne: choix.indexOf(bonne) };
    });
  return melanger([...choisies, ...statiques], alea);
}

export const messageFinal = (score, total) =>
  score === total ? "Parfait : vous connaissez la Manche sur le bout des doigts !"
  : score >= total * 0.75 ? "Très bien : un bon voyageur."
  : score >= total * 0.5 ? "Pas mal : encore une traversée pour progresser."
  : "On embarque pour un deuxième essai ?";
