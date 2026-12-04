/* La Traversée — page d'accueil : horloges, parallaxe du panorama, filtres, liste des voyages,
   informations pratiques. */
import { qs, qsa, initReveal } from "./main.js";
import { chargerDonnees, filtrerVoyages, trierVoyages, formatDuree, formatPrixDouble } from "./data.js";
import { icone } from "./icones.js";
import { heureAffichee } from "./anomalies.js";
import { initProchainDepart, initCarrousel, afficherMeteo } from "./widgets.js";
import { dateIso, dateLongue, majuscule, libelleMode, numerosTrajets, badgesVoyage, requeteVoyage } from "./partage.js";

const PREFERE_MOUVEMENT_REDUIT = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================= Horloges Paris / Londres ================= */
const formatHeure = (date, fuseau) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(date);

/** « UTC+1 », « UTC+0 »… calculé pour la date courante (heure d'été comprise). */
function libelleUtc(date, fuseau) {
  const nom = new Intl.DateTimeFormat("en-GB", { timeZone: fuseau, timeZoneName: "shortOffset" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName").value;
  return nom === "GMT" ? "UTC+0" : nom.replace("GMT", "UTC");
}

function initHorloges() {
  const horloges = qsa("[data-horloge]");
  const tick = () => {
    const maintenant = new Date();
    horloges.forEach((el) => {
      const texte = heureAffichee(maintenant, el.dataset.horloge, formatHeure);
      if (el.textContent !== texte) el.textContent = texte;
    });
    qsa("[data-utc]").forEach((el) => {
      el.textContent = libelleUtc(maintenant, el.dataset.utc);
    });
  };
  tick();
  setInterval(tick, 500);
}

/* ================= Parallaxe légère du panorama ================= */
function initParallaxe() {
  const panorama = qs("[data-panorama]");
  if (!panorama || PREFERE_MOUVEMENT_REDUIT) return;
  const calques = qsa("[data-parallax]", panorama);
  let planifie = false;

  const appliquer = () => {
    planifie = false;
    const decalage = Math.min(window.scrollY, 600);
    calques.forEach((calque) => {
      calque.style.transform = `translateY(${(decalage * Number(calque.dataset.parallax)).toFixed(1)}px)`;
    });
  };

  window.addEventListener(
    "scroll",
    () => {
      if (planifie) return;
      planifie = true;
      requestAnimationFrame(appliquer);
    },
    { passive: true }
  );
}

/* ================= Cartes de voyage ================= */
function carteVoyage(v, donnees, date, indice) {
  const { meta } = donnees;
  const prix = formatPrixDouble(v.prixEur, meta.tauxEurGbp);
  const remplissage = Math.round((v.placesRestantes / v.capacite) * 100);
  const libelleArrivee = meta.fuseaux[v.arrivee.fuseau].libelle;
  const lendemain = v.arrivee.jourPlus > 0 ? ' · <strong>le lendemain</strong>' : "";
  const requete = requeteVoyage(v.id, date);

  return `
    <article class="card card--interactive trip trip--entree" data-id="${v.id}" style="--i:${indice}">
      <div class="card__body">
        <div class="trip__top">
          <span class="trip__mode">${icone(v.mode)}${libelleMode(v, meta)}</span>
          <span>${v.id}</span>
        </div>
        <h3 class="trip__route">${v.origineLieu.nom} → ${v.destinationLieu.nom}
          <small>${dateLongue(date)} · ${v.compagnieNoms.join(" + ")} · ${numerosTrajets(v)}</small></h3>
        <div class="trip__times">
          <div class="trip__time">${v.depart.heure}<small>${majuscule(meta.fuseaux[v.depart.fuseau].libelle)}</small></div>
          <div class="trip__duration">${formatDuree(v.dureeMin)}</div>
          <div class="trip__time trip__time--end">${v.arrivee.heure}<small>${majuscule(libelleArrivee)}${lendemain}</small></div>
        </div>
        <div class="badges">${badgesVoyage(v)}</div>
        <div class="meter">
          <div class="meter__label"><span>Places restantes</span><span>${v.placesRestantes}</span></div>
          <div class="meter__bar" role="presentation"><div class="meter__fill" style="--fill:${remplissage}%"></div></div>
        </div>
        <p class="trip__bagages">${icone("bagage")}${v.bagages}</p>
      </div>
      <div class="card__foot">
        <div class="trip__price">${prix.eur}<small>${prix.gbp}</small></div>
        <div class="trip__actions">
          <a class="btn btn--secondary btn--sm" href="voyage.html?${requete}" aria-label="Voir le détail du voyage ${v.id}">Voir le détail</a>
          <a class="btn btn--primary btn--sm" href="reservation.html?${requete}" aria-label="Réserver le voyage ${v.id}">Réserver</a>
        </div>
      </div>
    </article>`;
}

/* ================= Filtres et liste ================= */
function remplirFiltres(donnees) {
  const { meta, lieux, voyages } = donnees;
  const option = (valeur, texte) => `<option value="${valeur}">${texte}</option>`;

  const origines = [...new Set(voyages.map((v) => v.origine))].sort((a, b) => lieux[a].nom.localeCompare(lieux[b].nom, "fr"));
  qs("#f-origine").insertAdjacentHTML("beforeend", origines.map((id) => option(id, lieux[id].nom)).join(""));

  const destinations = meta.destinations.filter((d) => voyages.some((v) => v.villeDestination === d.id));
  qs("#f-destination").insertAdjacentHTML("beforeend", destinations.map((d) => option(d.id, d.nom)).join(""));

  qs("#f-mode").insertAdjacentHTML("beforeend", meta.modes.map((m) => option(m.id, m.nom)).join(""));

  const aujourdhui = dateIso(new Date());
  const date = qs("#f-date");
  date.min = aujourdhui;
  date.value = aujourdhui;
  date.setAttribute("value", aujourdhui);                       // valeur rétablie par « Réinitialiser »

  const prix = voyages.map((v) => v.prixEur);
  const budget = qs("#f-budget");
  budget.min = Math.floor(Math.min(...prix) / 5) * 5;
  budget.max = Math.ceil(Math.max(...prix) / 5) * 5;
  budget.value = budget.max;
  budget.setAttribute("value", budget.max);
}

function lireCriteres() {
  const budget = qs("#f-budget");
  return {
    origine: qs("#f-origine").value,
    destination: qs("#f-destination").value,
    mode: qs("#f-mode").value,
    budgetMax: Number(budget.value),
    tri: qs("#f-tri").value,
    date: qs("#f-date").value || dateIso(new Date()),
  };
}

function afficherListe(donnees) {
  const criteres = lireCriteres();
  const conteneur = qs("#liste-voyages");
  const resultat = trierVoyages(filtrerVoyages(donnees.voyages, criteres), criteres.tri);

  afficherMeteo(donnees, criteres.date);
  qs("#f-budget-valeur").textContent = `${Number(qs("#f-budget").value)} €`;
  qs("#compte").textContent =
    resultat.length === 0
      ? "Aucun voyage ne correspond."
      : `${resultat.length} voyage${resultat.length > 1 ? "s" : ""} trouvé${resultat.length > 1 ? "s" : ""}`;

  conteneur.removeAttribute("aria-busy");
  conteneur.innerHTML = resultat.length
    ? resultat.map((v, i) => carteVoyage(v, donnees, criteres.date, Math.min(i, 8))).join("")
    : `<div class="empty">
         ${icone("recherche")}
         <strong>Aucun voyage ne correspond à votre recherche</strong>
         <span>Essayez une autre destination ou augmentez votre budget.</span>
         <button class="btn btn--secondary btn--sm" type="button" data-reset>Réinitialiser les filtres</button>
       </div>`;
}

function initFiltres(donnees) {
  remplirFiltres(donnees);
  const formulaire = qs("#filtres");
  const rafraichir = () => afficherListe(donnees);

  formulaire.addEventListener("input", rafraichir);
  formulaire.addEventListener("change", rafraichir);
  formulaire.addEventListener("reset", () => setTimeout(rafraichir, 0));
  qs("#liste-voyages").addEventListener("click", (evenement) => {
    if (evenement.target.closest("[data-reset]")) {
      formulaire.reset();
      setTimeout(rafraichir, 0);
    }
  });
  rafraichir();
}

/* ================= Informations pratiques ================= */
function afficherInfos(donnees) {
  const infos = donnees.meta.infosPratiques;
  qs("#infos-mention").textContent = infos.mention;
  const blocs = [
    ["document", "Documents nécessaires", infos.documents],
    ["horloge", "Décalage horaire", infos.decalage],
    ["bagage", "Bagages", infos.bagages],
    ["frontiere", "Contrôles aux frontières", infos.frontiere],
  ];
  qs("#infos-liste").innerHTML = blocs
    .map(
      ([nom, titre, texte]) => `
      <article class="info card reveal">
        <div class="card__body">
          <span class="info__icone">${icone(nom)}</span>
          <h3>${titre}</h3>
          <p>${texte}</p>
        </div>
      </article>`
    )
    .join("");
}

/* ================= Démarrage ================= */
initHorloges();
initParallaxe();

chargerDonnees()
  .then((donnees) => {
    initFiltres(donnees);
    afficherInfos(donnees);
    initProchainDepart(donnees);
    initCarrousel(donnees);
    initReveal();
  })
  .catch((erreur) => {
    const conteneur = qs("#liste-voyages");
    conteneur.removeAttribute("aria-busy");
    conteneur.innerHTML = `<div class="empty" role="alert">
        ${icone("recherche")}
        <strong>Les voyages ne peuvent pas être affichés pour le moment</strong>
        <span>${erreur.message}</span>
        <button class="btn btn--primary btn--sm" type="button" onclick="location.reload()">Réessayer</button>
      </div>`;
    qs("#compte").textContent = "";
  });
