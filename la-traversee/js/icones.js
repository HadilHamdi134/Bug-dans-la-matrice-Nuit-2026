/* La Traversée — icônes SVG en ligne (traits, héritent de la couleur du texte). */

const CHEMINS = {
  train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l2-4M15 21l-2-4M9 7h.01M15 7h.01"/>',
  ferry: '<path d="M2 17.5 4.5 21h15l2.5-3.5z"/><path d="M6 17.5V12h12v5.5M10 12V8h4v4M12 4v4"/>',
  autocar: '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 9h16M4 13h16M7 18v3M17 18v3M8 16h.01M16 16h.01"/>',
  avion: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  combine: '<path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01"/>',
  pmr: '<circle cx="12" cy="4.5" r="1.8"/><path d="M12 8v6h4l2 6M12 11h5M9 12.5A5 5 0 1 0 15 19"/>',
  animaux: '<circle cx="6" cy="10" r="1.7"/><circle cx="10" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="19" cy="10" r="1.7"/><path d="M8 18c0-3 2-5 4-5s4 2 4 5c0 2-1.5 2.5-4 2.5S8 20 8 18z"/>',
  bagage: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v6M15 11v6"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  document: '<path d="M7 3h8l4 4v14H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  frontiere: '<path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  variable: '<path d="M12 2v1.5M4.2 5.2l1 1M2 12h1.5M20.5 12H22M19.8 5.2l-1 1"/><path d="M7.5 13a4.5 4.5 0 0 1 8.6-1.6"/><path d="M7 20h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.3 1.2A3 3 0 0 0 7 20z"/>',
  nuageux: '<path d="M7 19h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.4 3.4 0 0 0 7 19z"/>',
  pluie: '<path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.4 3.4 0 0 0 7 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  brouillard: '<path d="M7 12h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.4 3.4 0 0 0 7 12z"/><path d="M4 16h13M7 20h13"/>',
  precedent: '<path d="m15 5-7 7 7 7"/>',
  suivant: '<path d="m9 5 7 7-7 7"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  lecture: '<path d="M8 5v14l11-7z"/>',
  depart: '<path d="M3 12h14M12 6l6 6-6 6"/>',
  recherche: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8.5 11h5"/>',
};

/** Renvoie le balisage <svg> d'une icône (décorative : aria-hidden). */
export function icone(nom, classe = "") {
  const chemin = CHEMINS[nom] ?? CHEMINS.combine;
  return `<svg class="icone ${classe}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${chemin}</svg>`;
}
