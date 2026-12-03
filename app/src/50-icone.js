/* 50-icone: icone a tratto (griglia 24 px), categorie e segno di scia. */

const ICONE = {
  indietro: '<path d="M15 6l-6 6 6 6"/>',
  avanti: '<path d="M9 6l6 6-6 6"/>',
  giu: '<path d="M6 9l6 6 6-6"/>',
  su: '<path d="M6 15l6-6 6 6"/>',
  oggi: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
  ramo: '<path d="M6 4v16M6 8h8M6 16h8"/><circle cx="17" cy="8" r="2"/><circle cx="17" cy="16" r="2"/>',
  stella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  aggiorna: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  regola: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.2"/>',
  cerca: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  spunta: '<path d="M5 12l4 4 10-10"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
  meno: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  altro: '<circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  notizia: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5"/>',
  storia: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  matita: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  sposta: '<path d="M14 5l5 5-5 5"/><path d="M19 10H9a5 5 0 0 0-5 5v4"/>',
  cancelletto: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
  fonte: '<path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="6" cy="18" r="1.4"/>',
  lingue: '<path d="M3 5h9M7.5 3v2M5 9c1.4 2.6 3.5 4.4 6 5.4M10.5 5c-.9 3.8-3.2 6.7-7 8.5"/><path d="M13 21l4-9 4 9M14.4 18h5.2"/>',
  luna: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
  libro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
  scarica: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  carica: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  elenco: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  chiudi: '<path d="M6 6l12 12M18 6L6 18"/>',
  esterno: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  riaperto: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/>',
  bandiera: '<path d="M5 21V4M5 4h12l-2.5 4 2.5 4H5"/>',
  avvio: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  letti: '<path d="M2 12l4 4 9-9"/><path d="M10 15l1 1 9-9"/>',
  unisci: '<path d="M6 4v5a6 6 0 0 0 6 6h6M18 15l-3-3M18 15l-3 3M6 20v-4"/>',
  separa: '<path d="M4 7h6l4 10h6M4 17h6M17 14l3 3-3 3M17 4l3 3-3 3"/>',
  cestino: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  // categorie
  colonnato: '<path d="M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18"/>',
  globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9s1.3-6.3 3.8-9z"/>',
  grafico: '<path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/><path d="M15 6h4v4"/>',
  bilancia: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 6c0 1.7 1.3 3 3 3s3-1.3 3-3zM19 7l-3 6c0 1.7 1.3 3 3 3s3-1.3 3-3z"/>',
  segnaposto: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  foglia: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
  croce: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  persone: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .4 5.5 2.8 5.5 5.8"/>'
};

function ico(nome, px = 16, extra = '') {
  const piena = nome === 'stella' && extra.includes('pieno');
  return `<svg class="ico ${extra}" width="${px}" height="${px}" viewBox="0 0 24 24" fill="${piena ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[nome] || ''}</svg>`;
}

const CATEGORIE = {
  politica: { k: 1, ico: 'colonnato' }, mondo: { k: 2, ico: 'globo' }, economia: { k: 3, ico: 'grafico' },
  giustizia: { k: 4, ico: 'bilancia' }, cronaca: { k: 5, ico: 'segnaposto' }, ambiente: { k: 6, ico: 'foglia' },
  salute: { k: 7, ico: 'croce' }, scienza: { k: 8, ico: 'chip' }, societa: { k: 9, ico: 'persone' }
};

/** Quadratino colorato con l'icona della categoria. */
function quadratino(cat, px = 24) {
  const c = CATEGORIE[cat] || CATEGORIE.societa;
  return `<span class="quad k${c.k}" style="width:${px}px;height:${px}px" aria-hidden="true">${ico(c.ico, Math.round(px * 0.58))}</span>`;
}

/* Segno: timeline chiara al centro, ramo basso spesso che si ricollega alla timeline
   e sale sinuoso al ramo alto, fino al pallino di oggi. I colori seguono il tema. */
const SEGNO_D = 'M5.00 50.10L5.49 50.02L5.98 49.95L6.46 49.87L6.92 49.81L7.38 49.74L7.83 49.68L8.27 49.61L8.70 49.56L9.13 49.50L9.55 49.44L9.97 49.39L10.38 49.34L10.78 49.29L11.18 49.25L11.57 49.20L11.96 49.16L12.35 49.11L12.73 49.07L13.12 49.03L13.50 49.00L13.87 48.96L14.25 48.92L14.62 48.89L15.18 48.85L17.32 48.52L19.48 47.91L21.45 47.03L23.25 45.94L24.90 44.68L26.42 43.28L27.84 41.77L29.18 40.17L30.44 38.49L31.64 36.76L32.80 35.00L33.93 33.25L35.05 31.51L36.17 29.82L37.29 28.21L38.44 26.68L39.60 25.28L40.79 24.02L42.01 22.93L43.28 22.01L44.58 21.28L45.95 20.75L47.41 20.42L49.17 20.29A2.3 2.3 0 0 0 48.83 15.71L46.73 15.87L44.60 16.35L42.62 17.12L40.80 18.14L39.12 19.35L37.58 20.73L36.16 22.23L34.82 23.83L33.56 25.51L32.36 27.24L31.20 29.00L30.07 30.75L28.95 32.49L27.83 34.18L26.71 35.79L25.56 37.32L24.40 38.72L23.20 39.97L21.96 41.04L20.68 41.91L19.35 42.56L17.97 42.99L16.53 43.19L14.82 43.15L14.62 43.11L14.25 43.08L13.87 43.04L13.50 43.00L13.12 42.97L12.73 42.93L12.35 42.89L11.96 42.84L11.57 42.80L11.18 42.75L10.78 42.71L10.38 42.66L9.97 42.61L9.55 42.56L9.13 42.50L8.70 42.44L8.27 42.39L7.83 42.32L7.38 42.26L6.92 42.19L6.46 42.13L5.98 42.05L5.49 41.98L5.00 41.90A4.1 4.1 0 0 0 5.00 50.10Z';
const SEGNO_CENTRO = 'M5 46.0C9 46.0 12 46.0 15 46.0C31 46.0 33 18.0 49 18.0';
function segno(px = 28, animato = false) {
  const id = 'm' + Math.random().toString(36).slice(2, 7);
  const nastro = animato
    ? `<mask id="${id}"><path d="${SEGNO_CENTRO}" class="traccia" pathLength="1" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></mask><path d="${SEGNO_D}" fill="var(--segno)" mask="url(#${id})"/>`
    : `<path d="${SEGNO_D}" fill="var(--segno)"/>`;
  return `<svg class="segno" width="${px}" height="${px}" viewBox="0 0 64 64" aria-hidden="true">` +
    `<g class="linea"><path d="M4 32H60" stroke="var(--segno-linea)" stroke-width="2.4" stroke-linecap="round"/><circle cx="11" cy="32" r="1.9" fill="var(--segno-linea)"/><circle cx="55" cy="32" r="1.9" fill="var(--segno-linea)"/></g>` +
    `${nastro}<circle class="p p2" cx="54.5" cy="18" r="5.4" fill="var(--o)"/></svg>`;
}
