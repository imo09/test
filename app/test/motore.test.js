// Test del motore (punto 125): fermo, stati dei genitori, correzioni, Oggi, copia di sicurezza.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const Motore = require('../src/30-motore.js');
const PAR = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'raccoglitore', 'parametri.json'), 'utf8')).app;

const G = 86400000;
const ADESSO = new Date('2026-11-27T08:00:00Z').getTime();
const giorni = n => new Date(ADESSO - n * G).toISOString().replace(/\.\d+Z$/, 'Z');
// vettori finti: direzione fissa in base64 (384 byte int8)
const vec = k => { const b = Buffer.alloc(384); b[k] = 127; b[(k + 1) % 384] = 60; return b.toString('base64'); };

function dati(extra = {}) {
  const nodi = [
    { id: 'giustizia', tipo: 'categoria', nome: 'Giustizia', gen: null, stato: 'in corso', o: 0 },
    { id: 'politica', tipo: 'categoria', nome: 'Politica', gen: null, stato: 'in corso', o: 1 },
    { id: 'giustizia.inchieste', tipo: 'filone', nome: 'Inchieste', gen: 'giustizia', stato: 'in corso', o: 2 },
    { id: 'politica.italia', tipo: 'filone', nome: 'Italia', gen: 'politica', stato: 'in corso', o: 3 },
    { id: 'porto', tipo: 'sotto', nome: 'Porto di Levante, appalti', gen: 'giustizia.inchieste', stato: 'in corso', nato: giorni(80), alias: ['vecchio'], parole: [] },
    { id: 'indagini', tipo: 'sotto', nome: 'Indagini', gen: 'porto', stato: 'concluso', nato: giorni(70), chiuso_il: giorni(20), chiusa: 's2' },
    { id: 'processo', tipo: 'sotto', nome: 'Processo', gen: 'porto', stato: 'in corso', nato: giorni(30) },
    { id: 'risarcimenti', tipo: 'sotto', nome: 'Risarcimenti', gen: 'porto', stato: 'in corso', nato: giorni(90) },
    { id: 'legge', tipo: 'sotto', nome: 'Legge elettorale', gen: 'politica.italia', stato: 'in corso', nato: giorni(40), chiuso_il: giorni(10), riaperto_il: giorni(0.2) }
  ];
  const storie = [
    { id: 's1', t: 'Perquisizioni nel porto', tl: 'it', n: ['n1'], nf: 2, p: giorni(70), u: giorni(70), v: vec(1), s: [{ id: 'indagini', c: 0.8, m: 'sicura' }, { id: 'porto', c: 0.8, m: 'sicura' }] },
    { id: 's2', t: 'Chiuse le indagini', tl: 'it', n: ['n2'], nf: 2, p: giorni(20), u: giorni(20), v: vec(2), s: [{ id: 'indagini', c: 0.9, m: 'sicura' }] },
    { id: 's3', t: 'Prima udienza del processo', tl: 'it', n: ['n3'], nf: 3, p: giorni(30), u: giorni(30), v: vec(3), s: [{ id: 'processo', c: 0.8, m: 'sicura' }] },
    { id: 's4', t: 'Rinviata la terza udienza', tl: 'it', n: ['n4', 'n5'], nf: 2, p: giorni(1), u: giorni(0.5), v: vec(4), s: [{ id: 'processo', c: 0.66, m: 'incerta' }, { id: 'vecchio', c: 0.7, m: 'sicura' }] },
    { id: 's5', t: 'Il Comune chiede i danni', tl: 'it', n: ['n6'], nf: 1, p: giorni(80), u: giorni(80), v: vec(5), s: [{ id: 'risarcimenti', c: 0.8, m: 'sicura' }] },
    { id: 's6', t: 'Danni, seconda richiesta', tl: 'it', n: ['n7'], nf: 1, p: giorni(70), u: giorni(70), v: vec(6), s: [{ id: 'risarcimenti', c: 0.8, m: 'sicura' }] },
    { id: 's7', t: 'Danni, terza richiesta', tl: 'it', n: ['n8'], nf: 1, p: giorni(60), u: giorni(60), v: vec(7), s: [{ id: 'risarcimenti', c: 0.8, m: 'sicura' }] },
    { id: 's8', t: 'Firme per il referendum', tl: 'it', n: ['n9'], nf: 2, p: giorni(0.2), u: giorni(0.2), v: vec(8), s: [{ id: 'legge', c: 0.75, m: 'sicura' }] }
  ];
  const notizie = [
    { id: 'n1', f: 'ansa', l: 'it', t: 'Perquisizioni nel porto', u: 'https://x/1', d: giorni(70) },
    { id: 'n2', f: 'ansa', l: 'it', t: 'Chiuse le indagini', u: 'https://x/2', d: giorni(20) },
    { id: 'n3', f: 'ansa', l: 'it', t: 'Prima udienza del processo', u: 'https://x/3', d: giorni(30) },
    { id: 'n4', f: 'ansa', l: 'it', t: 'Rinviata la terza udienza', u: 'https://x/4', d: giorni(0.5) },
    { id: 'n5', f: 'dw', l: 'de', t: 'Anhörung vertagt', it: { t: 'Udienza rinviata' }, u: 'https://x/5', d: giorni(0.6) },
    { id: 'n6', f: 'ansa', l: 'it', t: 'Il Comune chiede i danni', u: 'https://x/6', d: giorni(80) },
    { id: 'n7', f: 'ansa', l: 'it', t: 'Danni, seconda richiesta', u: 'https://x/7', d: giorni(70) },
    { id: 'n8', f: 'ansa', l: 'it', t: 'Danni, terza richiesta', u: 'https://x/8', d: giorni(60) },
    { id: 'n9', f: 'ansa', l: 'it', t: 'Firme per il referendum', u: 'https://x/9', d: giorni(0.2) }
  ];
  const fonti = [{ id: 'ansa', nome: 'ANSA', predefinita: true }, { id: 'dw', nome: 'Deutsche Welle', predefinita: true }];
  const D = {
    nodi: new Map(nodi.map(n => [n.id, n])), storie: new Map(storie.map(s => [s.id, s])), notizie: new Map(notizie.map(n => [n.id, n])),
    fonti, par: PAR, adesso: ADESSO, scelte: Motore.scelteVuote(PAR), imp: Motore.impostazioniVuote(fonti)
  };
  Object.assign(D.scelte, extra.scelte || {});
  Object.assign(D.imp, extra.imp || {});
  return D;
}

test('fermo: soglia dal ritmo, fra 14 e 45 giorni, con attesa', () => {
  const I = Motore.indice(dati());
  const r = Motore.stato(I, 'risarcimenti');
  assert.equal(r.stato, 'fermo');            // ritmo 10 giorni -> soglia 20; tace da 60
  assert.equal(r.soglia, 20);
  assert.equal(r.giorni, 60);
  assert.equal(Motore.stato(Motore.indice(dati({ imp: { fermo: 30 } })), 'risarcimenti').soglia, 30);
  const att = dati({ scelte: { attese: { risarcimenti: giorni(-10) } } });
  assert.equal(Motore.stato(Motore.indice(att), 'risarcimenti').stato, 'in corso');
  assert.equal(Motore.stato(I, 'processo').stato, 'in corso');
});

test('stati dei genitori e annulla delle chiusure', () => {
  const I = Motore.indice(dati());
  assert.equal(Motore.stato(I, 'indagini').stato, 'concluso');
  assert.equal(Motore.stato(I, 'porto').stato, 'in corso');   // almeno un figlio in corso
  const D = dati({ scelte: { annulla: { indagini: { tipo: 'concluso', il: giorni(20) } } } });
  assert.equal(Motore.stato(Motore.indice(D), 'indagini').stato, 'fermo');   // non piu concluso: tace da 20 giorni
  const D2 = dati({ scelte: { annulla: { legge: { tipo: 'riaperto', il: giorni(0.2) } } } });
  assert.equal(Motore.stato(Motore.indice(D2), 'legge').stato, 'concluso');
});

test('alias, giusto, sposta, togli e impara dalle correzioni', () => {
  let I = Motore.indice(dati());
  assert.ok(Motore.storieDi(I, 'porto', false).some(s => s.id === 's4'));   // alias "vecchio" -> porto
  assert.equal(Motore.assegnazione(I, 's4', 'processo').m, 'incerta');
  I = Motore.indice(dati({ scelte: { giuste: ['s4|processo'] } }));
  assert.equal(Motore.assegnazione(I, 's4', 'processo').m, 'sicura');
  I = Motore.indice(dati({ scelte: { sposta: { s3: { da: 'processo', a: 'legge' } } } }));
  assert.ok(!Motore.storieDi(I, 'processo').some(s => s.id === 's3'));
  assert.ok(Motore.storieDi(I, 'legge').some(s => s.id === 's3'));
  I = Motore.indice(dati({ scelte: { tolte: ['s5|risarcimenti'] } }));
  assert.ok(!Motore.storieDi(I, 'risarcimenti').some(s => s.id === 's5'));
  // impara: s6 identica a s5 spostata da risarcimenti a processo
  const D = dati({ scelte: { sposta: { s5: { da: 'risarcimenti', a: 'processo' } } } });
  D.storie.get('s6').v = D.storie.get('s5').v;
  I = Motore.indice(D);
  assert.ok(Motore.storieDi(I, 'processo', false).some(s => s.id === 's6'));
  assert.ok(!Motore.storieDi(I, 'risarcimenti', false).some(s => s.id === 's6'));
});

test('seguiti: un ramo seguito porta con se i sotto-filoni, le eccezioni restano', () => {
  const D = dati();
  const I = Motore.indice(D);
  assert.ok(Motore.seguito(I, 'processo'));
  Motore.segui(I, 'risarcimenti', false);
  assert.equal(Motore.seguito(I, 'risarcimenti'), false);
  assert.equal(Motore.statoSegui(I, 'giustizia'), 'in parte');
  Motore.segui(I, 'giustizia', true);
  assert.equal(Motore.statoSegui(I, 'giustizia'), 'seguita');
  assert.ok(Motore.seguito(I, 'risarcimenti'));
});

test('Oggi: carte dal piu recente, niente doppioni padre-figlio, eventi e frase', () => {
  const I = Motore.indice(dati());
  const o = Motore.oggi(I, giorni(1.5));
  assert.deepEqual(o.carte.map(c => c.id), ['legge', 'processo']);
  assert.ok(o.carte[0].riaperto);
  assert.ok(o.eventi.some(e => e.tipo === 'riaperto' && e.id === 'legge'));
  assert.equal(o.frase, '2 filoni si sono mossi da ' + Motore.daQuando(giorni(1.5), ADESSO).slice(3) + '.');
  const vuoto = Motore.oggi(I, giorni(0.01));
  assert.match(vuoto.frase, /^Nessuna novità dalle \d\d:\d\d\.$/);
});

test('lingue e fonti: traduzione segnalata, lingue nascoste, fonti spente', () => {
  const D = dati({ imp: { lingueOriginali: ['it'] } });
  const I = Motore.indice(D);
  const s = D.storie.get('s4');
  assert.equal(Motore.notizieVisibili(I, s).length, 2);
  D.storie.get('s4').t = 'Anhörung vertagt';
  const t = Motore.titolo(I, s);
  assert.equal(t.t, 'Udienza rinviata'); assert.equal(t.tradotto, 'de');
  const I2 = Motore.indice(dati({ imp: { altreLingue: 'nascondi', lingueOriginali: ['it'] } }));
  assert.equal(Motore.notizieVisibili(I2, s).length, 1);
  const I3 = Motore.indice(dati({ imp: { fonti: { ansa: false, dw: true } } }));
  assert.equal(Motore.fontiVisibili(I3, s), 1);
});

test('ricerca, Markdown e copia di sicurezza senza doppioni', () => {
  const D = dati();
  const I = Motore.indice(D);
  assert.ok(Motore.cerca(I, 'udienza').storie.some(s => s.id === 's4'));
  assert.ok(Motore.cerca(I, 'udienza rinviata').storie.some(s => s.id === 's4'));   // anche nei titoli tradotti
  assert.ok(Motore.cerca(I, 'levante').nodi.includes('porto'));
  const md = Motore.markdown(I, 'processo');
  assert.match(md, /^# Processo\n/); assert.match(md, /\[Rinviata la terza udienza\]\(https:\/\/x\/4\)/);
  D.scelte.stelle = ['s1']; D.scelte.note = { processo: 'nota' };
  const c = JSON.parse(JSON.stringify(Motore.copia(I)));
  const r = Motore.unisciCopia(D, c, 'unisci');
  assert.deepEqual(r.scelte.stelle, ['s1']);
  assert.equal(new Set(r.scelte.seguiti).size, r.scelte.seguiti.length);
  const r2 = Motore.unisciCopia({ ...D, scelte: Motore.scelteVuote(PAR) }, c, 'sostituisci');
  assert.equal(r2.scelte.note.processo, 'nota');
  assert.throws(() => Motore.unisciCopia(D, { app: 'altro' }, 'unisci'));
});

test('scala del tempo: l anno e sempre scritto', () => {
  const m = Motore.scala('mesi', giorni(400), ADESSO);
  assert.equal(m.tacche.length, 12);
  assert.ok(m.anni.length === 2 && m.anni.every(a => /^\d{4}$/.test(a.et)));
  assert.equal(Motore.scala('settimane', giorni(10), ADESSO).tacche.length, 12);
  assert.ok(Motore.scala('anni', giorni(800), ADESSO).tacche.length >= 3);
});
