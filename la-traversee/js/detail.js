/* La Traversée — page « Détail du voyage » : frise des étapes, carte, services, conditions, prix. */
import { qs, initReveal } from "./main.js";
import { chargerDonnees, trouverVoyage, formatDuree, formatPrixDouble, prixPourClasse } from "./data.js";
import { icone } from "./icones.js";
import { dessinerCarte } from "./carte.js";
import { lireParametres, dateLongueAvecAnnee, jourSuivant, libelleMode, numerosTrajets, badgesVoyage, nomMode, requeteVoyage } from "./partage.js";

/** « 08:31 » + éventuel « (le lendemain) » ; la date est celle du jour de départ. */
function heureAvecJour(instant, date) {
  const jour = instant.jourPlus > 0 ? ` <span class="frise__jour">${dateLongueAvecAnnee(jourSuivant(date, instant.jourPlus))}</span>` : "";
  return `${instant.heure}${jour}`;
}

function friseHtml(voyage, meta, date) {
  const etapes = voyage.etapes;
  const point = (libelle, lieu, instant, extra = "") => `
    <li class="frise__point">
      <span class="frise__pastille" aria-hidden="true"></span>
      <div class="frise__heure"><span class="visually-hidden">${libelle} à </span>${heureAvecJour(instant, date)}<small>${meta.fuseaux[instant.fuseau].libelle}</small></div>
      <div class="frise__lieu"><strong>${lieu.nom}</strong><span>${libelle}${extra}</span></div>
    </li>`;

  const boite = (e) =>
    e.type === "trajet"
      ? `<li class="frise__etape frise__etape--${e.mode}">
           <span class="frise__icone">${icone(e.mode)}</span>
           <div><strong>${nomMode(meta, e.mode)} ${e.numero}</strong>
             <span>${e.compagnieNom} · ${formatDuree(e.dureeMin)}</span></div>
         </li>`
      : `<li class="frise__etape frise__etape--correspondance">
           <span class="frise__icone">${icone("horloge")}</span>
           <div><strong>Correspondance · ${formatDuree(e.dureeMin)}</strong><span>${e.motif}</span></div>
         </li>`;

  const lignes = [];
  etapes.forEach((e, i) => {
    const precedent = etapes[i - 1];
    // Point au début de l'étape : départ de Paris, départ après correspondance, ou arrivée avant correspondance.
    if (i === 0) lignes.push(point("Départ", e.deLieu, e.debut));
    else if (e.type === "correspondance") lignes.push(point("Arrivée", e.deLieu, e.debut));
    else if (precedent.type === "correspondance") lignes.push(point("Départ", e.deLieu, e.debut));
    else lignes.push(point("Escale", e.deLieu, e.debut));
    lignes.push(boite(e));
  });
  const derniere = etapes[etapes.length - 1];
  lignes.push(point("Arrivée", derniere.versLieu, derniere.fin));
  return `<ol class="frise">${lignes.join("")}</ol>`;
}

function prixClassesHtml(voyage, meta) {
  const lignes = meta.classes
    .filter((c) => voyage.classes.includes(c.id))
    .map((c) => {
      const prix = formatPrixDouble(prixPourClasse(voyage, c.id, meta), meta.tauxEurGbp);
      return `<tr><th scope="row">${c.nom}</th><td>${prix.eur}</td><td>${prix.gbp}</td></tr>`;
    })
    .join("");
  return `<table class="classes"><caption class="visually-hidden">Prix par classe</caption>
    <thead><tr><th scope="col">Classe</th><th scope="col">Prix en euros</th><th scope="col">Prix en livres</th></tr></thead>
    <tbody>${lignes}</tbody></table>`;
}

function servicesEtConditions(voyage, meta) {
  // Un voyage combiné cumule les services et conditions de chaque mode utilisé, sans doublon.
  const ids = voyage.modes;
  const modes = ids.map((id) => meta.modes.find((m) => m.id === id));
  const services = [...new Set(modes.flatMap((m) => m.services))];
  const formule = voyage.mode === "combine" ? meta.modes.find((m) => m.id === "combine") : null;
  const tous = formule ? [...services, ...formule.services] : services;
  const conditions = modes.map((m) => ({ nom: m.nom, texte: m.conditions }));
  if (formule) conditions.push({ nom: formule.nom, texte: formule.conditions });
  return { services: tous, conditions };
}

function pageHtml(voyage, donnees, date) {
  const { meta } = donnees;
  const prix = formatPrixDouble(voyage.prixEur, meta.tauxEurGbp);
  const { services, conditions } = servicesEtConditions(voyage, meta);
  const remplissage = Math.round((voyage.placesRestantes / voyage.capacite) * 100);
  const requete = requeteVoyage(voyage.id, date);
  const lendemain = voyage.arrivee.jourPlus > 0 ? ' <strong>le lendemain</strong>' : "";

  return `
    <header class="detail__entete">
      <p class="eyebrow">${libelleMode(voyage, meta)} · ${voyage.id}</p>
      <h1 id="titre-detail">${voyage.origineLieu.nom} → ${voyage.destinationLieu.nom}</h1>
      <p class="lead">${dateLongueAvecAnnee(date)} · ${voyage.compagnieNoms.join(" + ")} · ${numerosTrajets(voyage)}</p>
      <div class="badges">${badgesVoyage(voyage)}</div>
    </header>

    <div class="detail__grille">
      <div class="detail__principal">
        <section class="card reveal" aria-labelledby="titre-resume">
          <div class="card__body">
            <h2 id="titre-resume" class="detail__h2">En un coup d'œil</h2>
            <dl class="resume">
              <div><dt>Départ</dt><dd>${voyage.depart.heure}<small>${meta.fuseaux[voyage.depart.fuseau].libelle}</small></dd></div>
              <div><dt>Durée</dt><dd>${formatDuree(voyage.dureeMin)}<small>${voyage.direct ? "trajet direct" : voyage.nbCorrespondances + " correspondance" + (voyage.nbCorrespondances > 1 ? "s" : "")}</small></dd></div>
              <div><dt>Arrivée</dt><dd>${voyage.arrivee.heure}<small>${meta.fuseaux[voyage.arrivee.fuseau].libelle}${lendemain}</small></dd></div>
            </dl>
            <div class="meter">
              <div class="meter__label"><span>Places restantes</span><span>${voyage.placesRestantes} sur ${voyage.capacite}</span></div>
              <div class="meter__bar" role="presentation"><div class="meter__fill" style="--fill:${remplissage}%"></div></div>
            </div>
            <p class="trip__bagages">${icone("bagage")}${voyage.bagages}</p>
          </div>
        </section>

        <section class="card reveal" aria-labelledby="titre-frise">
          <div class="card__body">
            <h2 id="titre-frise" class="detail__h2">Le déroulé du voyage</h2>
            <p class="muted">Toutes les heures sont des heures locales du lieu indiqué.</p>
            ${friseHtml(voyage, meta, date)}
          </div>
        </section>
      </div>

      <aside class="detail__lateral">
        <section class="card carte reveal" aria-labelledby="titre-carte">
          <div class="card__body">
            <h2 id="titre-carte" class="detail__h2">L'itinéraire</h2>
            ${dessinerCarte(voyage)}
            <ul class="carte__legende" aria-label="Légende">
              ${voyage.modes.map((m) => `<li><span class="carte__trait carte__trait--${m}"></span>${nomMode(meta, m)}</li>`).join("")}
            </ul>
          </div>
        </section>

        <section class="card reveal" aria-labelledby="titre-prix">
          <div class="card__body">
            <h2 id="titre-prix" class="detail__h2">Tarifs</h2>
            <p class="detail__prix">${prix.eur}<small>${prix.gbp}</small></p>
            <p class="muted">Prix par personne, classe standard.</p>
            ${prixClassesHtml(voyage, meta)}
            <a class="btn btn--primary btn--block" href="reservation.html?${requete}">Réserver ce voyage</a>
          </div>
        </section>
      </aside>
    </div>

    <div class="detail__bas">
      <section class="card reveal" aria-labelledby="titre-services">
        <div class="card__body">
          <h2 id="titre-services" class="detail__h2">Services à bord</h2>
          <ul class="services">${services.map((s) => `<li>${icone("frontiere")}${s}</li>`).join("")}</ul>
        </div>
      </section>
      <section class="card reveal" aria-labelledby="titre-conditions">
        <div class="card__body">
          <h2 id="titre-conditions" class="detail__h2">Conditions d'échange et de remboursement</h2>
          <dl class="conditions">${conditions.map((c) => `<div><dt>${c.nom}</dt><dd>${c.texte}</dd></div>`).join("")}</dl>
        </div>
      </section>
    </div>`;
}

function erreurHtml(titre, message) {
  return `<div class="empty" role="alert">
      ${icone("recherche")}
      <strong>${titre}</strong>
      <span>${message}</span>
      <a class="btn btn--primary btn--sm" href="index.html#voyages">Voir tous les voyages</a>
    </div>`;
}

async function demarrer() {
  const conteneur = qs("#detail");
  const { id, date } = lireParametres();
  try {
    const donnees = await chargerDonnees();
    const voyage = trouverVoyage(donnees, id);
    if (!voyage) {
      document.title = "Voyage introuvable · La Traversée";
      conteneur.innerHTML = erreurHtml("Ce voyage n'existe pas", "Le lien est peut-être incomplet. Choisissez un voyage dans la liste.");
      return;
    }
    document.title = `${voyage.origineLieu.nom} → ${voyage.destinationLieu.nom} · La Traversée`;
    conteneur.innerHTML = pageHtml(voyage, donnees, date);
    conteneur.removeAttribute("aria-busy");
    initReveal();
  } catch (erreur) {
    conteneur.innerHTML = erreurHtml("Le voyage ne peut pas être affiché pour le moment", erreur.message);
  }
}

demarrer();
