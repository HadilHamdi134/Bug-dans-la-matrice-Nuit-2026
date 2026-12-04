/* La Traversée — page « Espace détente » : interface du jeu du ferry (canvas), du quiz et des scores.
   Les règles vivent dans jeu-ferry.js et quiz.js ; ici, seulement l'affichage et les commandes. */
import { qs, qsa, openModal, closeModal } from "./main.js";
import { chargerDonnees } from "./data.js";
import { creerPartie, avancer, scoreEntier, LARGEUR, HAUTEUR, FERRY } from "./jeu-ferry.js";
import { construireQuestions, messageFinal, SECONDES_PAR_QUESTION } from "./quiz.js";
import { lireScores, enregistrerScore, effacerScores } from "./scores.js";

const QUIZ_URL = new URL("../data/quiz.json", import.meta.url);
const REDUIT = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ============================ Scores ============================ */
const dateCourte = (iso) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

function afficherScores() {
  const scores = lireScores();
  const vide = '<li class="muted">Aucun score pour le moment.</li>';
  qs("#scores-ferry").innerHTML = scores.ferry.length
    ? scores.ferry.map((s) => `<li><strong>${s.score}</strong> points<span class="muted"> · ${dateCourte(s.date)}${s.billets != null ? ` · ${s.billets} billet${s.billets > 1 ? "s" : ""}` : ""}</span></li>`).join("")
    : vide;
  qs("#scores-quiz").innerHTML = scores.quiz.length
    ? scores.quiz.map((s) => `<li><strong>${s.score} / ${s.total}</strong><span class="muted"> · ${dateCourte(s.date)}</span></li>`).join("")
    : vide;
}

/* ============================ Jeu du ferry ============================ */
function initFerry() {
  const canvas = qs("#ferry-canvas");
  const ctx = canvas.getContext("2d");
  const voile = qs("#ferry-voile");
  const bPause = qs("#ferry-pause");
  const calme = qs("#mode-calme");
  calme.checked = REDUIT;

  const echelle = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = LARGEUR * echelle;
  canvas.height = HAUTEUR * echelle;
  ctx.scale(echelle, echelle);

  let partie = null;
  let etat = "attente";                                  // attente | jeu | pause | fini
  let derniere = 0;
  let raf = null;
  const touches = new Set();
  let boutonDir = 0;
  let cible = null;

  const poser = (nouvelEtat) => {
    etat = nouvelEtat;
    canvas.dataset.etat = etat;
    bPause.disabled = etat !== "jeu" && etat !== "pause";
    bPause.textContent = etat === "pause" ? "Reprendre" : "Pause";
  };
  const annoncer = (texte) => { qs("#ferry-annonce").textContent = texte; };
  const palette = () => {
    const css = getComputedStyle(document.documentElement);
    const v = (nom, defaut) => css.getPropertyValue(nom).trim() || defaut;
    return { mer1: v("--hero-sea", "#2b6e9e"), mer2: v("--hero-sea-2", "#1f5a87"), mer3: v("--hero-sea-3", "#17466b"), ciel: v("--hero-sky-top", "#bfd9ea"), encre: v("--hero-ink", "#0e2a47") };
  };

  function dessiner() {
    const p = partie, c = palette();
    const fond = ctx.createLinearGradient(0, 0, 0, HAUTEUR);
    fond.addColorStop(0, c.mer1); fond.addColorStop(1, c.mer3);
    ctx.fillStyle = fond; ctx.fillRect(0, 0, LARGEUR, HAUTEUR);

    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2;
    const decalage = p ? (p.temps * 40) % 60 : 0;
    for (let y = -60 + decalage; y < HAUTEUR; y += 60) {
      ctx.beginPath();
      for (let x = 0; x <= LARGEUR; x += 12) ctx.lineTo(x, y + Math.sin((x + y) / 22) * 4);
      ctx.stroke();
    }
    if (!p) return;

    p.objets.forEach((o) => {
      if (o.type === "billet") {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.sin(p.temps * 3 + o.x) * 0.3);
        ctx.fillStyle = "#fbf6ec"; ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(-o.rayon, -o.rayon * 0.62, o.rayon * 2, o.rayon * 1.24, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#c8382e"; ctx.fillRect(-o.rayon * 0.15, -o.rayon * 0.62, o.rayon * 0.3, o.rayon * 1.24);
        ctx.restore();
      } else if (o.type === "bouee") {
        ctx.lineWidth = 6; ctx.strokeStyle = "#c8382e";
        ctx.beginPath(); ctx.arc(o.x, o.y, o.rayon - 3, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#fbf6ec"; ctx.setLineDash([8, 8]);
        ctx.beginPath(); ctx.arc(o.x, o.y, o.rayon - 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      } else {
        const L = o.rayon * 1.7, H = o.rayon * 0.95;
        ctx.save(); ctx.translate(o.x, o.y);
        ctx.fillStyle = "#334155"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-L, -H * 0.5); ctx.lineTo(L, -H * 0.5); ctx.lineTo(L * 0.8, H * 0.7); ctx.lineTo(-L * 0.8, H * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
        ["#c8382e", "#c9a227", "#2f7d6b"].forEach((couleur, i) => { ctx.fillStyle = couleur; ctx.fillRect(-L * 0.7 + i * L * 0.5, -H * 0.5 - H * 0.55, L * 0.45, H * 0.55); });
        ctx.restore();
      }
    });

    const clignote = p.immunite > 0 && !p.calme && Math.floor(p.temps * 10) % 2 === 0;
    if (!clignote) {
      const { x } = p.ferry, y = FERRY.y, w = FERRY.largeur, h = FERRY.hauteur;
      ctx.save(); ctx.translate(x, y + Math.sin(p.temps * 4) * (p.calme ? 0 : 1.5));
      ctx.fillStyle = "#c8382e"; ctx.strokeStyle = c.encre; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-w / 2, -2); ctx.lineTo(w / 2, -2); ctx.lineTo(w / 2 - 9, h / 2); ctx.lineTo(-w / 2 + 9, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fbf6ec"; ctx.fillRect(-w / 3, -h / 2 - 2, w * 0.62, h / 2); ctx.strokeRect(-w / 3, -h / 2 - 2, w * 0.62, h / 2);
      ctx.fillStyle = c.mer3; for (let i = 0; i < 4; i++) ctx.fillRect(-w / 3 + 5 + i * 12, -h / 2 + 3, 7, 6);
      ctx.fillStyle = "#c8382e"; ctx.fillRect(-5, -h / 2 - 15, 10, 14); ctx.strokeRect(-5, -h / 2 - 15, 10, 14);
      ctx.fillStyle = "#c9a227"; ctx.fillRect(-5, -h / 2 - 11, 10, 3);
      ctx.restore();
    }
  }

  function majHud() {
    const p = partie;
    qs("#f-score").textContent = String(scoreEntier(p));
    qs("#f-billets").textContent = String(p.billets);
    qs("#f-vies").textContent = "♥".repeat(Math.max(0, p.vies)) + "♡".repeat(Math.max(0, 3 - p.vies));
    canvas.dataset.vies = String(p.vies);
    canvas.dataset.score = String(scoreEntier(p));
    canvas.dataset.ferryX = String(Math.round(p.ferry.x));
  }

  function evenements() {
    partie.evenements.splice(0).forEach((e) => {
      if (e === "choc") annoncer(`Choc ! Il vous reste ${partie.vies} vie${partie.vies > 1 ? "s" : ""}.`);
      if (e === "billet") annoncer(`Billet ramassé. ${scoreEntier(partie)} points.`);
      if (e === "fin") terminer();
    });
  }

  function terminer() {
    poser("fini");
    const score = scoreEntier(partie);
    const { meilleur } = enregistrerScore("ferry", score, { billets: partie.billets });
    afficherScores();
    qs("#ferry-titre").textContent = meilleur ? "Nouveau record !" : "Traversée terminée";
    qs("#ferry-detail").textContent = `Score : ${score} points, ${partie.billets} billet${partie.billets > 1 ? "s" : ""}.`;
    qs("#ferry-jouer").textContent = "Rejouer";
    voile.hidden = false;
    annoncer(`Partie terminée. Score : ${score} points.`);
    qs("#ferry-jouer").focus();
  }

  function boucle(maintenant) {
    if (etat !== "jeu") { raf = null; return; }
    const dt = Math.min(0.05, (maintenant - derniere) / 1000);
    derniere = maintenant;
    const dir = (touches.has("droite") ? 1 : 0) - (touches.has("gauche") ? 1 : 0) + boutonDir;
    avancer(partie, dt, { dir: Math.sign(dir), cible });
    majHud(); dessiner(); evenements();
    if (etat === "jeu") raf = requestAnimationFrame(boucle);
  }
  const lancerBoucle = () => { derniere = performance.now(); if (!raf) raf = requestAnimationFrame(boucle); };

  function demarrer() {
    partie = creerPartie((Date.now() % 100000) + 1, { calme: calme.checked });
    cible = null;
    voile.hidden = true;
    poser("jeu");
    annoncer("C'est parti ! Trois vies.");
    majHud(); dessiner(); lancerBoucle();
    canvas.focus({ preventScroll: true });
  }
  const basculerPause = () => {
    if (etat === "jeu") { poser("pause"); annoncer("Jeu en pause."); }
    else if (etat === "pause") { poser("jeu"); annoncer("Reprise."); lancerBoucle(); }
  };

  qs("#ferry-jouer").addEventListener("click", demarrer);
  bPause.addEventListener("click", basculerPause);
  calme.addEventListener("change", () => { if (partie) partie.calme = calme.checked; });

  const touche = (e) => ({ ArrowLeft: "gauche", a: "gauche", A: "gauche", q: "gauche", ArrowRight: "droite", d: "droite", D: "droite" })[e.key];
  window.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, select, textarea")) return;
    if ((e.key === "p" || e.key === "P") && (etat === "jeu" || etat === "pause")) { basculerPause(); return; }
    const t = touche(e);
    if (t && (etat === "jeu")) { touches.add(t); e.preventDefault(); }
  });
  window.addEventListener("keyup", (e) => { const t = touche(e); if (t) touches.delete(t); });
  window.addEventListener("blur", () => { touches.clear(); if (etat === "jeu") basculerPause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && etat === "jeu") basculerPause(); });

  /* Boutons maintenus et glisser sur la scène */
  const maintenir = (bouton, dir) => {
    bouton.addEventListener("pointerdown", (e) => { boutonDir = dir; bouton.setPointerCapture(e.pointerId); });
    const relacher = () => { if (boutonDir === dir) boutonDir = 0; };
    bouton.addEventListener("pointerup", relacher);
    bouton.addEventListener("pointercancel", relacher);
    bouton.addEventListener("lostpointercapture", relacher);
    bouton.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { boutonDir = dir; e.preventDefault(); } });
    bouton.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") relacher(); });
  };
  maintenir(qs("#ferry-gauche"), -1);
  maintenir(qs("#ferry-droite"), 1);

  const versX = (e) => ((e.clientX - canvas.getBoundingClientRect().left) / canvas.getBoundingClientRect().width) * LARGEUR;
  canvas.addEventListener("pointerdown", (e) => { cible = versX(e); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") cible = versX(e); });
  const fin = () => { cible = null; };
  canvas.addEventListener("pointerup", fin);
  canvas.addEventListener("pointercancel", fin);
  canvas.setAttribute("tabindex", "0");

  dessiner();
}

/* ============================ Quiz ============================ */
function initQuiz() {
  const zone = qs("#quiz-zone");
  let questions = [];
  let index = 0;
  let score = 0;
  let donnees = null;
  let quizJson = null;
  let avecMinuteur = true;
  let minuteur = null;
  const arreterMinuteur = () => { clearInterval(minuteur); minuteur = null; };

  const corps = (html) => { zone.innerHTML = `<div class="card__body">${html}</div>`; };

  async function charger() {
    if (donnees && quizJson) return true;
    try {
      [donnees, quizJson] = await Promise.all([chargerDonnees(), fetch(QUIZ_URL).then((r) => { if (!r.ok) throw new Error(`Réponse ${r.status}`); return r.json(); })]);
      return true;
    } catch (erreur) {
      corps(`<p role="alert"><strong>Le quiz ne peut pas démarrer.</strong> Impossible de charger les questions (${erreur.message}).</p>
        <button class="btn btn--primary" type="button" id="quiz-start">Réessayer</button>`);
      qs("#quiz-start").addEventListener("click", demarrer);
      return false;
    }
  }

  function afficherQuestion() {
    const q = questions[index];
    corps(`
      <p class="quiz__progres" id="quiz-progres">Question ${index + 1} sur ${questions.length}</p>
      <div class="meter"><div class="meter__bar" role="presentation"><div class="meter__fill" style="--fill:${(index / questions.length) * 100}%"></div></div></div>
      ${avecMinuteur ? `<div class="quiz__minuteur" id="quiz-minuteur" role="timer" aria-label="Temps restant pour répondre"><div class="meter__bar" role="presentation"><div class="meter__fill quiz__barre" id="quiz-barre" style="--fill:100%"></div></div><span id="quiz-temps">${SECONDES_PAR_QUESTION} s</span></div>` : ""}
      <form id="quiz-form" novalidate>
        <fieldset class="quiz__fieldset">
          <legend id="quiz-legende" tabindex="-1">${q.texte}</legend>
          ${q.choix.map((c, i) => `<label class="quiz__choix"><input type="radio" name="reponse" value="${i}"><span>${c}</span></label>`).join("")}
        </fieldset>
        <p class="field__error quiz__erreur" id="quiz-erreur" role="alert">Choisissez une réponse.</p>
        <div class="quiz__actions"><button class="btn btn--primary" type="submit" id="quiz-valider">Valider</button></div>
        <div class="quiz__retour" id="quiz-retour" role="status" aria-live="polite"></div>
      </form>`);
    qs("#quiz-legende").focus();
    qs("#quiz-form").addEventListener("submit", (e) => { e.preventDefault(); valider(q); });
    arreterMinuteur();
    if (avecMinuteur) {
      const debut = performance.now();
      minuteur = setInterval(() => {
        const restant = SECONDES_PAR_QUESTION - (performance.now() - debut) / 1000;
        if (restant <= 0) { valider(q, true); return; }
        qs("#quiz-barre").style.setProperty("--fill", `${(restant / SECONDES_PAR_QUESTION) * 100}%`);
        qs("#quiz-temps").textContent = `${Math.ceil(restant)} s`;
        qs("#quiz-minuteur").dataset.urgent = String(restant <= 5);
      }, 200);
    }
  }

  function valider(q, tempsEcoule = false) {
    const choisie = qs("input[name=reponse]:checked", zone);
    if (!choisie && !tempsEcoule) { qs("#quiz-erreur").style.display = "block"; return; }
    arreterMinuteur();
    qs("#quiz-erreur").style.display = "none";
    const reponse = choisie ? Number(choisie.value) : -1;
    const juste = reponse === q.bonne;
    if (juste) score += 1;
    qsa("input[name=reponse]", zone).forEach((i) => { i.disabled = true; });
    qsa(".quiz__choix", zone).forEach((l, i) => {
      if (i === q.bonne) l.classList.add("quiz__choix--juste");
      else if (i === reponse) l.classList.add("quiz__choix--faux");
    });
    qs("#quiz-retour").innerHTML = `<p class="quiz__verdict quiz__verdict--${juste ? "juste" : "faux"}"><strong>${juste ? "✓ Bonne réponse" : choisie ? "✗ Ce n'est pas la bonne réponse" : "⏱ Temps écoulé"}</strong> ${juste ? "" : `La bonne réponse était : ${q.choix[q.bonne]}.`}</p><p>${q.explication}</p>`;
    const dernier = index === questions.length - 1;
    const bouton = qs("#quiz-valider");
    bouton.textContent = dernier ? "Voir mon score" : "Question suivante";
    bouton.type = "button";
    bouton.addEventListener("click", () => { if (dernier) fin(); else { index += 1; afficherQuestion(); } });
    bouton.focus();
  }

  function fin() {
    arreterMinuteur();
    const total = questions.length;
    const { meilleur } = enregistrerScore("quiz", score, { total });
    afficherScores();
    corps(`<h3 class="quiz__final" tabindex="-1" id="quiz-final">${score} / ${total}</h3>
      <p>${messageFinal(score, total)}${meilleur ? " <strong>C'est votre meilleur score.</strong>" : ""}</p>
      <button class="btn btn--primary" type="button" id="quiz-start">Rejouer</button>`);
    qs("#quiz-final").focus();
    qs("#quiz-start").addEventListener("click", demarrer);
  }

  async function demarrer() {
    if (!(await charger())) return;
    avecMinuteur = !qs("#quiz-sans-limite")?.checked;
    questions = construireQuestions(donnees, quizJson);
    index = 0; score = 0;
    afficherQuestion();
  }
  if (REDUIT && qs("#quiz-sans-limite")) qs("#quiz-sans-limite").checked = true;
  qs("#quiz-start").addEventListener("click", demarrer);
}

/* ============================ Démarrage ============================ */
afficherScores();
initFerry();
initQuiz();
const modale = qs("#modale-scores");
qs("#scores-effacer").addEventListener("click", () => openModal(modale));
qsa("[data-modal-close]", modale).forEach((b) => b.addEventListener("click", () => closeModal(modale)));
modale.addEventListener("click", (e) => { if (e.target === modale) closeModal(modale); });
qs("#scores-confirmer").addEventListener("click", () => { effacerScores(); afficherScores(); closeModal(modale); });
