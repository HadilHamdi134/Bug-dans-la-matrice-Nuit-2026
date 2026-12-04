/* La Traversée — page « Carnet d'enquête » : fissures détectées, indices progressifs, révélation finale,
   réinitialisation. Les données de l'enquête sont conservées dans ce navigateur uniquement. */
import { qs, qsa, openModal, closeModal } from "./main.js";
import { trouvees, reparer, reinitialiser } from "./anomalies.js";
import { chargerFiches, lireEtat, modifierEtat } from "./investigation.js";
import { codeBarres } from "./billet.js";
import { icone } from "./icones.js";

const TOTAL = 8;
const DELAI_INDICE_MS = 3 * 60 * 1000;
const DELAI_REVELATION_MS = 3600;

const minutesSecondes = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const dateNotee = (ms) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" }).format(new Date(ms));

/* ============================ Carnet ============================ */
function htmlFissure(fiche, rang, etat) {
  if (trouvees().includes(fiche.code)) {
    const quand = etat.trouveLe[fiche.code];
    return `<li class="fissure fissure--trouvee" data-code="${fiche.code}">
        <p class="fissure__lieu">Fissure n° ${rang} · ${fiche.lieu}</p>
        <h3>${fiche.titre}</h3>
        <p class="fissure__poeme">${fiche.description}</p>
        ${quand ? `<p class="fissure__date">Notée le ${dateNotee(quand)}</p>` : ""}
      </li>`;
  }
  return `<li class="fissure fissure--inconnue" data-code="${fiche.code}">
      <p class="fissure__lieu">Fissure n° ${rang}</p>
      <h3>Non détectée</h3>
      <div class="fissure__indices" data-indices>${htmlIndices(fiche, etat)}</div>
    </li>`;
}

function htmlIndices(fiche, etat) {
  const demande = etat.indices[fiche.code];
  if (!demande) return `<button class="btn btn--secondary btn--sm" type="button" data-indice="${fiche.code}">Demander un indice</button>`;
  const ecoule = Date.now() - demande;
  const precis = ecoule >= DELAI_INDICE_MS
    ? `<p class="fissure__indice fissure__indice--precis"><strong>Indice précis</strong>${fiche.indicePrecis}</p>`
    : `<p class="fissure__attente" data-attente="${fiche.code}">Indice précis dans <span>${minutesSecondes(DELAI_INDICE_MS - ecoule)}</span></p>`;
  return `<p class="fissure__indice"><strong>Indice</strong>${fiche.indiceVague}</p>${precis}`;
}

function htmlCarnet(liste, etat) {
  const n = trouvees().length;
  const complet = n >= TOTAL;
  return `
    <header class="carnet__entete">
      <p class="eyebrow">Enquête</p>
      <h1 id="titre-carnet">Carnet d'enquête</h1>
      <p class="lead">Tout ce qui paraît bizarre n'est pas forcément faux. Ouvrez la loupe de l'en-tête, observez, puis cliquez sur ce qui vous semble anormal.</p>
      <div class="carnet__progres">
        <div class="meter">
          <div class="meter__label"><span>Fissures détectées</span><strong data-carnet-compte>${n} / ${TOTAL}</strong></div>
          <div class="meter__bar" role="presentation"><div class="meter__fill" style="--fill:${Math.round((n / TOTAL) * 100)}%"></div></div>
        </div>
      </div>
      ${complet ? `<p><a class="btn btn--primary" href="#revelation" data-revelation>${icone("recherche")}Voir la révélation</a></p>` : ""}
    </header>
    <ol class="carnet__liste" aria-label="Fissures">${liste.map((f, i) => htmlFissure(f, i + 1, etat)).join("")}</ol>
    <div class="carnet__options">
      <button class="btn btn--secondary btn--sm" type="button" data-carnet-son aria-pressed="${etat.son}">${etat.son ? "Son activé" : "Son coupé"}</button>
      <button class="btn btn--ghost btn--sm" type="button" data-reinitialiser>Réinitialiser l'enquête</button>
      <a class="btn btn--ghost btn--sm" href="index.html">Retour à l'accueil</a>
    </div>
    <p class="visually-hidden" role="status" aria-live="polite" data-carnet-annonce></p>
    <dialog class="modal" id="modale-reinit" aria-labelledby="modale-reinit-titre">
      <div class="modal__body">
        <h2 id="modale-reinit-titre">Réinitialiser l'enquête ?</h2>
        <p>Toutes les fissures détectées et les indices demandés seront effacés de ce navigateur, et le site retrouvera ses fissures. Vos réservations et vos scores ne sont pas touchés.</p>
      </div>
      <div class="modal__actions">
        <button class="btn btn--ghost" type="button" data-modal-close>Garder mon enquête</button>
        <button class="btn btn--primary" type="button" id="confirmer-reinit">Oui, réinitialiser</button>
      </div>
    </dialog>`;
}

function montrerCarnet(racine, liste) {
  ecoute?.abort();
  ecoute = new AbortController();
  const etat = lireEtat();
  document.title = "Carnet d'enquête · La Traversée";
  racine.innerHTML = htmlCarnet(liste, etat);
  racine.removeAttribute("aria-busy");
  const modale = qs("#modale-reinit", racine);

  racine.addEventListener("click", (e) => {
    const demande = e.target.closest("[data-indice]");
    if (demande) {
      const code = demande.dataset.indice;
      modifierEtat((s) => { s.indices[code] = Date.now(); });
      qs(`.fissure[data-code="${code}"] [data-indices]`, racine).innerHTML = htmlIndices(liste.find((f) => f.code === code), lireEtat());
      qs(`.fissure[data-code="${code}"] .fissure__indice`, racine)?.setAttribute("tabindex", "-1");
      qs(`.fissure[data-code="${code}"] .fissure__indice`, racine)?.focus();
    }
    if (e.target.closest("[data-carnet-son]")) {
      const s = modifierEtat((x) => { x.son = !x.son; });
      const b = qs("[data-carnet-son]", racine);
      b.setAttribute("aria-pressed", String(s.son));
      b.textContent = s.son ? "Son activé" : "Son coupé";
    }
    if (e.target.closest("[data-reinitialiser]")) openModal(modale);
    if (e.target.closest("[data-revelation]")) { e.preventDefault(); location.hash = "revelation"; }
  }, { signal: ecoute.signal });
  qsa("[data-modal-close]", modale).forEach((b) => b.addEventListener("click", () => closeModal(modale)));
  modale.addEventListener("click", (e) => { if (e.target === modale) closeModal(modale); });
  qs("#confirmer-reinit", racine).addEventListener("click", () => {
    reinitialiser();
    location.href = "carnet.html";
  });

  /* Les indices précis se débloquent seuls, 3 minutes après la demande d'indice. */
  const horloge = setInterval(() => {
    if (!qs("[data-carnet-compte]")) { clearInterval(horloge); return; }
    qsa("[data-attente]", racine).forEach((p) => {
      const code = p.dataset.attente;
      const reste = DELAI_INDICE_MS - (Date.now() - lireEtat().indices[code]);
      if (reste > 0) { qs("span", p).textContent = minutesSecondes(reste); return; }
      qs(`.fissure[data-code="${code}"] [data-indices]`, racine).innerHTML = htmlIndices(liste.find((f) => f.code === code), lireEtat());
      qs("[data-carnet-annonce]", racine).textContent = `Un indice précis est disponible pour la fissure n° ${liste.findIndex((f) => f.code === code) + 1}.`;
    });
  }, 1000);
}

/* ============================ Révélation finale ============================ */
const PARAGRAPHES = [
  "Le 14 novembre 1994, le premier jour où l'on pouvait rejoindre Londres en train sous la Manche, un voyageur a pris place dans la voiture 7, au siège 13.",
  "Il avait réservé un aller. Du retour, il n'existe qu'un billet que personne n'a jamais daté.",
  "Depuis, il signe « V. du 13 ». Son siège ne se libère pas, ses avis arrivent de demain, les horloges hésitent entre Paris et Londres et un compte à rebours s'arrête toujours à treize.",
  "Chaque fissure que vous avez remarquée était une façon de dire : je suis encore là.",
  "Vous les avez toutes vues. Alors il peut descendre.",
];

function htmlBilletRetour() {
  const code = "RETOUR-13-V13";
  return `
    <article class="billet" aria-label="Billet de retour du Voyageur du 13">
      <div class="billet__corps">
        <header class="billet__haut">
          <span class="billet__marque"><img src="assets/logo.svg" alt="" width="30" height="30">La Traversée</span>
          <span class="billet__classe">${icone("train")}Train · Retour</span>
        </header>
        <h3 class="billet__trajet">Londres <span aria-hidden="true">→</span><span class="visually-hidden">vers</span> Paris-Nord</h3>
        <dl class="billet__infos">
          <div><dt>Date</dt><dd class="billet__heure">Non datée</dd></div>
          <div><dt>Voiture</dt><dd class="billet__heure">7</dd></div>
          <div><dt>Siège</dt><dd class="billet__heure">13</dd></div>
          <div><dt>Voyage</dt><dd class="billet__heure">TRV-913</dd></div>
        </dl>
        <dl class="billet__infos billet__infos--bas">
          <div><dt>Voyageur</dt><dd class="billet__nom">V. du 13</dd></div>
          <div><dt>Aller</dt><dd>14/11/1994</dd></div>
        </dl>
        <p class="billet__services">Billet valable pour un seul voyage, dès que son titulaire le décidera.</p>
        <div class="billet__tampon" aria-hidden="true"><span>Retour</span><small>accepté</small></div>
      </div>
      <aside class="billet__talon" aria-label="Talon de contrôle">
        <p class="billet__ref"><span>Référence</span><strong>13</strong></p>
        <p class="billet__mini">V. du 13<br>Siège 13 · Voiture 7</p>
        ${codeBarres(code)}
        <p class="billet__code" aria-hidden="true">${code}</p>
      </aside>
    </article>`;
}

function montrerRevelation(racine) {
  ecoute?.abort();
  reparer();
  modifierEtat((s) => { s.revele = true; });
  document.title = "Le Voyageur du 13 · La Traversée";
  racine.innerHTML = `
    <section class="revelation" aria-labelledby="titre-revelation">
      <div class="revelation__brume" aria-hidden="true"></div>
      <svg class="revelation__ferry" viewBox="0 0 120 50" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2 30 12 46h96l10-16z"/><path fill="currentColor" d="M26 30V16h60v14zM44 16V6h22v10z"/></svg>
      <div class="revelation__texte">
        <h2 id="titre-revelation" class="revelation__etape" style="--i:0">Le Voyageur du 13</h2>
        ${PARAGRAPHES.map((t, i) => `<p class="revelation__etape" style="--i:${i + 1}">${t}</p>`).join("")}
      </div>
      <div class="revelation__billet" style="--i:6">${htmlBilletRetour()}</div>
      <div class="revelation__fin" style="--i:8">
        <p role="status">Le site se répare : les fissures se referment, une à une. Rien d'anormal… cette fois.</p>
        <div class="revelation__actions">
          <a class="btn btn--primary" href="index.html">Retour à l'accueil</a>
          <a class="btn btn--secondary" href="carnet.html" data-vers-carnet>Revoir le carnet</a>
          <button class="btn btn--ghost" type="button" data-reinitialiser>Réinitialiser l'enquête</button>
        </div>
      </div>
    </section>
    <dialog class="modal" id="modale-reinit" aria-labelledby="modale-reinit-titre">
      <div class="modal__body">
        <h2 id="modale-reinit-titre">Réinitialiser l'enquête ?</h2>
        <p>Toutes les fissures détectées seront effacées de ce navigateur et le site retrouvera ses fissures.</p>
      </div>
      <div class="modal__actions">
        <button class="btn btn--ghost" type="button" data-modal-close>Annuler</button>
        <button class="btn btn--primary" type="button" id="confirmer-reinit">Oui, réinitialiser</button>
      </div>
    </dialog>`;
  racine.removeAttribute("aria-busy");
  const modale = qs("#modale-reinit", racine);
  qs("[data-reinitialiser]", racine).addEventListener("click", () => openModal(modale));
  qsa("[data-modal-close]", modale).forEach((b) => b.addEventListener("click", () => closeModal(modale)));
  modale.addEventListener("click", (e) => { if (e.target === modale) closeModal(modale); });
  qs("#confirmer-reinit", racine).addEventListener("click", () => { reinitialiser(); location.href = "carnet.html"; });
  qs("[data-vers-carnet]", racine).addEventListener("click", (e) => { e.preventDefault(); history.replaceState(null, "", "carnet.html"); afficher(); });
  window.scrollTo({ top: 0 });
}

/* ============================ Démarrage ============================ */
let racine, fichesCarnet, ecoute = null;

function afficher() {
  const complet = trouvees().length >= TOTAL;
  if (complet && location.hash === "#revelation") montrerRevelation(racine);
  else montrerCarnet(racine, fichesCarnet);
}

async function demarrer() {
  racine = qs("#carnet");
  try {
    fichesCarnet = await chargerFiches();
  } catch (erreur) {
    racine.innerHTML = `<div class="empty" role="alert">${icone("recherche")}<strong>Le carnet n'est pas disponible pour le moment</strong><span>${erreur.message}</span>
      <button class="btn btn--primary btn--sm" type="button" onclick="location.reload()">Réessayer</button></div>`;
    return;
  }
  afficher();
  window.addEventListener("hashchange", afficher);
  window.addEventListener("traversee:revelation", () => setTimeout(() => { location.hash = "revelation"; afficher(); }, DELAI_REVELATION_MS));
}

if (qs("#carnet")) demarrer();
