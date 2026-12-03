// Test delle schermate in jsdom (punto 125) con i dati prodotti dal raccoglitore sui feed finti (test/dati).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8');
const DATI = path.join(__dirname, 'dati');
const albero = JSON.parse(fs.readFileSync(path.join(DATI, 'albero.json'), 'utf8')).nodi;
const idDi = nome => albero.find(n => n.nome === nome || (n.tipo === 'sotto' && n.nome.includes(nome) && !albero.find(m => m.id === n.gen && m.tipo === 'sotto'))).id;
const PORTO = 'Porto di Levante';
const ORA = Date.parse('2026-11-27T13:00:00Z');
const aspetta = ms => new Promise(r => setTimeout(r, ms));

async function apri(hash = '#/oggi', larghezza = 390) {
  const errori = [];
  const vc = new VirtualConsole();
  vc.on('error', e => errori.push(String(e))); vc.on('jsdomError', e => errori.push(String(e)));
  vc.on('warn', e => errori.push(String(e)));
  const dom = new JSDOM(HTML, {
    url: 'https://scia.nautargo.com/' + hash, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      // i dati di prova finiscono il 27 nov 2026: l'orologio dell'app si ferma lì
      const Vero = w.Date;
      class Finto extends Vero { constructor(...a) { super(...(a.length ? a : [ORA])); } static now() { return ORA; } }
      w.Date = Finto;
      w.localStorage.setItem('scia.splash', '0');
      w.matchMedia = q => ({ matches: /min-width:\s*(\d+)/.test(q) ? larghezza >= Number(q.match(/min-width:\s*(\d+)/)[1]) : false, addEventListener() {}, removeEventListener() {} });
      w.innerWidth = larghezza;
      w.fetch = async url => {
        const p = new URL(url, 'https://scia.nautargo.com/').pathname.replace(/^\/dati\//, '');
        const f = path.join(DATI, p);
        if (!fs.existsSync(f)) return { ok: false, status: 404, json: async () => ({}) };
        const testo = fs.readFileSync(f, 'utf8');
        return { ok: true, status: 200, json: async () => JSON.parse(testo) };
      };
      w.scrollTo = () => {};
    }
  });
  const w = dom.window;
  for (let i = 0; i < 100 && !/filoni? si (sono mossi|è mosso)|Nessuna novità/.test(w.document.body.textContent); i++) await aspetta(30);
  await aspetta(50);
  aperte.push(w);
  return { w, d: w.document, errori, va: async h => { w.location.hash = h; await aspetta(40); } };
}
const aperte = [];
test.afterEach(() => { while (aperte.length) aperte.pop().close(); });
const testo = d => d.getElementById('centro').textContent.replace(/\s+/g, ' ');

test('Oggi, Seguiti, Esplora, Preferiti sul telefono, senza stati', async () => {
  const { d, va, errori } = await apri();
  assert.match(testo(d), /Oggi/);
  assert.ok(d.querySelectorAll('.oggi-carta').length >= 3, 'carte dei filoni mossi');
  assert.ok(!d.querySelector('.evento [data-az="annulla"]') && !d.querySelector('.pillola'), 'niente eventi di chiusura né stati');
  assert.ok(!/In corso|Concluso|Fermo da/.test(d.body.textContent));
  assert.equal(d.querySelector('.barra [aria-current]').textContent.trim(), 'Oggi');
  assert.ok(!/[—·]/.test(d.body.textContent), 'niente lineetta lunga ne punto mediano');
  d.querySelector('[data-az="letti-tutto"]').click(); await aspetta(60);
  await va('#/seguiti');
  assert.match(testo(d), /Politica/);
  assert.deepEqual([...d.querySelectorAll('.filtro')].map(b => b.textContent.trim()), ['Tutti', 'Nuovi', '']);
  assert.ok(!d.querySelector('.sg-riga .etichetta.e-o'), 'dopo Tutto letto nessun "nuovo"');
  await va('#/esplora');
  assert.equal(d.querySelectorAll('.cat-riga').length, 9);
  assert.match(testo(d), /Mondo/); assert.ok(!/Esteri/.test(testo(d)));
  await va('#/preferiti');
  assert.match(testo(d), /Tocca la stella/);
  assert.deepEqual(errori, []);
});

test('categoria con albero, sotto-filone con figli, sotto-filone, storia, elenco completo', async () => {
  const { d, w, va, errori } = await apri();
  await va('#/nodo/giustizia');
  assert.ok(d.querySelector('.al-tel svg circle'), 'albero degli eventi della categoria sul telefono');
  await va('#/nodo/' + idDi(PORTO));
  assert.match(testo(d), /Storie/);
  assert.ok(d.querySelector('.linea-sotto svg'), 'linea del tempo del sotto-filone');
  assert.ok(d.querySelectorAll('.verticale .vt-giorno').length >= 2, 'storie raggruppate per giorno');
  const processo = idDi('Processo');
  await va('#/nodo/' + processo);
  assert.match(testo(d), /Parole del filone/);
  d.querySelector('[data-az="nota"]').click(); await aspetta(20);
  assert.ok(d.getElementById('nota'), 'la nota si apre');
  const link = d.querySelector('.vt-voce a');
  await va(link.getAttribute('href'));
  assert.match(testo(d), /Storia del/); assert.match(testo(d), /Togli da Processo/);
  assert.ok(d.querySelector('.lingua.tradotta'), 'notizia tradotta segnalata');
  const orig = d.querySelector('[data-az="originale"]');
  orig.click(); await aspetta(10);
  assert.equal(orig.nextElementSibling.hidden, false);
  await va('#/elenco/' + idDi(PORTO));
  const vecchie = d.querySelector('[data-az="vecchie"]');
  if (vecchie) { vecchie.click(); await aspetta(200); }
  w.scrollTo(0, 0);
  await va('#/oggi'); await va('#/elenco/' + idDi(PORTO));
  const tot = Number(testo(d).match(/(\d+) di (\d+)/)[2]);
  if (d.querySelector('[data-az="altre"]')) { d.querySelector('[data-az="altre"]').click(); await aspetta(20); }
  assert.match(testo(d), new RegExp(`${tot} di ${tot}`));
  d.querySelector('[data-az="elenco-vista"][data-id="notizie"]').click(); await aspetta(20);
  assert.match(testo(d), /Notizie/);
  assert.deepEqual(errori, []);
});

test('correzioni: giusto, nuvoletta, parole del filone, stella', async () => {
  const { d, va, errori } = await apri();
  await va('#/nodo/' + idDi('Processo'));
  const giusto = d.querySelector('[data-az="giusto"]');
  if (giusto) { giusto.click(); await aspetta(40); }
  d.querySelector('#centro [data-az="info"]').click(); await aspetta(10);
  assert.equal(d.getElementById('nuvola').hidden, false);
  assert.match(d.getElementById('nuvola').textContent, /Apri la Guida/);
  d.querySelector('[data-az="parole"]').click(); await aspetta(20);
  assert.match(d.getElementById('foglio').textContent, /Ripristina quelle automatiche/);
  d.getElementById('pf-nuova').value = 'Levante';
  d.getElementById('pf-form').dispatchEvent(new d.defaultView.Event('submit', { cancelable: true })); await aspetta(10);
  d.getElementById('pf-salva').click(); await aspetta(60);
  assert.ok([...d.querySelectorAll('.parola')].some(p => p.textContent === 'Levante'));
  d.querySelector('.testata [data-az="stella"]').click(); await aspetta(40);
  await va('#/preferiti');
  assert.match(testo(d), /Processo/);
  assert.deepEqual(errori, []);
});

test('impostazioni senza "fermo", francese tradotto, fonti con Google News, guida', async () => {
  const { d, va, errori } = await apri();
  await va('#/impostazioni');
  assert.match(testo(d), /All'apertura dell'app/); assert.match(testo(d), /Animazione di apertura/);
  assert.ok(!/Quando è fermo/.test(testo(d)));
  assert.equal(d.querySelector('[data-az="lingua"][data-id="fr"]').getAttribute('aria-pressed'), 'false');
  assert.equal(d.querySelector('[data-az="lingua"][data-id="es"]').getAttribute('aria-pressed'), 'true');
  const sw = d.querySelector('[data-az="splash"]');
  sw.click(); await aspetta(30);
  assert.equal(d.defaultView.localStorage.getItem('scia.splash'), '0');
  await va('#/fonti');
  const righe = [...d.querySelectorAll('.fonte-riga')].map(r => r.textContent.replace(/\s+/g, ' '));
  assert.equal(righe.length, 9);
  for (const f of ['RSI', 'EFE', 'RTVE', 'Reuters']) assert.ok(righe.find(r => r.startsWith(' ' + f) || r.includes(f + ' ')).includes('via Google News'), f);
  await va('#/guida/3');
  assert.match(testo(d), /Seguiti, preferiti e letti/);
  assert.deepEqual(errori, []);
});

test('computer: albero degli eventi, percorso una volta, divisori, selezione e letti', async () => {
  const { d, va, errori } = await apri('#/oggi', 1440);
  const porto = idDi(PORTO);
  await va('#/nodo/' + porto);
  assert.ok(d.querySelector('#esploratore .es-sotto[aria-current="page"]'));
  assert.ok(d.querySelector('#centro .albero svg circle.c'), 'albero degli eventi');
  assert.ok(d.querySelector('#centro .al-et .ar.ev.sel'), 'il sotto-filone aperto è evidenziato');
  assert.ok([...d.querySelectorAll('#centro .nd-perc')].every(e => e.classList.contains('solo-tel')), 'percorso solo nella testata');
  assert.match(d.querySelector('.t-briciole').textContent, /Giustizia/);
  // divisore da tastiera: si allarga e resta
  const div = d.querySelector('.divisore[data-lato="nav"]');
  div.dispatchEvent(new d.defaultView.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await aspetta(30);
  assert.equal(d.getElementById('esploratore').style.width, '306px');
  // selezione con Ctrl e Segna come letti
  const righe = [...d.querySelectorAll('#esploratore [data-az="nav"]')];
  righe[0].dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true, ctrlKey: true })); await aspetta(20);
  d.querySelector('#esploratore [data-az="nav"]:not([aria-selected="true"])').dispatchEvent(new d.defaultView.MouseEvent('click', { bubbles: true, ctrlKey: true })); await aspetta(20);
  assert.match(d.querySelector('.barra-sel').textContent, /2 selezionati/);
  d.querySelector('[data-az="sel-letti"]').click(); await aspetta(60);
  assert.ok(!d.querySelector('.barra-sel'));
  // scala dell'albero
  d.querySelector('.albero [data-az="scala"][data-id="mesi"]').click(); await aspetta(40);
  assert.equal(d.querySelector('.albero [data-az="scala"][data-id="mesi"]').getAttribute('aria-pressed'), 'true');
  const s = d.querySelector('.vt-voce a').getAttribute('href');
  await va(s);
  assert.ok(d.body.classList.contains('con-dettaglio'));
  assert.match(d.getElementById('dettaglio').textContent, /Storia del/);
  assert.match(testo(d), /Porto di Levante/, 'il centro resta sul nodo');
  assert.deepEqual(errori, []);
});
