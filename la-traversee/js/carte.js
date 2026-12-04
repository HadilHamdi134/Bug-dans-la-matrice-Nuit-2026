/* La Traversée — carte schématique d'un voyage (SVG), tracé animé étape par étape.
   Les positions viennent des latitudes/longitudes de `lieux` ; les côtes sont une silhouette simplifiée. */

const COS_LAT = Math.cos((51 * Math.PI) / 180);
const K = 100;
const projeter = (lon, lat) => [lon * COS_LAT * K, -lat * K];

/* Côtes simplifiées [lon, lat] : sud de l'Angleterre et nord de la France. */
const ANGLETERRE = [[-4.6, 50.2], [-4.0, 50.3], [-3.0, 50.65], [-1.9, 50.7], [-1.1, 50.77], [-0.14, 50.8], [0.27, 50.77], [0.7, 50.88], [0.97, 50.91], [1.17, 51.08], [1.35, 51.13], [1.45, 51.37], [1.03, 51.36], [0.7, 51.45], [0.6, 51.5], [0.9, 51.75], [1.3, 51.88], [1.75, 52.45], [1.7, 52.9], [0.4, 52.95], [0.3, 53.3], [0.1, 53.6], [-0.4, 54.1], [-1.2, 54.6], [-1.6, 55.0], [-4.6, 55.0]];
const FRANCE = [[9, 51.5], [4.2, 51.45], [3.37, 51.3], [2.55, 51.08], [1.85, 50.97], [1.6, 50.72], [1.55, 50.2], [1.08, 49.93], [0.1, 49.5], [-0.4, 49.33], [-1.2, 49.4], [-1.6, 49.67], [-1.85, 49.0], [-1.6, 48.65], [-2.7, 48.65], [-3.6, 48.75], [-4.6, 48.5], [-4.6, 47.5], [9, 47.5]];

const chemin = (points) =>
  "M" + points.map(([lon, lat]) => projeter(lon, lat).map((n) => n.toFixed(1)).join(" ")).join(" L") + " Z";

/** Regroupe les lieux voisins (< 0,2°) : une gare et son port ne forment qu'un point sur la carte. */
function regrouper(lieux) {
  const points = [];
  lieux.forEach((lieu) => {
    const [x, y] = projeter(lieu.lon, lieu.lat);
    const existant = points.find((p) => Math.hypot(p.x - x, p.y - y) < 20);
    if (existant) return;
    points.push({ x, y, nom: lieu.ville, lieu });
  });
  return points;
}

/** Courbe de l'avion : léger arc ; trait droit pour les autres modes. */
const trace = (a, b, mode) => {
  if (mode !== "avion") return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * 0.18, cy = my + dx * 0.18;
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
};

export function dessinerCarte(voyage) {
  const trajets = voyage.etapes.filter((e) => e.type === "trajet");
  const lieux = [voyage.etapes[0].deLieu, ...voyage.etapes.map((e) => e.versLieu)];
  const pts = lieux.map((l) => projeter(l.lon, l.lat));

  let minX = Math.min(...pts.map((p) => p[0])), maxX = Math.max(...pts.map((p) => p[0]));
  let minY = Math.min(...pts.map((p) => p[1])), maxY = Math.max(...pts.map((p) => p[1]));
  let w = Math.max(maxX - minX, 110) * 1.5;
  let h = Math.max(maxY - minY, 70) * 1.5;
  const RATIO = 1.7;
  if (w / h < RATIO) w = h * RATIO; else h = w / RATIO;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const vb = [cx - w / 2, cy - h / 2, w, h];

  const unite = w / 100;                                          // 1 % de la largeur affichée
  const rayon = (unite * 1.1).toFixed(2);
  const epaisseur = (unite * 0.55).toFixed(2);
  const police = (unite * 2.6).toFixed(2);

  const traces = trajets
    .map((e, i) => {
      const a = projeter(e.deLieu.lon, e.deLieu.lat), b = projeter(e.versLieu.lon, e.versLieu.lat);
      return `<path class="carte__trace carte__trace--${e.mode}" d="${trace(a, b, e.mode)}" pathLength="1" style="--delai:${(i * 0.9).toFixed(1)}s;stroke-width:${epaisseur}"/>`;
    })
    .join("");

  const points = regrouper(lieux);
  const reperes = points
    .map((p, i) => {
      const dessous = i % 2 === 1;
      return `<g class="carte__repere">
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${rayon}" stroke-width="${epaisseur}"/>
        <text x="${(p.x + unite * 1.8).toFixed(1)}" y="${(p.y + (dessous ? unite * 3.2 : -unite * 1.4)).toFixed(1)}" font-size="${police}" stroke-width="${(unite * 0.7).toFixed(2)}">${p.nom}</text>
      </g>`;
    })
    .join("");

  const nomsLieux = [...new Set(lieux.map((l) => l.ville))].join(", ");
  return `<svg class="carte__svg" viewBox="${vb.map((n) => n.toFixed(1)).join(" ")}" role="img" aria-label="Carte schématique du trajet : ${nomsLieux}.">
    <rect class="carte__mer" x="${vb[0] - 1}" y="${vb[1] - 1}" width="${vb[2] + 2}" height="${vb[3] + 2}"/>
    <path class="carte__terre" d="${chemin(ANGLETERRE)}" stroke-width="${epaisseur}"/>
    <path class="carte__terre" d="${chemin(FRANCE)}" stroke-width="${epaisseur}"/>
    <text class="carte__pays" x="${(vb[0] + w * 0.04).toFixed(1)}" y="${(vb[1] + h * 0.94).toFixed(1)}" font-size="${(unite * 2.4).toFixed(2)}">FRANCE</text>
    <text class="carte__pays" x="${(vb[0] + w * 0.04).toFixed(1)}" y="${(vb[1] + h * 0.08).toFixed(1)}" font-size="${(unite * 2.4).toFixed(2)}">ANGLETERRE</text>
    ${traces}${reperes}
  </svg>`;
}
