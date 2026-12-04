/* Les « photographies » sont dessinées en SVG à partir de quelques paramètres.
   t.shadow : sens de l'ombre de la tour (-1 gauche, 1 droite)
   p.shadow : sens de l'ombre des personnes
   figure   : silhouette dans la lanterne */
function photo(o) {
  var s = '<svg viewBox="0 0 400 280" role="img" aria-label="' + o.alt + '">';
  s += '<defs><linearGradient id="sky' + o.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + o.skyTop + '"/><stop offset="1" stop-color="#e9ddc0"/></linearGradient></defs>';
  s += '<rect width="400" height="280" fill="url(#sky' + o.id + ')"/>';
  s += '<rect y="196" width="400" height="84" fill="#8e8466"/>';                 // sol / roches
  s += '<rect y="168" width="400" height="30" fill="#6f8387"/>';                 // mer
  s += '<path d="M0 168 H400" stroke="#d9d2bd" stroke-width="1.5"/>';
  // ombre de la tour
  var d = o.towerShadow;
  s += '<polygon points="226,212 274,212 ' + (274 + d * 130) + ',236 ' + (226 + d * 130) + ',236" fill="#3b372c" opacity=".55"/>';
  // tour
  s += '<polygon points="226,212 238,70 262,70 274,212" fill="#f3ecda" stroke="#2a2a2a" stroke-width="2"/>';
  s += '<polygon points="231,160 236,112 264,112 269,160" fill="#9c3b2b"/>';
  s += '<rect x="230" y="62" width="40" height="8" fill="#2a2a2a"/>';
  s += '<rect x="237" y="38" width="26" height="24" fill="' + (o.lit ? '#f1d27a' : '#cfc6aa') + '" stroke="#2a2a2a" stroke-width="2"/>';
  if (o.figure) {
    s += '<circle cx="250" cy="46.5" r="3.2" fill="#1d1a14"/><path d="M244 62 v-9 q6 -4 12 0 v9z" fill="#1d1a14"/>';
  }
  s += '<path d="M233 38 L250 22 L267 38Z" fill="#2a2a2a"/>';
  s += '<path d="M244 212 v-16 a6 6 0 0 1 12 0 v16z" fill="#2a2a2a"/>';
  // maison du gardien
  if (o.house) {
    s += '<rect x="120" y="170" width="60" height="42" fill="#d8cdb0" stroke="#2a2a2a" stroke-width="2"/><polygon points="114,170 150,148 186,170" fill="#4a4538"/>';
    s += '<rect x="140" y="188" width="12" height="24" fill="#2a2a2a"/>';
  }
  // personnes
  (o.people || []).forEach(function (x) {
    var sd = o.peopleShadow;
    s += '<polygon points="' + (x - 4) + ',214 ' + (x + 4) + ',214 ' + (x + 4 + sd * 34) + ',230 ' + (x - 4 + sd * 34) + ',230" fill="#3b372c" opacity=".6"/>';
    s += '<circle cx="' + x + '" cy="188" r="5" fill="#2a2418"/><path d="M' + (x - 7) + ' 214 v-20 q7 -6 14 0 v20z" fill="#2a2418"/>';
  });
  s += '</svg>';
  return s;
}
var shots = [
  { id: 1, alt: 'Le phare vu de la côte', skyTop: '#cfc7ae', towerShadow: -1, house: false, lit: false, people: [],
    cap: 'Le phare vu de la pointe, vers 1900.', ref: 'Cliché n° 1 · fonds Kerhoas' },
  { id: 2, alt: 'Le gardien et son épouse devant la maison', skyTop: '#d9cdae', towerShadow: -1, peopleShadow: 1, house: true, lit: false, people: [100, 126],
    cap: 'Armand Le Goff et son épouse devant la maison du gardien, 1902.', ref: 'Cliché n° 2 · don de la famille Le Goff' },
  { id: 3, alt: 'Le phare vide, en 1968', skyTop: '#a9a79a', towerShadow: -1, house: false, lit: true, figure: true, people: [],
    cap: 'Le phare inhabité depuis 1965, relevé photographique de 1968.', ref: 'Cliché n° 3 · Phares et Balises' },
  { id: 4, alt: 'Les gardiens Kerhoas et Pichon', skyTop: '#d6cdb6', towerShadow: -1, peopleShadow: -1, house: true, lit: false, people: [96, 118, 140],
    cap: 'Joseph Kerhoas, Yvonne Pichon et un apprenti, 1950.', ref: 'Cliché n° 4 · fonds Kerhoas' }
];
var host = document.getElementById('photos');
host.innerHTML = shots.map(function (o) {
  return '<figure>' + photo(o) + '<figcaption>' + o.cap + '<small>' + o.ref + '</small></figcaption></figure>';
}).join('');

host.addEventListener('click', function (e) {
  var svg = e.target.closest && e.target.closest('svg');
  if (!svg) return;
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.appendChild(svg.cloneNode(true));
  box.addEventListener('click', function () { box.remove(); });
  document.body.appendChild(box);
});
