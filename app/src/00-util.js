'use strict';
/* 00-util: piccoli aiuti per testo, date e DOM. */

const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const MESI_LUNGHI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const GIORNO_MS = 86400000;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dt = s => (s instanceof Date ? s : new Date(s));
const due = n => String(n).padStart(2, '0');
const stessoGiorno = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function data(s) { const d = dt(s); return `${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`; }
function dataBreve(s) { const d = dt(s); return `${d.getDate()} ${MESI[d.getMonth()]}`; }
function dataGiorno(s) { const d = dt(s); return `${GIORNI[d.getDay()]} ${data(d)}`; }
function ora(s) { const d = dt(s); return `${due(d.getHours())}:${due(d.getMinutes())}`; }
function ieri(d, adesso) { const y = new Date(adesso); y.setDate(y.getDate() - 1); return stessoGiorno(d, y); }

/** "oggi 09:40", "ieri 15:20", "25 nov 2026" */
function quando(s, adesso = new Date()) {
  const d = dt(s);
  if (stessoGiorno(d, adesso)) return `oggi ${ora(d)}`;
  if (ieri(d, adesso)) return `ieri ${ora(d)}`;
  return data(d);
}
/** "oggi", "ieri", "25 nov 2026" */
function quandoGiorno(s, adesso = new Date()) {
  const d = dt(s);
  if (stessoGiorno(d, adesso)) return 'oggi';
  if (ieri(d, adesso)) return 'ieri';
  return data(d);
}
const giorniFra = (a, b) => Math.floor((dt(b) - dt(a)) / GIORNO_MS);
const plurale = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const maiuscola = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const numero = n => String(n).replace('.', ',');
