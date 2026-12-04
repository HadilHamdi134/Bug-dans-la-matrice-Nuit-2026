/* Phare du Cap Morvenn — registre des erreurs : panneau, validation des
   observations du visiteur et conseils gradués de la conservatrice. */
(function () {
  'use strict';

  var PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  function $(s, r) { return (r || document).querySelector(s); }

  /* ---------- registre des erreurs ---------- */
  var KEY = 'morvenn.registre.v1';
  var state = { found: [], notes: [], hints: {} };
  try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* stockage indisponible */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignoré */ } }

  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
  }
  var TOTAL = 13;
  // Chaque écart est reconnu à partir de mots-clés, volontairement tolérants.
  var CHECKS = {
    date1884:   function (t) { return /1884/.test(t); },
    marches:    function (t) { return /(213|231|214|215|marche|escalier)/.test(t); },
    eclats:     function (t) { return /(eclat|clignot|flash|faisceau|trois fois|3 fois|lampe)/.test(t); },
    gardien:    function (t) { return /goff/.test(t) && /(mort|mort\b|decede|1929|apres|posthume|signe|ecri|journal|registre|fantome|retraite)/.test(t); },
    jour18:     function (t) { return /(mardi|mercredi|jour de la semaine|calendrier|\b18\b.*(mar|mer|jour)|(mar|mer)\b.*\b18\b)/.test(t); },
    coef:       function (t) { return /(126|coefficient|coef)/.test(t); },
    bissextile: function (t) { return /(29 fev|bissextile|2023)/.test(t); },
    livre:      function (t) { return /(livre d'or|livre d or|demain)/.test(t) && /(goff|a\. ?l|gardien|signe|promet|ecrit)/.test(t); },
    ombres:     function (t) { return /ombre/.test(t); },
    silhouette: function (t) { return /(silhouette|1968|inhabit|habite|personne dans|quelqu'un dans|fenetre|lanterne)/.test(t); },
    horloge:    function (t) { return /(horloge|secondes|a l'envers|rebours|recule|decompte|heure au phare)/.test(t); },
    onglet:     function (t) { return /(onglet|titre de la page|revenez|quitt|changer de fen|autre fen)/.test(t); },
    cache:      function (t) { return /(cache|invisible|selection|ctrl|code source|source|3 novembre|pied de page)/.test(t); }
  };
  var IDS = Object.keys(CHECKS);

  var HINTS = {
    'index.html': [
      'Les chiffres de la fiche technique reviennent sur d’autres pages : comparez-les.',
      'Observez la lampe du phare sur la durée d’une période complète. Prenez le temps.',
      'La fiche annonce un nombre d’éclats par période. Comptez ceux que vous voyez, puis cherchez qui d’autre en parle.'
    ],
    'histoire.html': [
      'Les dates de service des gardiens ne sont pas là pour faire joli.',
      'Relisez la notice d’Armand Le Goff, puis allez voir qui signe le registre.',
      'Comparez la date de sa mort avec les dates des pages du registre.'
    ],
    'visite.html': [
      'Les nombres de marches méritent d’être recomptés, ici comme ailleurs.',
      'Utilisez l’escalier virtuel plus longtemps que prévu.',
      'La fiche annonce un nombre, le texte en annonce un autre, et l’escalier ne s’arrête pas toujours où on l’attend.'
    ],
    'marees.html': [
      'Prenez un calendrier. Les jours de la semaine se suivent.',
      'Les coefficients ont des bornes. La note sous le tableau les rappelle.',
      'Cherchez un jour mal étiqueté et une valeur qui sort de la plage autorisée.'
    ],
    'galerie.html': [
      'Cliquez sur les clichés pour les agrandir. Regardez au sol, regardez aux fenêtres.',
      'Dans le cliché de 1902, d’où vient la lumière ? Les ombres sont-elles d’accord entre elles ?',
      'Le cliché de 1968 montre un phare inhabité. Vraiment vide ?'
    ],
    'journal.html': [
      'Lisez les signatures et les dates, une à une.',
      'Une entrée précède la construction. Une autre est datée d’aujourd’hui.',
      'Suivez le nombre de marches et le nombre d’éclats d’une entrée à l’autre.'
    ],
    'livre-dor.html': [
      'Les dates d’un livre d’or ne mentent pas… en principe.',
      'Vérifiez qu’un 29 février a bien existé cette année-là.',
      'Et regardez qui signe, et ce qu’il promet pour demain.'
    ]
  };
  var HINT_LAST = 'Certaines choses n’apparaissent pas dans la page : le titre de l’onglet quand on le quitte, l’horloge du pied de page, un texte que l’on ne voit qu’en sélectionnant tout.';

  var btn = document.createElement('button');
  btn.className = 'rg-btn';
  btn.id = 'rg-btn';
  btn.type = 'button';
  btn.textContent = '✎ Signaler une erreur';
  var panel = document.createElement('aside');
  panel.id = 'rg';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Registre des erreurs');
  panel.innerHTML =
    '<button class="x" id="rg-x" type="button" aria-label="Fermer">×</button>' +
    '<h3>Registre des erreurs</h3>' +
    '<p>Une coquille, une contradiction, un détail qui cloche ? Consignez-le : la conservatrice vérifiera. Le nombre d’erreurs n’est pas communiqué.</p>' +
    '<textarea id="rg-t" maxlength="200" placeholder="Où ? Qu’avez-vous observé ? Qu’est-ce qui ne colle pas ?"></textarea>' +
    '<div class="rg-row"><button id="rg-send" type="button">Consigner</button>' +
    '<button id="rg-hint" class="ghost" type="button">Conseil de la conservatrice</button></div>' +
    '<p id="rg-msg" role="status"></p>' +
    '<p>Erreurs avérées : <b id="rg-n">0</b></p><ol id="rg-list"></ol>' +
    '<button id="rg-reset" class="link" type="button">Vider le registre</button>';
  document.body.appendChild(btn);
  document.body.appendChild(panel);

  var msg = $('#rg-msg');
  function render() {
    $('#rg-n').textContent = state.found.length;
    $('#rg-list').innerHTML = state.notes.map(function (n) {
      return '<li>' + n.replace(/[<>&]/g, '') + '</li>';
    }).join('');
  }
  render();

  btn.addEventListener('click', function () { panel.hidden = !panel.hidden; if (!panel.hidden) $('#rg-t').focus(); });
  $('#rg-x').addEventListener('click', function () { panel.hidden = true; });

  $('#rg-send').addEventListener('click', function () {
    var raw = $('#rg-t').value.trim();
    if (raw.length < 4) { msg.textContent = 'Le registre ne consigne rien sans un mot d’explication.'; return; }
    var t = norm(raw);
    var hits = IDS.filter(function (id) { return CHECKS[id](t); });
    var fresh = hits.filter(function (id) { return state.found.indexOf(id) < 0; });
    if (!hits.length) {
      msg.textContent = 'Observation reçue. Nous ne voyons pas d’erreur correspondante, mais nous vérifions.';
      return;
    }
    if (!fresh.length) {
      msg.textContent = 'Cette erreur est déjà consignée. Il doit y en avoir d’autres.';
      return;
    }
    fresh.forEach(function (id) { state.found.push(id); });
    state.notes.push(raw.length > 70 ? raw.slice(0, 67) + '…' : raw);
    save(); render();
    $('#rg-t').value = '';
    if (state.found.length >= TOTAL) {
      msg.textContent = 'Le registre est complet. Merci. À présent, vous pouvez fermer la page. Ou ne pas la fermer.';
    } else if (state.found.length === 1) {
      msg.textContent = 'Erreur avérée. Nous la corrigerons. Un jour.';
    } else {
      msg.textContent = 'Erreur avérée. Vous avez l’œil. Il y en a d’autres.';
    }
  });

  $('#rg-hint').addEventListener('click', function () {
    var list = (HINTS[PAGE] || ['Parcourez les pages et comparez ce qu’elles affirment.']).concat([HINT_LAST]);
    var lvl = state.hints[PAGE] || 0;
    msg.textContent = lvl < list.length ? list[lvl] : 'La conservatrice n’a rien de plus à vous dire. Elle regarde la mer.';
    state.hints[PAGE] = lvl + 1;
    save();
  });

  $('#rg-reset').addEventListener('click', function () {
    state = { found: [], notes: [], hints: {} };
    save(); render();
    msg.textContent = 'Registre vidé.';
  });
})();
