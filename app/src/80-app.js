/* 80-app: avvio, rotte, disegno, azioni, aggiornamento, apertura animata. */
const S = {
  I: null, D: { nodi: new Map(), storie: new Map(), notizie: new Map(), fonti: [], fontiStato: {}, scelte: null, imp: null, par: PARAMETRI, adesso: new Date() },
  meta: {}, rotta: { nome: 'oggi' }, tab: 'oggi', centro: 'oggi', rif: null, aggiornando: false, errore: null, ultimoOk: false,
  filtroSeguiti: 'tutti', vistaPref: 'tutti', elencoVista: 'storie', elencoQuanti: 10, scala: 'mesi', aperte: new Set(), q: '', paroleAperte: true
};
const ls = { get: k => { try { return localStorage.getItem('scia.' + k); } catch (e) { return null; } },
             set: (k, v) => { try { localStorage.setItem('scia.' + k, v); } catch (e) { /* niente */ } } };

// ---------- tema e apertura animata (prima del primo disegno) ----------
function applicaTema(t) {
  const scuro = t === 'scuro' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro';
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = scuro ? '#0E1D2A' : '#F9FBFA';
}
applicaTema(ls.get('tema') || 'auto');
const AVVIO = document.getElementById('avvio');
if (AVVIO && ls.get('splash') !== '0') {
  AVVIO.innerHTML = `<div class="av-corpo" role="img" aria-label="scia, by nautargo">${segno(132, true)}<div class="av-nome">scia</div><div class="av-by">by <b>nautargo</b></div></div>`;
  AVVIO.hidden = false;
  const via = () => { AVVIO.classList.add('via'); setTimeout(() => AVVIO.remove(), 400); };
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(via, ridotto ? 700 : 2400);
  AVVIO.addEventListener('click', via);
} else if (AVVIO) AVVIO.remove();

// ---------- dati ----------
async function caricaArchivio() {
  await Archivio.apri();
  const [nodi, storie, notizie, fonti, fontiStato, scelte, imp, meta] = await Promise.all([
    Archivio.tutti('nodi'), Archivio.tutti('storie'), Archivio.tutti('notizie'), Archivio.leggi('fonti', []),
    Archivio.leggi('fontiStato', {}), Archivio.leggi('scelte', null), Archivio.leggi('impostazioni', null), Archivio.leggi('meta', {})]);
  const D = S.D;
  D.nodi = new Map(nodi.map(n => [n.id, n]));
  D.storie = new Map(storie.map(s => [s.id, s]));
  D.notizie = new Map(notizie.map(n => [n.id, n]));
  D.fonti = fonti; D.fontiStato = fontiStato;
  D.scelte = { ...Motore.scelteVuote(D.par), ...(scelte || {}) };
  D.imp = { ...Motore.impostazioniVuote(fonti), ...(imp || {}) };
  fonti.forEach(f => { if (!(f.id in D.imp.fonti)) D.imp.fonti[f.id] = !!f.predefinita; });
  S.meta = meta || {};
  S.scala = D.imp.scala || 'mesi';
}
const salvaScelte = () => Archivio.scrivi('scelte', S.D.scelte);
function salvaImp() {
  ls.set('tema', S.D.imp.tema); ls.set('splash', S.D.imp.splash ? '1' : '0');
  return Archivio.scrivi('impostazioni', S.D.imp);
}
function reindicizza() { S.D.adesso = new Date(); S.I = Motore.indice(S.D); }

/** Riferimento di Oggi: l'apertura precedente (una nuova apertura dopo N minuti di pausa). */
function registraApertura() {
  const ora = Date.now(), ultima = Number(ls.get('visto') || 0), rif = ls.get('rif');
  if (!ultima || ora - ultima > S.D.par.minuti_nuova_apertura * 60000) {
    if (ultima) ls.set('rif', new Date(ultima).toISOString());
  }
  S.rif = ls.get('rif') || rif || null;
  ls.set('visto', String(ora));
}

let timer = null;
async function aggiorna(manuale = false) {
  if (S.aggiornando) return;
  S.aggiornando = true; S.errore = null; disegnaTestata();
  try {
    const esito = await Dati.aggiorna(Archivio, S.meta, S.D.par);
    await caricaArchivio();
    reindicizza();
    await pulisci();
    S.ultimoOk = true;
    if (manuale) avviso(esito.nuoveStorie ? `${plurale(esito.nuoveStorie, 'storia nuova', 'storie nuove')}` : 'Nessuna storia nuova');
  } catch (e) {
    S.errore = navigator.onLine === false ? 'Sei offline: mostro le storie già scaricate.' : 'Aggiornamento non riuscito, riprovo più tardi.';
    console.warn('aggiornamento:', e.message);
  }
  S.aggiornando = false;
  disegna();
  programma();
}
function programma() {
  clearTimeout(timer);
  const min = S.D.imp.intervallo;
  if (min > 0) timer = setTimeout(() => aggiorna(), min * 60000);
}
/** Storie non seguite e senza stella oltre i giorni previsti lasciano il dispositivo (punto 63). */
async function pulisci() {
  const via = [...S.D.storie.values()].filter(s => !Motore.daTenere(S.I, s));
  if (!via.length) return;
  const tenute = new Set([...S.D.storie.values()].filter(s => !via.includes(s)).flatMap(s => s.n || []));
  const notizie = [...S.D.notizie.keys()].filter(id => !tenute.has(id));
  await Archivio.togli('storie', via.map(s => s.id));
  await Archivio.togli('notizie', notizie);
  via.forEach(s => S.D.storie.delete(s.id)); notizie.forEach(id => S.D.notizie.delete(id));
  reindicizza();
}

// ---------- rotte ----------
function leggiRotta() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  const nome = p[0] || 'oggi';
  const r = { nome, id: p[1] ? decodeURIComponent(p[1]) : null, da: p[2] ? decodeURIComponent(p[2]) : null };
  if (r.nome === 'guida' && r.id) r.id = Number(r.id);
  return r;
}
function suRotta() {
  const r = leggiRotta(), prima = S.rotta;
  S.rotta = r;
  if (['oggi', 'seguiti', 'preferiti', 'esplora'].includes(r.nome)) S.tab = r.nome;
  if (r.nome !== 'storia') S.centro = location.hash.replace(/^#\/?/, '') || 'oggi';
  if (r.nome === 'elenco' && (prima.nome !== 'elenco' || prima.id !== r.id)) S.elencoQuanti = S.D.imp.perVolta;
  if (r.nome === 'nodo' && Motore.nodo(S.I, r.id)) S.aperte.add(Motore.categoria(S.I, r.id));
  chiudiNuvola(); chiudiFoglio();
  disegna();
  if (prima.nome !== r.nome || prima.id !== r.id) { const c = document.getElementById('centro'); if (c && !(r.nome === 'storia' && largo())) c.scrollTop = 0; window.scrollTo(0, 0); }
}
const largo = () => matchMedia('(min-width: 700px)').matches;

function vistaPer(r) {
  switch (r.nome) {
    case 'seguiti': return vistaSeguiti();
    case 'preferiti': return vistaPreferiti();
    case 'esplora': return vistaEsplora();
    case 'nodo': return vistaNodo(r.id);
    case 'elenco': return vistaElenco(r.id);
    case 'storia': return vistaStoria(r.id, r.da);
    case 'impostazioni': return vistaImpostazioni();
    case 'fonti': return vistaFonti();
    case 'guida': return vistaGuida(r.id);
    case 'dati': return vistaDati();
    default: return vistaOggi();
  }
}

// ---------- disegno ----------
let guscio = null;
function disegnaTestata() { const t = document.getElementById('testata'); if (t && S.I) t.innerHTML = testata(); }
function disegna() {
  if (!S.I) return;
  const app = document.getElementById('app');
  if (!guscio) {
    app.innerHTML = '<header class="testata" id="testata"></header><div class="corpo"><aside class="esploratore solo-pc" id="esploratore" aria-label="Esploratore dei filoni"></aside><main id="centro" tabindex="-1"></main><aside class="dettaglio" id="dettaglio" aria-label="Storia scelta"></aside></div><nav class="barra solo-tel" id="barra" aria-label="Sezioni"></nav><div id="nuvola" class="nuvola" role="dialog" hidden></div><div id="foglio" class="foglio" hidden></div><div id="avviso" class="avviso" role="status" aria-live="polite"></div>';
    guscio = true;
  }
  const r = S.rotta, pc = largo();
  document.body.dataset.rotta = r.nome;
  disegnaTestata();
  document.getElementById('barra').innerHTML = barra();
  const centro = document.getElementById('centro'), det = document.getElementById('dettaglio');
  const attivo = document.activeElement && document.activeElement.id;
  if (pc && r.nome === 'storia') {
    centro.innerHTML = vistaPer(leggiDa(S.centro));
    det.innerHTML = vistaStoria(r.id, r.da, true);
    det.hidden = false;
  } else {
    centro.innerHTML = vistaPer(r);
    det.innerHTML = ''; det.hidden = true;
  }
  document.body.classList.toggle('con-dettaglio', pc && r.nome === 'storia');
  if (pc) document.getElementById('esploratore').innerHTML = esploratore();
  if (attivo && /^cerca/.test(attivo)) { const el = document.getElementById(attivo); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
}
function leggiDa(h) {
  const p = (h || 'oggi').split('/');
  return { nome: p[0] || 'oggi', id: p[1] ? decodeURIComponent(p[1]) : null, da: p[2] || null };
}

// ---------- nuvolette, fogli, avvisi ----------
function chiudiNuvola() {
  const n = document.getElementById('nuvola');
  if (n && !n.hidden) { n.hidden = true; document.querySelectorAll('[data-az="info"][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
}
function apriNuvola(btn, k) {
  const n = document.getElementById('nuvola'), i = INFO[k];
  if (!n.hidden && btn.getAttribute('aria-expanded') === 'true') return chiudiNuvola();
  chiudiNuvola();
  n.innerHTML = (i.legenda ? legenda() : `<p>${esc(i.t)}</p>`) + `<a href="#/guida/${i.g}" class="link-o">Apri la Guida</a>`;
  n.setAttribute('aria-label', i.titolo || 'Informazioni');
  n.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  const b = btn.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
  n.style.width = w + 'px';
  n.style.left = Math.max(12, Math.min(innerWidth - w - 12, b.right - w)) + 'px';
  const h = n.offsetHeight;
  n.style.top = (b.bottom + 8 + h > innerHeight - 8 ? Math.max(8, b.top - h - 8) : b.bottom + 8) + 'px';
}
function apriFoglio(html, etichetta) {
  const f = document.getElementById('foglio');
  f.innerHTML = `<div class="fg-velo" data-az="chiudi-foglio"></div><div class="fg-corpo" role="dialog" aria-modal="true" aria-label="${esc(etichetta)}">${html}</div>`;
  f.hidden = false;
  const primo = f.querySelector('input, textarea, button:not(.fg-velo)');
  if (primo) primo.focus();
}
function chiudiFoglio() { const f = document.getElementById('foglio'); if (f) { f.hidden = true; f.innerHTML = ''; } }
let avvisoT = null;
function avviso(testo, annulla) {
  const a = document.getElementById('avviso');
  if (!a) return;
  a.innerHTML = `<span>${esc(testo)}</span>${annulla ? '<button type="button" class="btn-testo" data-az="annulla-ultimo">Annulla</button>' : ''}`;
  a.classList.add('su');
  S.annullaUltimo = annulla || null;
  clearTimeout(avvisoT);
  avvisoT = setTimeout(() => a.classList.remove('su'), annulla ? 6000 : 2800);
}

/** Scelta di un nodo (Sposta, Unisci con, Sposta in). */
function sceltaNodo(titolo, filtro, fatto) {
  const I = S.I;
  const voci = q => {
    const k = q.trim().toLowerCase();
    let html = '';
    for (const cat of Motore.figli(I, null)) {
      const nodi = Motore.discendenti(I, cat.id).map(id => S.D.nodi.get(id)).filter(n => filtro(n) && (!k || Motore.nome(I, n.id).toLowerCase().includes(k)));
      if (!nodi.length) continue;
      html += `<h3 class="sezione">${quadratino(cat.id, 20)}${esc(cat.nome)}</h3>` + nodi.map(n => `<button type="button" class="fg-voce" data-az="scegli" data-id="${n.id}" style="padding-left:${12 + (Motore.antenati(I, n.id).length - 1) * 14}px">${n.tipo === 'filone' ? ico('ramo', 15) : segnoStato(Motore.stato(I, n.id).stato)}${esc(Motore.nome(I, n.id))}</button>`).join('');
    }
    return html || '<p class="vuoto">Nessun filone.</p>';
  };
  apriFoglio(`<h2>${esc(titolo)}</h2><label class="ricerca">${ico('cerca', 18)}<input type="search" id="fg-cerca" placeholder="Cerca un filone" aria-label="Cerca un filone" autocomplete="off"></label><div class="fg-lista" id="fg-lista">${voci('')}</div><button type="button" class="btn-bordo largo" data-az="chiudi-foglio">Annulla</button>`, titolo);
  S.sceltaNodo = fatto;
  document.getElementById('fg-cerca').addEventListener('input', e => { document.getElementById('fg-lista').innerHTML = voci(e.target.value); });
}
function chiedi(titolo, campo, valore, fatto, tipo = 'text') {
  apriFoglio(`<h2>${esc(titolo)}</h2><form id="fg-form"><label class="campo"><span>${esc(campo)}</span><input type="${tipo}" id="fg-valore" value="${esc(valore || '')}" required></label><div class="riga-btn"><button type="button" class="btn-bordo" data-az="chiudi-foglio">Annulla</button><button type="submit" class="btn-scuro">Fatto</button></div></form>`, titolo);
  document.getElementById('fg-form').addEventListener('submit', e => { e.preventDefault(); fatto(document.getElementById('fg-valore').value.trim()); chiudiFoglio(); });
}
function conferma(titolo, testo, bottone, fatto) {
  apriFoglio(`<h2>${esc(titolo)}</h2><p class="serif">${esc(testo)}</p><div class="riga-btn"><button type="button" class="btn-bordo" data-az="chiudi-foglio">Annulla</button><button type="button" class="btn-scuro" id="fg-ok">${esc(bottone)}</button></div>`, titolo);
  document.getElementById('fg-ok').addEventListener('click', () => { chiudiFoglio(); fatto(); });
}
function scarica(nome, testo, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([testo], { type: tipo }));
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- correzioni ----------
async function cambia(fn, testo) {
  const prima = JSON.stringify(S.D.scelte);
  fn(S.D.scelte);
  await salvaScelte();
  reindicizza(); disegna();
  if (testo) avviso(testo, async () => { S.D.scelte = JSON.parse(prima); await salvaScelte(); reindicizza(); disegna(); });
}
function spostaStoria(sid, da) {
  sceltaNodo('Sposta la storia in', n => n.tipo === 'sotto' || n.tipo === 'filone', a => cambia(sc => {
    const prima = sc.sposta[sid];
    sc.sposta[sid] = { da: (prima && prima.da) || da || ((Motore.doveSta(S.I, sid)[0] || {}).id) || a, a };
  }, `Spostata in ${Motore.nome(S.I, a)}`));
}
function menuNodo(id) {
  const I = S.I, n = Motore.nodo(I, id), seg = Motore.seguito(I, id);
  const voci = [];
  if (n.tipo !== 'categoria') voci.push(['rinomina', 'matita', 'Rinomina']);
  if (n.tipo === 'sotto') voci.push(['unisci', 'ramo', 'Unisci con'], ['sposta-nodo', 'sposta', 'Sposta in']);
  voci.push(['segui', seg ? 'meno' : 'piu', seg ? 'Non seguire' : 'Segui']);
  if (n.tipo !== 'categoria') voci.push(['nascondi', 'chiudi', 'Nascondi']);
  if (n.tipo === 'sotto') voci.push(['aspetta', 'calendario', 'Aspetta fino al']);
  if (n.tipo !== 'categoria') voci.push(['markdown', 'scarica', 'Esporta in Markdown']);
  apriFoglio(`<h2>${esc(Motore.nome(I, id))}</h2><div class="fg-lista">${voci.map(([az, i, t]) => `<button type="button" class="fg-voce" data-az="${az}" data-id="${n.id}">${ico(i, 18)}${t}</button>`).join('')}</div><button type="button" class="btn-bordo largo" data-az="chiudi-foglio">Chiudi</button>`, 'Azioni del filone');
}

const AZIONI = {
  info: (b) => apriNuvola(b, b.dataset.id),
  'apri-cat': (b) => { const id = b.dataset.id; S.aperte.has(id) ? S.aperte.delete(id) : S.aperte.add(id); disegna(); },
  filtro: (b) => { S.filtroSeguiti = b.dataset.id; disegna(); },
  pref: (b) => { S.vistaPref = b.dataset.id; disegna(); },
  scala: async (b) => { S.scala = S.D.imp.scala = b.dataset.id; await salvaImp(); disegna(); },
  stella: (b) => cambia(() => Motore.cambiaStella(S.I, b.dataset.id)),
  segui: (b) => { const id = b.dataset.id, si = !Motore.seguito(S.I, id); chiudiFoglio(); cambia(() => Motore.segui(S.I, id, si), si ? `Segui ${Motore.nome(S.I, id)}` : `Non segui più ${Motore.nome(S.I, id)}`); },
  giusto: (b) => cambia(sc => { sc.giuste = [...new Set([...sc.giuste, `${b.dataset.id}|${b.dataset.x}`])]; }, 'Segnata come giusta'),
  sposta: (b) => spostaStoria(b.dataset.id, b.dataset.x),
  togli: (b) => cambia(sc => { sc.tolte = [...new Set([...sc.tolte, `${b.dataset.id}|${b.dataset.x}`])]; }, `Tolta da ${Motore.nome(S.I, b.dataset.x)}`),
  annulla: (b) => { const n = Motore.nodo(S.I, b.dataset.id); cambia(sc => { sc.annulla[n.id] = { tipo: b.dataset.x, il: b.dataset.x === 'concluso' ? n.chiuso_il : n.riaperto_il }; }, b.dataset.x === 'concluso' ? 'Chiusura annullata' : 'Riapertura annullata'); },
  'annulla-ultimo': () => { const f = S.annullaUltimo; document.getElementById('avviso').classList.remove('su'); if (f) f(); },
  menu: (b) => menuNodo(b.dataset.id),
  'menu-storia': (b) => {
    const sid = b.dataset.id, da = b.dataset.x;
    apriFoglio(`<h2>Storia</h2><div class="fg-lista"><button type="button" class="fg-voce" data-az="sposta" data-id="${sid}" data-x="${da}">${ico('sposta', 18)}Sposta</button>${da ? `<button type="button" class="fg-voce" data-az="togli" data-id="${sid}" data-x="${da}">${ico('meno', 18)}Togli da ${esc(Motore.nome(S.I, da))}</button>` : ''}</div><button type="button" class="btn-bordo largo" data-az="chiudi-foglio">Chiudi</button>`, 'Azioni della storia');
  },
  rinomina: (b) => { const id = b.dataset.id; chiedi('Rinomina', 'Nuovo nome', Motore.nome(S.I, id), v => v && cambia(sc => { sc.rinomine[S.I.vero(id)] = v; }, 'Nome cambiato')); },
  unisci: (b) => { const id = S.I.vero(b.dataset.id); sceltaNodo('Unisci con', n => n.tipo === 'sotto' && n.id !== id && !Motore.discendenti(S.I, id).includes(n.id), a => cambia(sc => { sc.unioni[id] = a; }, `Unito con ${Motore.nome(S.I, a)}`).then(() => { location.hash = '#/nodo/' + a; })); },
  'sposta-nodo': (b) => { const id = S.I.vero(b.dataset.id); sceltaNodo('Sposta in', n => (n.tipo === 'filone' || n.tipo === 'sotto') && n.id !== id && !Motore.discendenti(S.I, id).includes(n.id), a => cambia(sc => { sc.spostaNodo[id] = a; }, `Spostato in ${Motore.nome(S.I, a)}`)); },
  nascondi: (b) => { const id = S.I.vero(b.dataset.id); chiudiFoglio(); cambia(sc => { sc.nascosti = [...new Set([...sc.nascosti, id])]; }, 'Nascosto').then(() => { location.hash = '#/' + S.tab; }); },
  aspetta: (b) => { const id = S.I.vero(b.dataset.id); const d = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10); chiedi('Aspetta fino al', 'Fino a questa data non diventa fermo', (S.D.scelte.attese[id] || d).slice(0, 10), v => cambia(sc => { if (v) sc.attese[id] = v; else delete sc.attese[id]; }, v ? `Aspetto fino al ${data(v)}` : 'Attesa tolta'), 'date'); },
  markdown: (b) => { chiudiFoglio(); scarica(`scia-${slug(Motore.nome(S.I, b.dataset.id))}.md`, Motore.markdown(S.I, b.dataset.id), 'text/markdown'); },
  parole: (b) => { const id = S.I.vero(b.dataset.id), n = S.D.nodi.get(id); chiedi('Parole del filone', 'Separate da virgole', (S.D.scelte.parole[id] || n.parole || []).join(', '), v => cambia(sc => { sc.parole[id] = v.split(',').map(x => x.trim()).filter(Boolean); }, 'Parole aggiornate')); },
  scegli: (b) => { const f = S.sceltaNodo; chiudiFoglio(); if (f) f(b.dataset.id); },
  'chiudi-foglio': () => chiudiFoglio(),
  originale: (b) => { const p = b.nextElementSibling; p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); b.textContent = p.hidden ? 'Mostra il titolo originale' : 'Nascondi il titolo originale'; },
  'elenco-vista': (b) => { S.elencoVista = b.dataset.id; S.elencoQuanti = S.D.imp.perVolta; disegna(); },
  'per-volta': async (b) => { S.D.imp.perVolta = Number(b.dataset.id); S.elencoQuanti = Math.max(S.elencoQuanti, S.D.imp.perVolta); await salvaImp(); disegna(); },
  aggiorna: () => aggiorna(true),
  intervallo: async (b) => { S.D.imp.intervallo = Number(b.dataset.id); await salvaImp(); programma(); disegna(); },
  apertura: async () => { S.D.imp.aggiornaApertura = !S.D.imp.aggiornaApertura; await salvaImp(); disegna(); },
  splash: async () => { S.D.imp.splash = !S.D.imp.splash; await salvaImp(); disegna(); },
  lingua: async (b) => { const l = b.dataset.id, o = S.D.imp.lingueOriginali; S.D.imp.lingueOriginali = o.includes(l) ? o.filter(x => x !== l) : [...o, l]; await salvaImp(); reindicizza(); disegna(); },
  altre: () => { S.elencoQuanti += S.D.imp.perVolta; disegna(); },
  vecchie: async (b) => {
    const n = Motore.nodo(S.I, b.dataset.id);
    b.disabled = true;
    try {
      const q = await Dati.vecchie(Archivio, S.meta, n.nato.slice(0, 10));
      await caricaArchivio(); reindicizza(); disegna();
      avviso(q ? plurale(q, 'storia più vecchia', 'storie più vecchie') : 'Nessuna storia più vecchia');
    } catch (e) { avviso('Download non riuscito, riprova più tardi'); b.disabled = false; }
  },
  'altre-lingue': async (b) => { S.D.imp.altreLingue = b.dataset.id; await salvaImp(); reindicizza(); disegna(); },
  tema: async (b) => { S.D.imp.tema = b.dataset.id; await salvaImp(); applicaTema(S.D.imp.tema); disegna(); },
  fermo: async (b) => { const v = b.dataset.id; S.D.imp.fermo = v === 'auto' ? 'auto' : Number(v); await salvaImp(); reindicizza(); disegna(); },
  fonte: async (b) => { const id = b.dataset.id; S.D.imp.fonti[id] = S.D.imp.fonti[id] === false; await salvaImp(); reindicizza(); disegna(); },
  'aggiungi-feed': () => apriFoglio(`<h2>Aggiungi un feed RSS</h2><p class="serif">Nella versione personale le fonti stanno nel repository di scia su GitHub.</p><ol class="passi">${PASSI_FEED.map(p => `<li>${esc(p)}</li>`).join('')}</ol><div class="riga-btn"><button type="button" class="btn-bordo" data-az="chiudi-foglio">Chiudi</button><a class="btn-scuro" href="https://github.com/imo09/scia/edit/main/raccoglitore/fonti.json" target="_blank" rel="noopener noreferrer">Apri su GitHub</a></div>`, 'Aggiungi un feed RSS'),
  'parole-guida': () => { S.paroleAperte = !S.paroleAperte; disegna(); },
  esporta: async () => { const c = Motore.copia(S.I); S.D.scelte.ultimaCopia = new Date().toISOString(); await salvaScelte(); scarica(`scia-copia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(c), 'application/json'); disegna(); avviso('Copia esportata'); },
  importa: () => document.getElementById('file-copia').click(),
  cancella: () => conferma('Cancellare tutto?', 'Storie, scelte, note e stelle di questo dispositivo spariscono. Le storie si possono riscaricare, le scelte no se non hai una copia.', 'Cancella tutto', async () => {
    await Archivio.svuota(); S.meta = {}; await caricaArchivio(); reindicizza(); disegna(); avviso('Tutto cancellato'); aggiorna();
  })
};

async function importa(file) {
  let c;
  try { c = JSON.parse(await file.text()); } catch (e) { return avviso('Il file non si legge.'); }
  if (!c || c.app !== 'scia') return avviso('Il file non è una copia di scia.');
  apriFoglio(`<h2>Importa la copia</h2><p class="serif">Copia del ${data(c.creato)}. Unisci aggiunge ciò che manca senza doppioni; Sostituisci prende le scelte della copia.</p><div class="riga-btn"><button type="button" class="btn-bordo" id="imp-unisci">Unisci</button><button type="button" class="btn-scuro" id="imp-sost">Sostituisci</button></div><button type="button" class="btn-testo" data-az="chiudi-foglio">Annulla</button>`, 'Importa la copia');
  const fai = async modo => {
    const r = Motore.unisciCopia(S.D, c, modo);
    S.D.scelte = r.scelte; S.D.imp = r.imp;
    await salvaScelte(); await salvaImp();
    await Archivio.metti('storie', r.storie.filter(s => !S.D.storie.has(s.id) || (S.D.storie.get(s.id).x || '') <= (s.x || '')));
    await Archivio.metti('notizie', r.notizie);
    chiudiFoglio(); await caricaArchivio(); reindicizza(); disegna(); avviso('Copia importata');
  };
  document.getElementById('imp-unisci').addEventListener('click', () => fai('unisci'));
  document.getElementById('imp-sost').addEventListener('click', () => fai('sostituisci'));
}

// ---------- eventi ----------
function eventi() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-az]');
    if (b && AZIONI[b.dataset.az]) { e.preventDefault(); AZIONI[b.dataset.az](b); return; }
    if (!e.target.closest('#nuvola')) chiudiNuvola();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { chiudiNuvola(); chiudiFoglio(); } });
  let attesa = null;
  document.addEventListener('input', e => {
    if (e.target.id === 'cerca' || e.target.id === 'cerca-pc') {
      S.q = e.target.value;
      clearTimeout(attesa);
      attesa = setTimeout(() => {
        if (e.target.id === 'cerca-pc' && S.rotta.nome !== 'esplora') { location.hash = '#/esplora'; return; }
        const r = document.getElementById('risultati');
        if (r && S.q.trim().length >= 2) r.innerHTML = risultati(); else disegna();
      }, 180);
    }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset.nota) {
      const id = S.I.vero(e.target.dataset.nota), v = e.target.value.trim();
      cambia(sc => { if (v) sc.note[id] = v; else delete sc.note[id]; });
    }
    if (e.target.id === 'file-copia' && e.target.files[0]) importa(e.target.files[0]);
  });
  // trascinamento di una storia sull'esploratore (computer)
  document.addEventListener('dragstart', e => {
    const a = e.target.closest && e.target.closest('[data-trascina]');
    if (!a) return;
    e.dataTransfer.setData('text/plain', JSON.stringify({ s: a.dataset.trascina, da: a.dataset.ctx }));
    e.dataTransfer.effectAllowed = 'move';
    document.body.classList.add('trascino');
  });
  document.addEventListener('dragend', () => document.body.classList.remove('trascino'));
  document.addEventListener('dragover', e => { const t = e.target.closest && e.target.closest('[data-cade]'); if (t) { e.preventDefault(); t.classList.add('sopra'); } });
  document.addEventListener('dragleave', e => { const t = e.target.closest && e.target.closest('[data-cade]'); if (t) t.classList.remove('sopra'); });
  document.addEventListener('drop', e => {
    const t = e.target.closest && e.target.closest('[data-cade]');
    if (!t) return;
    e.preventDefault();
    try {
      const { s, da } = JSON.parse(e.dataTransfer.getData('text/plain'));
      const a = t.dataset.cade;
      cambia(sc => { sc.sposta[s] = { da: da || ((Motore.doveSta(S.I, s)[0] || {}).id) || a, a }; }, `Spostata in ${Motore.nome(S.I, a)}`);
    } catch (err) { /* trascinamento non valido */ }
  });
  addEventListener('hashchange', suRotta);
  addEventListener('resize', () => { chiudiNuvola(); disegna(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applicaTema(S.D.imp.tema));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const prima = ls.get('visto');
      registraApertura();
      if (Number(prima) && Date.now() - Number(prima) > S.D.par.minuti_nuova_apertura * 60000 && S.D.imp.aggiornaApertura) aggiorna();
      else { reindicizza(); disegna(); }
    } else ls.set('visto', String(Date.now()));
  });
}

// ---------- avvio ----------
async function avvia() {
  await caricaArchivio();
  applicaTema(S.D.imp.tema);
  registraApertura();
  reindicizza();
  S.rotta = leggiRotta();
  if (['oggi', 'seguiti', 'preferiti', 'esplora'].includes(S.rotta.nome)) S.tab = S.rotta.nome;
  if (S.rotta.nome !== 'storia') S.centro = location.hash.replace(/^#\/?/, '') || 'oggi';
  S.elencoQuanti = S.D.imp.perVolta;
  ['politica', 'giustizia'].forEach(c => S.aperte.add(c));
  eventi();
  disegna();
  const vuoto = !S.D.storie.size;
  if (S.D.imp.aggiornaApertura || vuoto) aggiorna(); else programma();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').then(async reg => {
      try {
        if ('periodicSync' in reg) {
          const p = await navigator.permissions.query({ name: 'periodic-background-sync' });
          if (p.state === 'granted') await reg.periodicSync.register('scia-aggiorna', { minInterval: Math.max(15, S.D.imp.intervallo || 60) * 60000 });
        }
      } catch (e) { /* non disponibile: si aggiorna all'apertura */ }
    }).catch(() => {});
  }
}
if (typeof window !== 'undefined' && !window.SCIA_PROVA) avvia();
