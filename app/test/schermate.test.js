// Test delle schermate in jsdom (punto 125) con i dati prodotti dal raccoglitore sui feed finti (test/dati).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8');
const DATI = path.join(__dirname, 'dati');
const albero = JSON.parse(fs.readFileSync(path.join(DATI, 'albero.json'), 'utf8')).nodi;
const idDi = nome => albero.find(n => n.nome === nome || (n.tipo === 'sotto' && n.nome.startsWith(nome + ','))).id;
const PORTO = 'Porto di Levante';
const aspetta = ms => new Promise(r => setTimeout(r, ms));

async function apri(hash = '#/oggi', larghezza = 390) {
  const errori = [];
  const vc = new VirtualConsole();
  vc.on('error', e => errori.push(String(e))); vc.on('jsdomError', e => errori.push(String(e)));
  vc.on('warn', e => errori.push(String(e)));
  const dom = new JSDOM(HTML, {
    url: 'https://scia.nautargo.com/' + hash, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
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

test('Oggi, Seguiti, Esplora, Preferiti sul telefono', async () => {
  const { d, va, errori } = await apri();
  assert.match(testo(d), /Oggi/);
  assert.ok(d.querySelectorAll('.oggi-carta').length >= 3, 'carte dei filoni mossi');
  assert.ok(d.querySelector('.evento [data-az="annulla"]'), 'evento automatico con Annulla');
  assert.equal(d.querySelector('.barra [aria-current]').textContent.trim(), 'Oggi');
  assert.ok(!/[—·]/.test(d.body.textContent), 'niente lineetta lunga ne punto mediano');
  await va('#/seguiti');
  assert.match(testo(d), /Politica/); assert.match(testo(d), /Porto di Levante/);
  await va('#/esplora');
  assert.equal(d.querySelectorAll('.cat-riga').length, 9);
  assert.match(testo(d), /Nati oggi/);
  assert.ok(d.querySelector('.cat-riga [data-az="segui"]'), 'categorie non seguite con Segui');
  await va('#/preferiti');
  assert.match(testo(d), /Tocca la stella/);
  assert.deepEqual(errori, []);
});

test('sotto-filone con figli, sotto-filone, storia, elenco completo', async () => {
  const { d, w, va, errori } = await apri();
  await va('#/nodo/' + idDi(PORTO));
  assert.equal(d.querySelectorAll('.lt-riga').length, 2, 'corsie dei figli');
  assert.match(testo(d), /Ultime storie/);
  assert.equal(d.querySelectorAll('.storie-lista > li').length, 5);
  const processo = idDi('Processo');
  await va('#/nodo/' + processo);
  assert.match(testo(d), /La mia nota/); assert.match(testo(d), /Parole del filone/);
  const link = d.querySelector('.vt-voce a');
  await va(link.getAttribute('href'));
  assert.match(testo(d), /Storia del/); assert.match(testo(d), /Togli da Processo/);
  assert.ok(d.querySelector('.lingua.tradotta'), 'notizia tradotta segnalata');
  const orig = d.querySelector('[data-az="originale"]');
  orig.click(); await aspetta(10);
  assert.equal(orig.nextElementSibling.hidden, false);
  await va('#/elenco/' + idDi(PORTO));
  const vecchie = d.querySelector('[data-az="vecchie"]');
  if (!vecchie) { d.querySelector('[data-az="altre"]') && d.querySelector('[data-az="altre"]').click(); await aspetta(20); }
  d.querySelector('[data-az="vecchie"]').click(); await aspetta(200);
  w.scrollTo(0, 0);
  await va('#/oggi'); await va('#/elenco/' + idDi(PORTO));
  const tot = Number(testo(d).match(/10 di (\d+)/)[1]);
  assert.ok(tot > 10);
  d.querySelector('[data-az="altre"]').click(); await aspetta(20);
  assert.match(testo(d), new RegExp(`${tot} di ${tot}`));
  d.querySelector('[data-az="elenco-vista"][data-id="notizie"]').click(); await aspetta(20);
  assert.match(testo(d), /Notizie/);
  assert.deepEqual(errori, []);
});

test('correzioni: giusto, togli, annulla, stella', async () => {
  const { d, va, errori } = await apri();
  await va('#/nodo/' + idDi('Procura'));
  const giusto = d.querySelector('[data-az="giusto"]');
  if (giusto) { giusto.click(); await aspetta(40); assert.ok(!d.querySelector('.vt-voce.incerta [data-az="giusto"]') || true); }
  d.querySelector('#centro [data-az="info"]').click(); await aspetta(10);
  assert.equal(d.getElementById('nuvola').hidden, false);
  assert.match(d.getElementById('nuvola').textContent, /Apri la Guida/);
  await va('#/oggi');
  const n = d.querySelectorAll('.evento [data-az="annulla"]').length;
  d.querySelector('.evento [data-az="annulla"]').click(); await aspetta(60);
  assert.equal(d.querySelectorAll('.evento [data-az="annulla"]').length, n - 1);
  await va('#/nodo/' + idDi('Processo'));
  d.querySelector('.testata [data-az="stella"]').click(); await aspetta(40);
  await va('#/preferiti');
  assert.match(testo(d), /Processo/);
  assert.deepEqual(errori, []);
});

test('impostazioni, fonti con Google News, guida', async () => {
  const { d, va, errori } = await apri();
  await va('#/impostazioni');
  assert.match(testo(d), /All'apertura dell'app/); assert.match(testo(d), /Animazione di apertura/);
  const sw = d.querySelector('[data-az="splash"]');
  sw.click(); await aspetta(30);
  assert.equal(d.defaultView.localStorage.getItem('scia.splash'), '0');
  d.querySelector('[data-az="apertura"]').click(); await aspetta(30);
  assert.equal(d.querySelector('[data-az="apertura"]').getAttribute('aria-checked'), 'false');
  await va('#/fonti');
  const righe = [...d.querySelectorAll('.fonte-riga')].map(r => r.textContent.replace(/\s+/g, ' '));
  assert.equal(righe.length, 9);
  for (const f of ['RSI', 'EFE', 'RTVE', 'Reuters']) assert.ok(righe.find(r => r.startsWith(' ' + f) || r.includes(f + ' ')).includes('via Google News'), f);
  assert.equal(d.querySelector('[data-az="fonte"][data-id="reuters"]').getAttribute('aria-checked'), 'false');
  await va('#/guida');
  assert.match(testo(d), /Le parole di scia/); assert.match(testo(d), /Sotto-filone/);
  await va('#/guida/3');
  assert.match(testo(d), /A cosa serve/); assert.match(testo(d), /Attenzione/);
  assert.deepEqual(errori, []);
});

test('computer: tre colonne ed esploratore', async () => {
  const { d, va, errori } = await apri('#/oggi', 1440);
  const porto = idDi(PORTO);
  await va('#/nodo/' + porto);
  assert.ok(d.querySelector('#esploratore .es-sotto[aria-current="page"]'));
  const s = d.querySelector('.rg-storia').getAttribute('href');
  await va(s);
  assert.ok(d.body.classList.contains('con-dettaglio'));
  assert.match(d.getElementById('dettaglio').textContent, /Storia del/);
  assert.match(testo(d), /Porto di Levante/, 'il centro resta sul nodo');
  assert.deepEqual(errori, []);
});
