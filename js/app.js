/* Phare du Cap Morvenn — comportements communs à toutes les pages :
   en-tête, pied de page, horloge, titre d'onglet. */
(function () {
  'use strict';

  var ROOT = document.body.getAttribute('data-root') || '';
  var PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var NAV = [
    ['index.html', 'Accueil'],
    ['pages/histoire.html', 'Histoire'],
    ['pages/visite.html', 'Visite'],
    ['pages/marees.html', 'Marées'],
    ['pages/galerie.html', 'Galerie'],
    ['pages/journal.html', 'Registre'],
    ['pages/livre-dor.html', 'Livre d’or']
  ];
  function $(s, r) { return (r || document).querySelector(s); }
  function pad(n) { return String(n).padStart(2, '0'); }

  /* ---------- en-tête ---------- */
  var LAMP =
    '<svg class="lamp" viewBox="0 0 40 40" aria-hidden="true">' +
    '<circle class="halo" cx="20" cy="11" r="11"/>' +
    '<path d="M14 38 L17 14 H23 L26 38Z" fill="#16243a"/>' +
    '<path d="M16 22 H24 L24.6 26 H15.4Z M15 30 H25 L25.6 34 H14.4Z" fill="#efe6d0"/>' +
    '<rect x="16" y="8" width="8" height="6" fill="#c8962a" stroke="#16243a" stroke-width="1"/>' +
    '<rect class="flash" x="16" y="8" width="8" height="6" fill="#fff6c8"/>' +
    '<path d="M14 8 L20 2 L26 8Z" fill="#b3321f"/></svg>';

  var header = $('#site-header');
  if (header) {
    header.innerHTML =
      '<div class="stripe"></div><div class="bar">' +
      '<a class="brand" href="' + ROOT + 'index.html">' + LAMP +
      '<span><b>Phare du Cap Morvenn</b><i>Écomusée des Phares et Balises</i></span></a>' +
      '<nav aria-label="Navigation principale">' +
      NAV.map(function (n) {
        var on = n[0].split('/').pop() === PAGE;
        return '<a href="' + ROOT + n[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + n[1] + '</a>';
      }).join('') + '</nav></div>';
  }

  /* ---------- pied de page ---------- */
  var footer = $('#site-footer');
  if (footer) {
    footer.innerHTML =
      '<footer><div class="cols">' +
      '<div><h4>Horaires</h4><p>Mardi – dimanche<br>10 h – 18 h<br>Dernière montée à 17 h 15<br>Fermé le lundi</p></div>' +
      '<div><h4>Accès</h4><p>Cap Morvenn — Finistère<br>Parking du Sémaphore<br>Sentier des douaniers, 20 min</p></div>' +
      '<div><h4>Heure au phare</h4><p class="clock" id="clock">--:--:--</p><small>Heure légale relevée à la lanterne.</small></div>' +
      '</div>' +
      '<p class="ghost">Le feu s’est allumé pour la première fois le 3 novembre 1884. Il n’a jamais été éteint depuis.</p>' +
      '<p class="legal">© Écomusée du Phare de Morvenn — Reproduction interdite sans l’accord de la conservatrice.</p></footer>';
  }

  /* ---------- horloge « au phare » ---------- */
  var clock = $('#clock');
  function tick() {
    if (!clock) return;
    var d = new Date();
    clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(59 - d.getSeconds());
  }
  tick();
  setInterval(tick, 250);

  /* ---------- titre d'onglet ---------- */
  var title0 = document.title;
  document.addEventListener('visibilitychange', function () {
    document.title = document.hidden ? 'Revenez. Le feu tourne encore.' : title0;
  });
})();
