(function () {
  var jours = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];  // 1er novembre 2026 = dimanche
  var body = document.querySelector('#tides tbody'), html = '';
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ' h ' + String(m % 60).padStart(2, '0'); }
  for (var d = 1; d <= 30; d++) {
    var j = jours[(d - 1) % 7];
    var t1 = (185 + (d - 1) * 50) % 745, t2 = t1 + 745;
    var coef = Math.round(70 + 40 * Math.cos(2 * Math.PI * (d - 4) / 14.8));
    if (d === 18) j = 'mar.';
    if (d === 19) coef = 126;
    html += '<tr><td>' + j + ' ' + d + '</td><td>' + hm(t1) + '</td><td>' + (t2 < 1440 ? hm(t2) : '—') + '</td><td>' + coef + '</td></tr>';
  }
  body.innerHTML = html;
})();
