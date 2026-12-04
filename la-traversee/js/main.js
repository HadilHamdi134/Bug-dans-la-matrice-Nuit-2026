/* La Traversée — socle commun : stockage sûr, en-tête / pied de page, thème jour/nuit,
   apparitions au défilement, modales. Chargé par toutes les pages. */

import "./anomalies.js";

const THEME_KEY = "traversee.theme";

/* ---------- Utilitaires DOM ---------- */
export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- Stockage local, avec repli en mémoire si localStorage est indisponible ---------- */
export const storage = (() => {
  const memory = new Map();
  let available = true;

  try {
    const probe = "__traversee_probe__";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
  } catch {
    available = false;
  }

  return {
    get(key, fallback = null) {
      if (!available) return memory.has(key) ? memory.get(key) : fallback;
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      if (available) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return;
        } catch {
          available = false;
        }
      }
      memory.set(key, value);
    },
    remove(key) {
      memory.delete(key);
      if (!available) return;
      try {
        localStorage.removeItem(key);
      } catch {
        /* rien à faire : la clé n'existe plus en mémoire */
      }
    },
  };
})();

/* ---------- En-tête et pied de page communs ----------
   Chaque page contient <div id="site-header"></div> et <div id="site-footer"></div>. */
const NAVIGATION = [
  { href: "index.html#voyages", libelle: "Voyages", page: "accueil" },
  { href: "jeux.html", libelle: "Jeux", page: "jeux" },
];

function htmlEntete(pageCourante) {
  const liens = NAVIGATION.map(
    ({ href, libelle, page }) =>
      `<li><a class="site-nav__lien" href="${href}"${page === pageCourante ? ' aria-current="page"' : ""}>${libelle}</a></li>`
  ).join("");

  return `
    <a class="skip-link" href="#contenu">Aller au contenu</a>
    <header class="site-header">
      <div class="container site-header__inner">
        <a class="brand" href="index.html"><img src="assets/logo.svg" alt="" width="36" height="36"><span>La Traversée</span></a>
        <nav class="site-nav" aria-label="Navigation principale"><ul>${liens}</ul></nav>
        <span class="hors-ligne" data-hors-ligne role="status" hidden><span class="hors-ligne__point" aria-hidden="true"></span><span class="hors-ligne__texte">Hors ligne</span></span>
        <button class="btn btn--secondary btn--sm btn--loupe" type="button" data-loupe aria-pressed="false" aria-label="Loupe d'inspecteur" title="Remarquez-vous quelque chose ?">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        </button>
        <button class="btn btn--secondary btn--sm" type="button" data-theme-toggle aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
          <span data-theme-label>Mode nuit</span>
        </button>
      </div>
    </header>`;
}

function htmlPied() {
  return `
    <footer class="site-footer">
      <div class="container footer__grid">
        <section aria-labelledby="pied-agence">
          <h2 class="footer__titre" id="pied-agence">La Traversée</h2>
          <p>Tous les trajets entre Paris et l'Angleterre : train sous la Manche, ferry, autocar, avion et formules combinées.</p>
        </section>
        <nav aria-labelledby="pied-liens">
          <h2 class="footer__titre" id="pied-liens">Liens</h2>
          <ul class="footer__liste">
            <li><a href="index.html#voyages">Tous les voyages</a></li>
            <li><a href="index.html#infos">Informations pratiques</a></li>
            <li><a href="jeux.html">Espace détente</a></li>
          </ul>
        </nav>
        <section aria-labelledby="pied-reseaux">
          <h2 class="footer__titre" id="pied-reseaux">Suivez-nous</h2>
          <ul class="footer__liste">
            <li>@latraversee.demo <span class="muted">(réseau fictif)</span></li>
            <li>@latraversee_voyages <span class="muted">(réseau fictif)</span></li>
          </ul>
        </section>
        <section aria-labelledby="pied-news">
          <h2 class="footer__titre" id="pied-news">Lettre d'information</h2>
          <form class="newsletter" novalidate>
            <div class="field" data-champ>
              <label for="news-email">Votre adresse e-mail</label>
              <input class="input" id="news-email" type="email" autocomplete="email" placeholder="prenom@exemple.fr" aria-describedby="news-erreur">
              <span class="field__error" id="news-erreur">Saisissez une adresse e-mail valide.</span>
            </div>
            <button class="btn btn--primary btn--sm" type="submit">S'abonner</button>
            <p class="newsletter__retour" role="status" aria-live="polite"></p>
          </form>
        </section>
      </div>
      <div class="container footer__bas">
        <p>Site de démonstration : aucune réservation réelle. Compagnies, marques et tarifs fictifs.</p>
      </div>
    </footer>`;
}

function initNewsletter() {
  const formulaire = qs(".newsletter");
  if (!formulaire) return;

  formulaire.addEventListener("submit", (event) => {
    event.preventDefault();
    const champ = qs("[data-champ]", formulaire);
    const saisie = qs("input", formulaire);
    const retour = qs(".newsletter__retour", formulaire);
    const valide = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(saisie.value.trim());

    champ.dataset.invalid = String(!valide);
    saisie.setAttribute("aria-invalid", String(!valide));
    retour.textContent = valide
      ? "Merci ! Dans cette démonstration, aucune adresse n'est enregistrée ni envoyée."
      : "";
    if (valide) formulaire.reset();
    else saisie.focus();
  });
}

export function initLayout() {
  const entete = qs("#site-header");
  const pied = qs("#site-footer");
  const page = document.body.dataset.page;
  if (entete) entete.innerHTML = htmlEntete(page);
  if (pied) {
    pied.innerHTML = htmlPied();
    initNewsletter();
  }
}

/* ---------- Thème « jour » / « nuit » ---------- */
function syncThemeToggles(theme) {
  const night = theme === "night";
  qsa("[data-theme-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", String(night));
    const label = qs("[data-theme-label]", button);
    if (label) label.textContent = night ? "Mode jour" : "Mode nuit";
  });
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  storage.set(THEME_KEY, theme);
  syncThemeToggles(theme);
}

export function initTheme() {
  const saved = storage.get(THEME_KEY);
  if (saved === "day" || saved === "night") document.documentElement.dataset.theme = saved;

  syncThemeToggles(document.documentElement.dataset.theme || "day");

  qsa("[data-theme-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "night" ? "day" : "night";
      applyTheme(next);
    });
  });
}

/* ---------- Apparition des éléments au défilement ----------
   Balayage au défilement plutôt qu'IntersectionObserver : un observateur ne signale que les
   franchissements de seuil, donc un saut d'ancre, la touche Fin ou une restauration de
   défilement laisseraient des blocs invisibles. Ici, tout ce qui est entré dans la fenêtre
   ou l'a dépassée est révélé. */
export function initReveal(root = document) {
  let pending = qsa(".reveal:not(.is-visible)", root);
  if (!pending.length) return;

  let scheduled = false;

  const sweep = () => {
    scheduled = false;
    const limit = window.innerHeight * 0.94;
    let order = 0;
    pending = pending.filter((el) => {
      if (el.getBoundingClientRect().top >= limit) return true;
      el.style.setProperty("--reveal-delay", `${Math.min(order++, 5) * 60}ms`);
      el.classList.add("is-visible");
      return false;
    });
    if (!pending.length) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    }
  };

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(sweep);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  sweep();
}

/* ---------- Modales (<dialog>) : [data-modal-open="id"] et [data-modal-close] ---------- */
export function openModal(dialog) {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

export function closeModal(dialog) {
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

export function initModals(root = document) {
  qsa("[data-modal-open]", root).forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const dialog = document.getElementById(trigger.dataset.modalOpen);
      if (dialog) openModal(dialog);
    });
  });

  qsa("dialog.modal", root).forEach((dialog) => {
    qsa("[data-modal-close]", dialog).forEach((button) =>
      button.addEventListener("click", () => closeModal(dialog))
    );
    // Un clic sur le fond (hors du contenu) ferme la modale.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeModal(dialog);
    });
  });
}

/* ---------- Mode hors ligne ---------- */
/** Affiche la pastille « Hors ligne » dans l'en-tête tant que le navigateur n'a plus de réseau. */
function initIndicateurReseau() {
  const pastille = qs("[data-hors-ligne]");
  if (!pastille) return;
  const maj = () => { pastille.hidden = navigator.onLine; };
  window.addEventListener("online", maj);
  window.addEventListener("offline", maj);
  maj();
}

/** Enregistre le service worker (sw.js) : après une première visite, le site fonctionne sans connexion.
 *  Sans effet (et sans erreur) si le navigateur ne le permet pas : fichier ouvert hors serveur, navigation privée… */
function initServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const enregistrer = () => { navigator.serviceWorker.register("sw.js").catch(() => {}); };
  if (document.readyState === "complete") enregistrer();
  else window.addEventListener("load", enregistrer, { once: true });
}

/* ---------- Démarrage ---------- */
function init() {
  initLayout();
  initIndicateurReseau();
  initServiceWorker();
  import("./investigation.js").then((m) => m.initEnquete()).catch(() => {});
  initTheme();
  initModals();
  document.documentElement.dataset.js = "ready";
  initReveal();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
