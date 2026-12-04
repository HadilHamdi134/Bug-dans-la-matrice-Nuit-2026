var MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
var now = new Date();
var aujourdhui = now.getDate() + ' ' + MOIS[now.getMonth()] + ' ' + now.getFullYear();
var heure = now.getHours() + ' h ' + String(now.getMinutes()).padStart(2, '0');

var entries = [
  { d: '3 novembre 1884', vent: 'NO 3', mer: 'belle', m: 213, s: 'A. Le Goff',
    t: 'Premier allumage. La lanterne est réglée, le feu tourne. Je ne sais pas encore à qui il parle.' },
  { d: '14 mars 1887', vent: 'O 2', mer: 'belle', m: 213, s: 'A. Le Goff',
    t: 'Inauguration par M. l’ingénieur en chef. Discours, drapeaux. Feu allumé à 18 h 05 : deux éclats toutes les douze secondes, comme prescrit.' },
  { d: '9 janvier 1903', vent: 'NO 9', mer: 'grosse', m: 213, s: 'A. Le Goff',
    t: 'Tempête. Feu entretenu toute la nuit, deux éclats par période, régulier. Mme Le Goff a monté la soupe.' },
  { d: '17 octobre 1926', vent: 'S 3', mer: 'agitée', m: 213, s: 'A. Le Goff',
    t: 'Passation de service à J. Kerhoas. Je redescends pour la dernière fois. Les marches me paraissent plus nombreuses que ce matin.' },
  { d: '2 novembre 1931', vent: 'NE 2', mer: 'belle', m: 214, s: 'A. Le Goff',
    t: 'Allumé à 17 h 40. La porte du bas était ouverte. Je ne l’ai pas ouverte.' },
  { d: '21 décembre 1952', vent: 'N 4', mer: 'peu agitée', m: 216, s: 'A. Le Goff',
    t: 'Nuit longue. Le feu fait trois éclats maintenant. Je ne m’en étonne plus.' },
  { d: '1er juin 1965', vent: 'O 3', mer: 'belle', m: 213, s: 'Y. Pichon',
    t: 'Fin de service. Le feu est désormais automatique et le phare déclaré inhabité à compter de ce jour. J’ai refermé la porte à clef.' },
  { d: '12 février 1974', vent: 'SO 5', mer: 'forte', m: 219, s: 'A. Le Goff',
    t: 'Je monte chaque soir. Personne ne me voit. Il y a toujours quelqu’un en haut pour m’ouvrir.' },
  { d: aujourdhui, vent: '—', mer: '—', m: 222, s: 'A. L.',
    t: 'Il est ' + heure + '. Un visiteur lit ce registre. Je le vois d’ici.' }
];
document.getElementById('log').innerHTML = entries.map(function (e) {
  return '<article class="entry"><div class="meta">' + e.d + '</div>' +
    '<p class="txt">' + e.t + '</p><div class="sig">' + e.s + '</div>' +
    '<div class="foot">Vent ' + e.vent + ' · Mer ' + e.mer + ' · Marches comptées : ' + e.m + '</div></article>';
}).join('');
