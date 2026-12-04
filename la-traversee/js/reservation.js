/* La Traversée — page « Réservation » : voyageurs, classe, plan des sièges, coordonnées validées,
   récapitulatif animé. À la confirmation, la réservation est enregistrée dans le navigateur
   (localStorage) puis le billet s'affiche. Rien n'est envoyé nulle part. */
import { qs, qsa, initReveal } from "./main.js";
import { chargerDonnees, trouverVoyage, formatDuree, formatPrixDouble } from "./data.js";
import { icone } from "./icones.js";
import { planSieges, prixReservation } from "./sieges.js";
import { enregistrerReservation, genererReference, siegesReserves } from "./reservations.js";
import { valider } from "./validation.js";
import { noteSiege } from "./anomalies.js";
import { lireParametres, dateLongueAvecAnnee, libelleMode, requeteVoyage } from "./partage.js";

const MAX_VOYAGEURS = 6;
const REDUIT = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ============================ Page ============================ */
function etatInitial(voyage) {
  return { nombre: 1, classe: voyage.classes[0], sieges: [] };
}

function champHtml(id, libelle, { type = "text", autocomplete = "", requis = true, aide = "" } = {}) {
  return `<div class="field" data-champ>
      <label for="${id}">${libelle}${requis ? "" : ' <span class="muted">(facultatif)</span>'}</label>
      <input class="input" id="${id}" name="${id}" type="${type}" ${autocomplete ? `autocomplete="${autocomplete}"` : ""} ${requis ? "required" : ""} aria-describedby="${id}-erreur">
      ${aide ? `<span class="field__aide muted">${aide}</span>` : ""}
      <span class="field__error" id="${id}-erreur"></span>
    </div>`;
}

function pageHtml(voyage, donnees, date, plan) {
  const { meta } = donnees;
  const maxVoyageurs = Math.min(MAX_VOYAGEURS, plan.libres);
  const classes = meta.classes.filter((c) => voyage.classes.includes(c.id));
  const lendemain = voyage.arrivee.jourPlus > 0 ? " le lendemain" : "";
  const dejaReserves = voyage.capacite - voyage.placesRestantes;

  const radios = classes
    .map((c, i) => {
      const prix = formatPrixDouble(prixReservation(voyage, c.id, 1, meta).unitaireEur, meta.tauxEurGbp);
      return `<label class="choix">
          <input type="radio" name="classe" value="${c.id}" ${i === 0 ? "checked" : ""}>
          <span class="choix__carte"><strong>${c.nom}</strong><span>${prix.eur}</span><small>${prix.gbp}</small></span>
        </label>`;
    })
    .join("");

  return `
    <header class="detail__entete">
      <p class="eyebrow">Réservation · ${libelleMode(voyage, meta)} · ${voyage.id}</p>
      <h1 id="titre-resa">${voyage.origineLieu.nom} → ${voyage.destinationLieu.nom}</h1>
      <p class="lead">${dateLongueAvecAnnee(date)} · départ ${voyage.depart.heure} (${meta.fuseaux[voyage.depart.fuseau].libelle}) · arrivée ${voyage.arrivee.heure}${lendemain} (${meta.fuseaux[voyage.arrivee.fuseau].libelle}) · ${formatDuree(voyage.dureeMin)}</p>
    </header>

    <ol class="etapes" aria-label="Progression de la réservation">
      <li data-etape="voyageurs" data-fait="true"><span>1</span>Voyageurs</li>
      <li data-etape="sieges" data-fait="false"><span>2</span>Sièges</li>
      <li data-etape="coordonnees" data-fait="false"><span>3</span>Coordonnées</li>
    </ol>

    <div class="resa__grille">
      <form id="form-resa" class="resa__form" novalidate autocomplete="on">
        <div class="resa__erreurs card" id="resume-erreurs" role="alert" tabindex="-1" hidden></div>

        <fieldset class="card resa__bloc">
          <legend>1. Voyageurs et classe</legend>
          <div class="field">
            <span class="field__label" id="lbl-nombre">Nombre de voyageurs</span>
            <div class="compteur" role="group" aria-labelledby="lbl-nombre">
              <button class="btn btn--secondary btn--sm" type="button" data-moins aria-label="Retirer un voyageur">−</button>
              <output id="nombre" aria-live="polite">1</output>
              <button class="btn btn--secondary btn--sm" type="button" data-plus aria-label="Ajouter un voyageur">+</button>
              <span class="muted">${maxVoyageurs} maximum pour ce départ</span>
            </div>
          </div>
          <fieldset class="choix__groupe">
            <legend>Classe</legend>
            <div class="choix__liste">${radios}</div>
          </fieldset>
        </fieldset>

        <fieldset class="card resa__bloc" id="sec-sieges">
          <legend>2. Vos sièges</legend>
          <p class="muted" id="sieges-aide">Choisissez <strong id="sieges-cible">1 siège</strong> sur le plan : ${plan.libelle}${plan.partiel ? " (une partie du véhicule)" : ""}. Il reste <strong>${plan.libres}</strong> place${plan.libres > 1 ? "s" : ""} libre${plan.libres > 1 ? "s" : ""} sur ce plan, ${voyage.placesRestantes} au total sur le voyage (${dejaReserves} passager${dejaReserves > 1 ? "s" : ""} réservé${dejaReserves > 1 ? "s" : ""}).</p>
          <ul class="plan__legende" aria-hidden="true">
            <li><span class="siege siege--demo"></span>Libre</li>
            <li><span class="siege siege--demo siege--choisi">✓</span>Votre choix</li>
            <li><span class="siege siege--demo siege--pris">×</span>Occupé</li>
          </ul>
          <div class="plan" id="plan" role="group" aria-labelledby="sieges-aide" style="--colonnes:${plan.colonnes}"></div>
          <p class="plan__retour muted" id="sieges-retour" role="status" aria-live="polite"></p>
          <button class="btn btn--ghost btn--sm" type="button" id="auto-sieges">Choisir pour moi</button>
        </fieldset>

        <fieldset class="card resa__bloc">
          <legend>3. Coordonnées</legend>
          <div id="voyageurs"></div>
          <div class="resa__duo">
            ${champHtml("email", "Adresse e-mail", { type: "email", autocomplete: "email", aide: "Le billet y serait envoyé : dans cette démonstration, rien n'est envoyé." })}
            ${champHtml("telephone", "Téléphone", { type: "tel", autocomplete: "tel", requis: false })}
          </div>
          <div class="field" data-champ>
            <label class="case"><input type="checkbox" id="conditions" required aria-describedby="conditions-erreur"> J'ai pris connaissance des conditions d'échange et de remboursement de ce voyage.</label>
            <span class="field__error" id="conditions-erreur">Cochez cette case pour continuer.</span>
          </div>
        </fieldset>
        <button class="btn btn--primary" type="submit" id="confirmer">Confirmer la réservation</button>
      </form>

      <aside class="recap card" aria-labelledby="titre-recap">
        <div class="card__body">
          <h2 id="titre-recap" class="detail__h2">Récapitulatif</h2>
          <p class="recap__trajet"><strong>${voyage.origineLieu.nom} → ${voyage.destinationLieu.nom}</strong><span>${dateLongueAvecAnnee(date)}</span></p>
          <dl class="recap__lignes">
            <div><dt>Classe</dt><dd id="r-classe"></dd></div>
            <div><dt>Voyageurs</dt><dd id="r-detail"></dd></div>
            <div><dt>Sièges</dt><dd id="r-sieges"></dd></div>
          </dl>
          <div class="recap__total">
            <span>Total</span>
            <span class="recap__montant" aria-hidden="true"><strong id="r-total-eur"></strong><small id="r-total-gbp"></small></span>
            <span class="visually-hidden" id="r-total-texte" role="status" aria-live="polite"></span>
          </div>
          <p class="muted recap__mention">${icone("frontiere")}Démonstration : aucun paiement, aucune réservation réelle.</p>
        </div>
      </aside>
    </div>`;
}

function siegeHtml(s) {
  const cote = s.fenetre ? ", côté fenêtre" : "";
  return `<button class="siege${s.libre ? "" : " siege--pris"}" type="button" data-siege="${s.id}" role="checkbox" aria-checked="false"${s.libre ? "" : ' aria-disabled="true"'} aria-label="Siège ${s.id}${cote}, ${s.libre ? "libre" : noteSiege(s.id).toLowerCase()}" title="${s.libre ? "Libre" : noteSiege(s.id)}" tabindex="-1">${s.libre ? s.id : "×"}</button>`;
}

function dessinerPlan(plan) {
  const cont = qs("#plan");
  const lignes = [];
  for (let r = 1; r <= plan.rangs; r++) {
    const siegesRang = plan.sieges.filter((s) => s.rang === r);
    const cellules = siegesRang
      .map((s, i) => siegeHtml(s) + (i === plan.couloirApres ? '<span class="plan__couloir" aria-hidden="true"></span>' : ""))
      .join("");
    lignes.push(`<div class="plan__rang" role="presentation"><span class="plan__num" aria-hidden="true">${r}</span>${cellules}</div>`);
  }
  cont.innerHTML = lignes.join("");
}

export async function demarrer() {
  const racine = qs("#reservation");
  const { id, date } = lireParametres();
  let donnees;
  try {
    donnees = await chargerDonnees();
  } catch (erreur) {
    racine.innerHTML = erreurHtml("La réservation n'est pas disponible pour le moment", erreur.message);
    return;
  }
  const voyage = trouverVoyage(donnees, id);
  if (!voyage) {
    document.title = "Voyage introuvable · La Traversée";
    racine.innerHTML = erreurHtml("Ce voyage n'existe pas", "Le lien est peut-être incomplet. Choisissez un voyage dans la liste.");
    return;
  }
  const { meta } = donnees;
  const plan = planSieges(voyage, date, siegesReserves(voyage.id, date));
  if (plan.libres === 0) {
    racine.innerHTML = erreurHtml("Ce départ est complet", "Il n'y a plus de place disponible pour ce voyage.");
    return;
  }

  document.title = `Réserver ${voyage.origineLieu.nom} → ${voyage.destinationLieu.nom} · La Traversée`;
  qs("#retour").href = `voyage.html?${requeteVoyage(voyage.id, date)}`;
  qs("#retour").textContent = "← Retour au détail du voyage";
  racine.innerHTML = pageHtml(voyage, donnees, date, plan);
  racine.removeAttribute("aria-busy");
  dessinerPlan(plan);

  const etat = etatInitial(voyage);
  const maxVoyageurs = Math.min(MAX_VOYAGEURS, plan.libres);
  const parId = new Map(plan.sieges.map((s) => [s.id, s]));
  const bouton = (idSiege) => qs(`[data-siege="${idSiege}"]`);
  const form = qs("#form-resa");

  /* ---------- Récapitulatif animé ---------- */
  let totalAffiche = null;
  let anim = null;
  const ecrireTotal = (eur) => {
    const p = formatPrixDouble(eur, voyage.tauxApplique);
    qs("#r-total-eur").textContent = p.eur;
    qs("#r-total-gbp").textContent = p.gbp;
  };
  const animerTotal = (cible) => {
    cancelAnimationFrame(anim);
    const depart = totalAffiche ?? cible;
    totalAffiche = cible;
    const texte = formatPrixDouble(cible, voyage.tauxApplique);
    qs("#r-total-texte").textContent = `Total : ${texte.eur}, soit ${texte.gbp}`;
    if (REDUIT || depart === cible) { ecrireTotal(cible); return; }
    const debut = performance.now();
    const DUREE = 450;
    const pas = (maintenant) => {
      const t = Math.min(1, (maintenant - debut) / DUREE);
      const eased = 1 - Math.pow(1 - t, 3);
      ecrireTotal(Math.round(depart + (cible - depart) * eased));
      if (t < 1) anim = requestAnimationFrame(pas);
    };
    anim = requestAnimationFrame(pas);
    qs(".recap__montant").classList.remove("recap__montant--pulse");
    void qs(".recap__montant").offsetWidth;
    qs(".recap__montant").classList.add("recap__montant--pulse");
  };

  const majRecap = () => {
    const prix = prixReservation(voyage, etat.classe, etat.nombre, meta);
    const unite = formatPrixDouble(prix.unitaireEur, prix.tauxAffiche);
    const classe = meta.classes.find((c) => c.id === etat.classe);
    qs("#r-classe").textContent = classe.nom;
    qs("#r-detail").textContent = `${etat.nombre} × ${unite.eur} (${unite.gbp})`;
    qs("#r-sieges").textContent = etat.sieges.length ? etat.sieges.join(", ") : "à choisir";
    animerTotal(prix.totalAfficheEur);
  };

  const majEtapes = () => {
    const sieges = etat.sieges.length === etat.nombre;
    const coords = qsa("[data-champ] input[required], [data-voyageur] input", form).every((i) => i.value.trim() || i.type === "checkbox");
    qs("[data-etape=sieges]").dataset.fait = String(sieges);
    qs("[data-etape=coordonnees]").dataset.fait = String(sieges && coords);
  };

  /* ---------- Voyageurs ---------- */
  const dessinerVoyageurs = () => {
    const conteneur = qs("#voyageurs");
    const existants = qsa("[data-voyageur]", conteneur).map((b) => [qs("input[name^=prenom]", b).value, qs("input[name^=nom]", b).value]);
    conteneur.innerHTML = Array.from({ length: etat.nombre }, (_, i) => `
      <div class="voyageur" data-voyageur="${i}">
        <h3>Voyageur ${i + 1}</h3>
        <div class="resa__duo">
          ${champHtml(`prenom-${i}`, "Prénom", { autocomplete: i === 0 ? "given-name" : "off" })}
          ${champHtml(`nom-${i}`, "Nom", { autocomplete: i === 0 ? "family-name" : "off" })}
        </div>
      </div>`).join("");
    qsa("[data-voyageur]", conteneur).forEach((bloc, i) => {
      if (existants[i]) {
        qs("input[name^=prenom]", bloc).value = existants[i][0];
        qs("input[name^=nom]", bloc).value = existants[i][1];
      }
    });
  };

  const majSiegesUi = (message = "") => {
    qsa("[data-siege]").forEach((b) => b.setAttribute("aria-checked", String(etat.sieges.includes(b.dataset.siege))));
    qsa(".siege--choisi[data-siege]").forEach((b) => b.classList.remove("siege--choisi"));
    etat.sieges.forEach((s) => bouton(s).classList.add("siege--choisi"));
    qs("#sieges-cible").textContent = `${etat.nombre} siège${etat.nombre > 1 ? "s" : ""}`;
    qs("#sieges-retour").textContent = message || `${etat.sieges.length} siège${etat.sieges.length > 1 ? "s" : ""} sélectionné${etat.sieges.length > 1 ? "s" : ""} sur ${etat.nombre}.`;
  };

  const changerNombre = (n) => {
    etat.nombre = Math.max(1, Math.min(maxVoyageurs, n));
    qs("#nombre").textContent = String(etat.nombre);
    qs("[data-moins]").disabled = etat.nombre <= 1;
    qs("[data-plus]").disabled = etat.nombre >= maxVoyageurs;
    if (etat.sieges.length > etat.nombre) etat.sieges = etat.sieges.slice(0, etat.nombre);
    dessinerVoyageurs();
    majSiegesUi();
    majRecap();
    majEtapes();
  };

  const basculerSiege = (idSiege) => {
    const s = parId.get(idSiege);
    if (!s || !s.libre) return;
    let message = "";
    if (etat.sieges.includes(idSiege)) {
      etat.sieges = etat.sieges.filter((x) => x !== idSiege);
      message = `Siège ${idSiege} retiré.`;
    } else {
      if (etat.sieges.length >= etat.nombre) {
        const retire = etat.sieges.shift();
        message = `Siège ${retire} remplacé par ${idSiege}.`;
      } else message = `Siège ${idSiege} sélectionné.`;
      etat.sieges.push(idSiege);
    }
    majSiegesUi(`${message} ${etat.sieges.length} sur ${etat.nombre}.`);
    majRecap();
    majEtapes();
  };

  /* Navigation au clavier dans le plan : une seule tabulation, puis les flèches. */
  const tousLesSieges = qsa("[data-siege]");
  const placerTabindex = (cible) => tousLesSieges.forEach((b) => b.setAttribute("tabindex", b === cible ? "0" : "-1"));
  placerTabindex(tousLesSieges.find((b) => !b.hasAttribute("aria-disabled")) ?? tousLesSieges[0]);
  /* Siège occupé : sa note s'affiche sous le plan dès qu'on le touche ou qu'on le sélectionne au clavier (pas seulement au survol). */
  const direNote = (b) => {
    if (!b.hasAttribute("aria-disabled")) return;
    qs("#sieges-retour").textContent = `Siège ${b.dataset.siege} : ${noteSiege(b.dataset.siege).toLowerCase()}.`;
  };
  qs("#plan").addEventListener("focusin", (e) => { const b = e.target.closest("[data-siege]"); if (b) direNote(b); });
  qs("#plan").addEventListener("click", (e) => {
    const b = e.target.closest("[data-siege]");
    if (!b) return;
    placerTabindex(b);
    direNote(b);
    basculerSiege(b.dataset.siege);
  });
  qs("#plan").addEventListener("keydown", (e) => {
    const b = e.target.closest("[data-siege]");
    if (!b) return;
    const s = parId.get(b.dataset.siege);
    const cible = (rang, col) => plan.sieges.find((x) => x.rang === rang && x.colonne === col);
    let voisin = null;
    if (e.key === "ArrowRight") voisin = cible(s.rang, s.colonne + 1);
    else if (e.key === "ArrowLeft") voisin = cible(s.rang, s.colonne - 1);
    else if (e.key === "ArrowDown") voisin = cible(s.rang + 1, s.colonne);
    else if (e.key === "ArrowUp") voisin = cible(s.rang - 1, s.colonne);
    else if (e.key === "Home") voisin = cible(s.rang, 0);
    else if (e.key === "End") voisin = cible(s.rang, plan.colonnes - 1);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); basculerSiege(s.id); return; }
    else return;
    e.preventDefault();
    if (voisin) { placerTabindex(bouton(voisin.id)); bouton(voisin.id).focus(); }
  });

  qs("#auto-sieges").addEventListener("click", () => {
    const libres = plan.sieges.filter((s) => s.libre);
    let choix = null;
    for (let i = 0; i + etat.nombre <= libres.length && !choix; i++) {
      const groupe = libres.slice(i, i + etat.nombre);
      const memeRang = groupe.every((s) => s.rang === groupe[0].rang && s.colonne === groupe[0].colonne + groupe.indexOf(s));
      if (memeRang) choix = groupe;
    }
    etat.sieges = (choix ?? libres.slice(0, etat.nombre)).map((s) => s.id);
    majSiegesUi(`${etat.sieges.length} siège${etat.sieges.length > 1 ? "s" : ""} attribué${etat.sieges.length > 1 ? "s" : ""} : ${etat.sieges.join(", ")}.`);
    majRecap();
    majEtapes();
  });

  qs("[data-moins]").addEventListener("click", () => changerNombre(etat.nombre - 1));
  qs("[data-plus]").addEventListener("click", () => changerNombre(etat.nombre + 1));
  form.addEventListener("change", (e) => {
    if (e.target.name === "classe") { etat.classe = e.target.value; majRecap(); }
  });

  /* ---------- Validation ---------- */
  const regles = (input) => {
    if (input.id === "email") return valider.email(input.value);
    if (input.id === "telephone") return valider.telephone(input.value);
    if (input.id === "conditions") return input.checked ? "" : "Cochez cette case pour continuer.";
    if (/^(prenom|nom)-/.test(input.id)) return valider.nom(input.value);
    return "";
  };
  const marquer = (input, message) => {
    const champ = input.closest("[data-champ]");
    champ.dataset.invalid = String(Boolean(message));
    input.setAttribute("aria-invalid", String(Boolean(message)));
    const erreur = qs(".field__error", champ);
    if (erreur) erreur.textContent = message;
  };
  form.addEventListener("focusout", (e) => {
    const input = e.target.closest("input");
    if (!input || input.name === "classe" || (input.type === "radio")) return;
    if (input.closest("[data-champ]")?.dataset.invalid === undefined && !input.value.trim() && input.type !== "checkbox") return;
    marquer(input, regles(input));
  });
  form.addEventListener("input", (e) => {
    const input = e.target.closest("input");
    if (input?.closest("[data-champ]")?.dataset.invalid === "true") marquer(input, regles(input));
    majEtapes();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const problemes = [];
    qsa("[data-champ] input", form).forEach((input) => {
      const message = regles(input);
      marquer(input, message);
      if (message) {
        const libelle = qs(`label[for="${input.id}"]`)?.textContent.replace("(facultatif)", "").trim() ?? input.id;
        const qui = input.id.match(/-(\d+)$/) ? ` (voyageur ${Number(input.id.match(/-(\d+)$/)[1]) + 1})` : "";
        problemes.push({ cible: input.id, texte: `${libelle}${qui} : ${message}` });
      }
    });
    if (etat.sieges.length !== etat.nombre) {
      problemes.unshift({ cible: "plan", texte: `Sièges : choisissez ${etat.nombre} siège${etat.nombre > 1 ? "s" : ""} (${etat.sieges.length} sélectionné${etat.sieges.length > 1 ? "s" : ""}).` });
    }
    const resume = qs("#resume-erreurs");
    if (problemes.length) {
      resume.innerHTML = `<div class="card__body"><strong>${problemes.length} point${problemes.length > 1 ? "s" : ""} à corriger</strong>
        <ul>${problemes.map((p) => `<li><a href="#${p.cible}" data-vers="${p.cible}">${p.texte}</a></li>`).join("")}</ul></div>`;
      resume.hidden = false;
      resume.focus();
      resume.scrollIntoView({ block: "center", behavior: REDUIT ? "auto" : "smooth" });
      return;
    }
    resume.hidden = true;
    const voyageurs = qsa("[data-voyageur]", form).map((bloc, i) => ({
      prenom: qs("input[id^=prenom]", bloc).value.trim(),
      nom: qs("input[id^=nom]", bloc).value.trim(),
      siege: etat.sieges[i],
    }));
    const prix = prixReservation(voyage, etat.classe, etat.nombre, meta);
    const reservation = enregistrerReservation({
      reference: genererReference(),
      voyageId: voyage.id,
      date,
      classe: etat.classe,
      voyageurs,
      email: qs("#email").value.trim(),
      telephone: qs("#telephone").value.trim(),
      totalEur: prix.totalEur,
      totalGbp: prix.totalGbp,
      creeLe: new Date().toISOString(),
    });
    qs("#confirmer").disabled = true;
    location.href = `billet.html?ref=${encodeURIComponent(reservation.reference)}`;
  });

  qs("#resume-erreurs").addEventListener("click", (e) => {
    const lien = e.target.closest("[data-vers]");
    if (!lien) return;
    e.preventDefault();
    const cible = qs(`#${lien.dataset.vers}`);
    (cible.matches("#plan") ? qs("[tabindex='0']", cible) : cible).focus();
  });

  changerNombre(1);
  initReveal();
}

function erreurHtml(titre, message) {
  return `<div class="empty" role="alert">
      ${icone("recherche")}
      <strong>${titre}</strong>
      <span>${message}</span>
      <a class="btn btn--primary btn--sm" href="index.html#voyages">Voir tous les voyages</a>
    </div>`;
}

if (qs("#reservation")) demarrer();
