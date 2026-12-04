(function () {
  var n = 0, TOP = 213;
  var elN = document.getElementById('st-n'), bar = document.getElementById('st-bar'), say = document.getElementById('st-say');
  function words(k) {
    if (k === 0) return 'Vous êtes au pied de la tour. La porte est ouverte.';
    if (k < 50) return 'L’escalier tourne. Le mur est frais sous la main.';
    if (k < 100) return 'Premier palier : la salle des gardiens, et son poêle éteint.';
    if (k < 160) return 'Le deuxième palier. L’encrier d’Armand Le Goff est derrière la vitrine.';
    if (k < TOP) return 'On entend le vent dans la lanterne. Plus très loin.';
    if (k === TOP) return 'Marche 213 : vous êtes arrivé. La lanterne est là, la lentille tourne.';
    if (k < 222) return 'Marche ' + k + '. Vous êtes pourtant arrivé.';
    if (k === 222) return 'Marche 222. Quelqu’un a laissé la lumière allumée en haut.';
    return 'Marche ' + k + '.';
  }
  function draw() {
    elN.textContent = n;
    bar.style.width = Math.min(100, n / TOP * 100) + '%';
    say.textContent = words(n);
  }
  function go(d) { n = Math.max(0, n + d); draw(); }
  document.getElementById('st-1').onclick = function () { go(1); };
  document.getElementById('st-10').onclick = function () { go(10); };
  document.getElementById('st-0').onclick = function () { n = 0; draw(); };
})();
