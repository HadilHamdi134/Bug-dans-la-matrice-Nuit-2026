/* La Traversée — page « Billet » : un billet rétro par voyageur (tampon, code-barres de démonstration),
   impression, annulation. Sans paramètre : liste des réservations enregistrées dans ce navigateur. */
import { qs, qsa, openModal, closeModal, initReveal } from "./main.js";
import { chargerDonnees, trouverVoyage, formatDuree, formatPrixDouble } from "./data.js";
import { icone } from "./icones.js";
import { listerReservations, lireReservation, supprimerReservation } from "./reservations.js";
import { empreinte, aleatoire } from "./sieges.js";
import { dureeImprimee, legendeCode } from "./anomalies.js";
import { dateLongueAvecAnnee, jourSuivant, libelleMode, nomMode, requeteVoyage } from "./partage.js";

const echapper = (texte) => String(texte).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Code-barres de démonstration : barres tirées de l'empreinte du texte, donc toujours identiques pour un même billet. */
export function codeBarres(texte, idLegende = "") {
  const alea = aleatoire(empreinte(texte));
  let x = 4;
  const barres = [];
  for (let i = 0; i < 46; i++) {
    const largeur = 1 + Math.floor(alea() * 4);
    if (i % 2 === 0) barres.push(`<rect x="${x}" y="0" width="${largeur}" height="60"/>`);
    x += largeur;
  }
  const acces = idLegende ? `role="img" tabindex="0" aria-label="Code-barres du billet" aria-describedby="${idLegende}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="barres" viewBox="0 0 ${x + 4} 60" preserveAspectRatio="none" ${acces}>${barres.join("")}</svg>`;
}

const dateHeure = (iso) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(iso));

function billetHtml(reservation, voyage, meta, indice) {
  const nombre = reservation.voyageurs.length;
  const personne = reservation.voyageurs[indice];
  const unitaireEur = reservation.totalEur / nombre;
  const prix = formatPrixDouble(unitaireEur, meta.tauxEurGbp);
  const classe = meta.classes.find((c) => c.id === reservation.classe)?.nom ?? reservation.classe;
  const lendemain = voyage.arrivee.jourPlus > 0 ? `<small>le ${dateLongueAvecAnnee(jourSuivant(reservation.date, voyage.arrivee.jourPlus)).toLowerCase()}</small>` : "";
  const trajets = voyage.etapes.filter((e) => e.type === "trajet");
  const code = `${reservation.reference}-${personne.siege}`;
  const nomComplet = `${echapper(personne.prenom)} ${echapper(personne.nom)}`;

  return `
    <article class="billet reveal" aria-label="Billet de ${nomComplet}, siège ${personne.siege}">
      <div class="billet__corps">
        <header class="billet__haut">
          <span class="billet__marque"><img src="assets/logo.svg" alt="" width="30" height="30">La Traversée</span>
          <span class="billet__classe">${icone(voyage.mode)}${libelleMode(voyage, meta)} · ${classe}</span>
        </header>
        <h2 class="billet__trajet">${voyage.origineLieu.nom} <span aria-hidden="true">→</span><span class="visually-hidden">vers</span> ${voyage.destinationLieu.nom}</h2>
        <dl class="billet__infos">
          <div><dt>Date</dt><dd>${dateLongueAvecAnnee(reservation.date)}</dd></div>
          <div><dt>Départ</dt><dd class="billet__heure">${voyage.depart.heure}<small>${meta.fuseaux[voyage.depart.fuseau].libelle}</small></dd></div>
          <div><dt>Arrivée</dt><dd class="billet__heure">${voyage.arrivee.heure}<small>${meta.fuseaux[voyage.arrivee.fuseau].libelle}</small>${lendemain}</dd></div>
          <div><dt>Durée</dt><dd class="billet__heure">${dureeImprimee(formatDuree(voyage.dureeMin), formatDuree)}</dd></div>
        </dl>
        <dl class="billet__infos billet__infos--bas">
          <div><dt>Voyageur</dt><dd class="billet__nom">${nomComplet}</dd></div>
          <div><dt>Siège</dt><dd class="billet__heure">${personne.siege}</dd></div>
          <div><dt>Plan</dt><dd>${voyage.plan.libelle}</dd></div>
          <div><dt>Prix</dt><dd>${prix.eur}<small>${prix.gbp}</small></dd></div>
        </dl>
        <p class="billet__services">${trajets.map((e) => `${nomMode(meta, e.mode)} ${e.numero} (${e.compagnieNom})`).join(" · ")}${voyage.direct ? "" : ` · ${voyage.nbCorrespondances} correspondance${voyage.nbCorrespondances > 1 ? "s" : ""}`}</p>
        <div class="billet__tampon" aria-hidden="true"><span>Confirmé</span><small>${dateHeure(reservation.creeLe).split(" à ")[0]}</small></div>
      </div>
      <aside class="billet__talon" aria-label="Talon de contrôle">
        <p class="billet__ref"><span>Référence</span><strong>${reservation.reference}</strong></p>
        <p class="billet__mini">${nomComplet}<br>Siège ${personne.siege} · ${voyage.depart.heure}</p>
        ${codeBarres(code, `code-${indice}`)}
        <p class="billet__code" id="code-${indice}" aria-hidden="true">${code}</p>
        <p class="billet__mention">Billet de démonstration, <a class="billet__discret" href="carnet.html" aria-label="Carnet d'enquête">sans valeur</a>.</p>
      </aside>
    </article>`;
}

function pageBillets(reservation, voyage, donnees) {
  const { meta } = donnees;
  const nombre = reservation.voyageurs.length;
  const total = formatPrixDouble(reservation.totalEur, meta.tauxEurGbp);
  return `
    <header class="detail__entete no-print">
      <p class="eyebrow">Réservation confirmée · ${reservation.reference}</p>
      <h1 id="titre-billet">${nombre > 1 ? "Vos billets, prêts" : "Votre billet, prêt"} à partir</h1>
      <p class="lead">${nombre} voyageur${nombre > 1 ? "s" : ""} · ${voyage.origineLieu.nom} → ${voyage.destinationLieu.nom} · ${dateLongueAvecAnnee(reservation.date)} · total ${total.eur} (${total.gbp})</p>
      <p class="muted">Réservé le ${dateHeure(reservation.creeLe)}. Cette réservation reste enregistrée dans ce navigateur uniquement ; rien n'a été envoyé.</p>
      <div class="billet__actions">
        <button class="btn btn--primary" type="button" id="imprimer">${icone("document")}Imprimer les billets</button>
        <a class="btn btn--secondary" href="voyage.html?${requeteVoyage(voyage.id, reservation.date)}">Voir le voyage</a>
        <button class="btn btn--ghost" type="button" id="annuler">Annuler cette réservation</button>
      </div>
    </header>
    <div class="billets">${reservation.voyageurs.map((_, i) => billetHtml(reservation, voyage, meta, i)).join("")}</div>

    <dialog class="modal" id="modale-annuler" aria-labelledby="modale-titre">
      <div class="modal__body">
        <h2 id="modale-titre" class="detail__h2">Annuler cette réservation ?</h2>
        <p>La réservation ${reservation.reference} sera supprimée de ce navigateur et les sièges seront de nouveau proposés. Cette action est définitive.</p>
      </div>
      <div class="modal__actions">
        <button class="btn btn--ghost" type="button" data-modal-close>Garder ma réservation</button>
        <button class="btn btn--primary" type="button" id="confirmer-annulation">Oui, annuler</button>
      </div>
    </dialog>`;
}

function listeReservations(donnees) {
  const toutes = listerReservations();
  if (!toutes.length) {
    return `<div class="empty">${icone("document")}<strong>Aucune réservation dans ce navigateur</strong>
      <span>Choisissez un voyage pour réserver votre premier billet.</span>
      <a class="btn btn--primary btn--sm" href="index.html#voyages">Voir les voyages</a></div>`;
  }
  const lignes = toutes
    .slice()
    .reverse()
    .map((r) => {
      const v = trouverVoyage(donnees, r.voyageId);
      const total = formatPrixDouble(r.totalEur, donnees.meta.tauxEurGbp);
      return `<li class="card"><div class="card__body liste__ligne">
          <div><strong>${v ? `${v.origineLieu.nom} → ${v.destinationLieu.nom}` : r.voyageId}</strong>
            <span class="muted">${dateLongueAvecAnnee(r.date)} · ${r.voyageurs.length} voyageur${r.voyageurs.length > 1 ? "s" : ""} · ${total.eur}</span>
            <span class="muted">Référence ${r.reference}</span></div>
          <a class="btn btn--secondary btn--sm" href="billet.html?ref=${encodeURIComponent(r.reference)}">Voir le billet</a>
        </div></li>`;
    })
    .join("");
  return `<header class="detail__entete"><p class="eyebrow">Ce navigateur</p><h1 id="titre-billet">Mes réservations</h1>
    <p class="lead">Les réservations de cette démonstration sont enregistrées ici, sur votre appareil, et nulle part ailleurs.</p></header>
    <ul class="liste">${lignes}</ul>`;
}

function erreurHtml(titre, message) {
  return `<div class="empty" role="alert">${icone("recherche")}<strong>${titre}</strong><span>${message}</span>
    <a class="btn btn--primary btn--sm" href="index.html#voyages">Voir les voyages</a></div>`;
}

async function demarrer() {
  const racine = qs("#billet");
  const ref = new URLSearchParams(location.search).get("ref");
  let donnees;
  try {
    donnees = await chargerDonnees();
  } catch (erreur) {
    racine.innerHTML = erreurHtml("Le billet ne peut pas être affiché pour le moment", erreur.message);
    return;
  }
  racine.removeAttribute("aria-busy");

  if (ref === null) {
    document.title = "Mes réservations · La Traversée";
    racine.innerHTML = listeReservations(donnees);
    return;
  }
  const reservation = lireReservation(ref);
  const voyage = reservation && trouverVoyage(donnees, reservation.voyageId);
  if (!reservation || !voyage) {
    document.title = "Billet introuvable · La Traversée";
    racine.innerHTML = erreurHtml("Cette réservation est introuvable", "Elle n'existe pas dans ce navigateur : les réservations ne sont conservées que sur l'appareil où elles ont été faites.");
    return;
  }

  document.title = `Billet ${reservation.reference} · La Traversée`;
  racine.innerHTML = pageBillets(reservation, voyage, donnees);
  const modale = qs("#modale-annuler");
  qs("#imprimer").addEventListener("click", () => window.print());
  qs("#annuler").addEventListener("click", () => openModal(modale));
  qsa("[data-modal-close]", modale).forEach((b) => b.addEventListener("click", () => closeModal(modale)));
  modale.addEventListener("click", (e) => { if (e.target === modale) closeModal(modale); });
  qs("#confirmer-annulation").addEventListener("click", () => {
    supprimerReservation(reservation.reference);
    closeModal(modale);
    racine.innerHTML = `<div class="empty" role="status">${icone("frontiere")}<strong>Réservation ${reservation.reference} annulée</strong>
      <span>Elle a été supprimée de ce navigateur.</span>
      <a class="btn btn--primary btn--sm" href="index.html#voyages">Voir les voyages</a></div>`;
    document.title = "Réservation annulée · La Traversée";
  });
  qsa(".billet").forEach((billet) => {
    const barres = qs(".barres", billet);
    const code = qs(".billet__code", billet);
    const legende = legendeCode(voyage);
    if (!barres || !code || !legende) return;
    const normal = code.textContent;
    const montrer = (oui) => { code.textContent = oui ? legende : normal; };
    barres.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") montrer(true); });
    barres.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch" && document.activeElement !== barres) montrer(false); });
    barres.addEventListener("focus", () => montrer(true));
    barres.addEventListener("blur", () => montrer(false));
    barres.addEventListener("click", () => { barres.focus(); montrer(true); });
    document.addEventListener("pointerdown", (e) => { if (!barres.contains(e.target)) montrer(false); });
  });
  initReveal();
}

if (qs("#billet")) demarrer();
