/* La Traversée — petits modules vivants de l'accueil : « prochain départ », météo indicative,
   carrousel d'avis. Les calculs (fonctions pures, en haut) sont séparés de l'affichage. */
import { qs, qsa } from "./main.js";
import { heureEnMinutes } from "./data.js";
import { icone } from "./icones.js";
import { avisAffiches, lectureCompteur, phraseMeteo } from "./anomalies.js";

/* ============================ Calculs (purs, testables) ============================ */

const NBSP = " ";

/** Secondes écoulées depuis minuit à Paris, et date civile de Paris (AAAA-MM-JJ). */
export function instantParis(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(date).map((p) => [p.type, p.value])
  );
  return {
    secondes: Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second),
    dateIso: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

const ajouterJour = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Prochain départ de Paris : premier voyage dont l'heure (heure de Paris) est strictement
 *  postérieure à l'instant donné ; sinon premier voyage du lendemain.
 *  Renvoie { voyage, dateIso, demain, secondesRestantes }. Tous les départs sont à Paris
 *  (origine en fuseau Europe/Paris), donc `depart.heure` est bien une heure de Paris. */
export function prochainDepart(voyages, date = new Date()) {
  const { secondes, dateIso } = instantParis(date);
  const tries = [...voyages].sort(
    (a, b) => heureEnMinutes(a.depart.heure) - heureEnMinutes(b.depart.heure) || a.id.localeCompare(b.id)
  );
  const suivant = tries.find((v) => heureEnMinutes(v.depart.heure) * 60 > secondes);
  const voyage = suivant ?? tries[0];
  const demain = !suivant;
  return {
    voyage,
    demain,
    dateIso: demain ? ajouterJour(dateIso, 1) : dateIso,
    secondesRestantes: heureEnMinutes(voyage.depart.heure) * 60 - secondes + (demain ? 86400 : 0),
  };
}

/** « 1 h 12 min 05 s », « 12 min 05 s », « 42 s ». */
export function formatCompteARebours(totalSecondes) {
  const h = Math.floor(totalSecondes / 3600);
  const m = Math.floor((totalSecondes % 3600) / 60);
  const s = totalSecondes % 60;
  const ss = String(s).padStart(2, "0");
  if (h > 0) return `${h}${NBSP}h${NBSP}${String(m).padStart(2, "0")}${NBSP}min${NBSP}${ss}${NBSP}s`;
  if (m > 0) return `${m}${NBSP}min${NBSP}${ss}${NBSP}s`;
  return `${s}${NBSP}s`;
}

/** Météo indicative d'un mois (1 à 12 déduit d'une date AAAA-MM-JJ) pour toutes les villes.
 *  `phrase` : « Éclaircies, visibilité 25 km, vent modéré » (visibilité en km, virgule décimale). */
export function meteoPour(dateIso, meteo) {
  const mois = Number(dateIso.slice(5, 7)) - 1;
  const km = (n) => new Intl.NumberFormat("fr-FR").format(n);
  return Object.entries(meteo.villes).map(([id, ville]) => {
    const etat = meteo.etats[ville.mois[mois].etat];
    return {
      id, nom: ville.nom, ...ville.mois[mois], libelle: etat.libelle,
      phrase: `${etat.libelle}, visibilité ${km(etat.visibilite)}${NBSP}km, ${etat.detail}`,
    };
  });
}

/** Note moyenne et nombre d'avis, calculés sur les avis affichés. */
export function moyenneAvis(avis) {
  const somme = avis.reduce((t, a) => t + a.note, 0);
  return { moyenne: somme / avis.length, nombre: avis.length };
}

/* ============================ Prochain départ ============================ */
export function initProchainDepart(donnees) {
  const zone = qs("[data-prochain]");
  if (!zone) return;
  const decompte = qs("[data-decompte]", zone);
  let voyageAffiche = null;

  const remplir = (info) => {
    const { voyage: v, demain, dateIso } = info;
    qs("[data-prochain-trajet]", zone).textContent = `${v.origineLieu.nom} → ${v.destinationLieu.nom}`;
    qs("[data-prochain-detail]", zone).textContent =
      `${v.id} · départ à ${v.depart.heure} (heure de Paris)${demain ? " demain" : ""}`;
    const requete = `id=${encodeURIComponent(v.id)}&date=${encodeURIComponent(dateIso)}`;
    qs("[data-prochain-lien]", zone).href = `voyage.html?${requete}`;
    voyageAffiche = v.id;
  };

  const tick = () => {
    const info = prochainDepart(donnees.voyages);
    const lecture = lectureCompteur(info.secondesRestantes);
    if (!lecture.fige && info.voyage.id !== voyageAffiche) remplir(info);
    decompte.textContent = formatCompteARebours(lecture.secondes);
    zone.dataset.imminent = String(lecture.secondes < 900);
  };
  tick();
  zone.hidden = false;
  setInterval(tick, 1000);
}

/* ============================ Météo indicative ============================ */
export function afficherMeteo(donnees, dateIso) {
  const zone = qs("#meteo-cartes");
  if (!zone) return;
  const { meteo } = donnees.meta;
  const date = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(`${dateIso}T12:00:00`));
  qs("#meteo-periode").textContent = `Moyennes de ${date}`;
  zone.innerHTML = meteoPour(dateIso, meteo)
    .map(
      (m) => `
      <article class="meteo card">
        <div class="meteo__icone meteo__icone--${m.etat}">${icone(m.etat)}</div>
        <h3>${m.nom}</h3>
        <p class="meteo__temp"><span class="visually-hidden">Maximum </span>${m.max} °C<small><span class="visually-hidden">Minimum </span>${m.min} °C</small></p>
        <p class="meteo__etat">${phraseMeteo(m, m.phrase)}</p>
      </article>`
    )
    .join("");
  qs("#meteo-mention").textContent = meteo.mention;
}

/* ============================ Carrousel d'avis ============================ */
const etoiles = (note) => "★".repeat(note) + "☆".repeat(5 - note);

/** Date d'un avis publié `joursAvant` jours avant aujourd'hui, en toutes lettres (« 1 décembre 2026 »). */
export function dateAvis(joursAvant, aujourdhui = new Date()) {
  const d = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() - joursAvant, 12);
  return { iso: dateIsoLocale(d), texte: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d) };
}
const dateIsoLocale = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function initCarrousel(donnees) {
  const racine = qs("[data-carrousel]");
  if (!racine) return;
  const avis = avisAffiches(donnees.meta.avis);
  const { moyenne, nombre } = moyenneAvis(avis);
  const moyenneTexte = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(moyenne);
  qs("#avis-moyenne").textContent = `${moyenneTexte} sur 5, d'après ${nombre} avis`;

  const piste = qs("[data-piste]", racine);
  piste.innerHTML = avis
    .map(
      (a, i) => `
      <li class="avis__slide" role="group" aria-roledescription="diapositive" aria-label="Avis ${i + 1} sur ${nombre}" data-slide>
        <figure class="avis">
          <p class="avis__etoiles" aria-hidden="true">${etoiles(a.note)}</p>
          <p class="visually-hidden">Note : ${a.note} sur 5</p>
          <blockquote>« ${a.texte} »</blockquote>
          <figcaption><strong>${a.auteur}</strong><span>${a.trajet}</span><span><time datetime="${dateAvis(a.joursAvant).iso}">${dateAvis(a.joursAvant).texte}</time></span></figcaption>
        </figure>
      </li>`
    )
    .join("");

  const slides = qsa("[data-slide]", racine);
  const points = qs("[data-points]", racine);
  points.innerHTML = avis
    .map((a, i) => `<button class="avis__point" type="button" data-point="${i}" aria-label="Afficher l'avis ${i + 1} sur ${nombre}"></button>`)
    .join("");
  const boutonsPoints = qsa("[data-point]", racine);
  const boutonLecture = qs("[data-lecture]", racine);
  const zoneAnnonce = qs("[data-annonce]", racine);
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let courant = 0;
  let enLecture = !reduit;
  let minuteur = null;
  let survol = false;

  const afficher = (index) => {
    courant = (index + nombre) % nombre;
    piste.style.transform = `translateX(${-100 * courant}%)`;
    slides.forEach((s, i) => {
      const actif = i === courant;
      s.toggleAttribute("inert", !actif);
      s.setAttribute("aria-hidden", String(!actif));
    });
    boutonsPoints.forEach((b, i) => {
      b.setAttribute("aria-current", String(i === courant));
    });
  };

  const arreterMinuteur = () => { clearInterval(minuteur); minuteur = null; };
  const demarrerMinuteur = () => {
    arreterMinuteur();
    if (enLecture && !survol) minuteur = setInterval(() => afficher(courant + 1), 6500);
  };
  const majLecture = () => {
    boutonLecture.setAttribute("aria-pressed", String(!enLecture));
    boutonLecture.innerHTML = `${icone(enLecture ? "pause" : "lecture")}<span>${enLecture ? "Mettre en pause" : "Lancer le défilement"}</span>`;
    zoneAnnonce.setAttribute("aria-live", enLecture ? "off" : "polite");
    demarrerMinuteur();
  };

  qs("[data-precedent]", racine).addEventListener("click", () => { afficher(courant - 1); demarrerMinuteur(); });
  qs("[data-suivant]", racine).addEventListener("click", () => { afficher(courant + 1); demarrerMinuteur(); });
  boutonsPoints.forEach((b) => b.addEventListener("click", () => { afficher(Number(b.dataset.point)); demarrerMinuteur(); }));
  boutonLecture.addEventListener("click", () => { enLecture = !enLecture; majLecture(); });

  racine.addEventListener("mouseenter", () => { survol = true; demarrerMinuteur(); });
  racine.addEventListener("mouseleave", () => { survol = false; demarrerMinuteur(); });
  racine.addEventListener("focusin", () => { survol = true; demarrerMinuteur(); });
  racine.addEventListener("focusout", () => { survol = false; demarrerMinuteur(); });
  racine.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { afficher(courant - 1); demarrerMinuteur(); e.preventDefault(); }
    if (e.key === "ArrowRight") { afficher(courant + 1); demarrerMinuteur(); e.preventDefault(); }
  });

  // Balayage tactile
  let departX = null;
  piste.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") departX = e.clientX; });
  piste.addEventListener("pointerup", (e) => {
    if (departX === null) return;
    const dx = e.clientX - departX;
    departX = null;
    if (Math.abs(dx) > 40) { afficher(courant + (dx < 0 ? 1 : -1)); demarrerMinuteur(); }
  });
  piste.addEventListener("pointercancel", () => { departX = null; });

  afficher(0);
  majLecture();
}
