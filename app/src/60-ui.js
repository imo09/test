/* 60-ui: schermate. Ogni vista restituisce HTML; le azioni passano da data-az (80-app). */

const infoBtn = (k, etichetta) => `<button type="button" class="btn-i" data-az="info" data-id="${k}" aria-label="Informazioni: ${esc(etichetta)}" aria-expanded="false">${ico('info', 20)}</button>`;
const titoloSchermata = (t, extra = '') => `<div class="sch-testa"><h1>${esc(t)}</h1>${extra}</div>`;
const lingua = l => (l || 'it').toUpperCase();

/** Chip di un nodo (categoria a colori). modo: incerta tratteggiata. */
function chipNodo(id, opz = {}) {
  const I = S.I, cat = Motore.categoria(I, id), k = (CATEGORIE[cat] || CATEGORIE.societa).k;
  const testo = opz.lungo ? `${Motore.nome(I, cat)} › ${Motore.nome(I, id)}` : Motore.nome(I, id);
  return `<span class="chip k${k}${opz.incerta ? ' incerta' : ''}">${opz.icona === false ? '' : ico((CATEGORIE[cat] || CATEGORIE.societa).ico, 13)}${esc(testo)}${opz.incerta ? ', poco sicura' : ''}</span>`;
}
function titoloStoriaHtml(s, tag = 'span', cls = '') {
  const t = Motore.titolo(S.I, s);
  return `<${tag} class="${cls}" lang="${t.l}">${esc(t.t)}</${tag}>`;
}
const microAzioni = (sid, nid) =>
  `<span class="micro"><button type="button" class="btn-micro" data-az="giusto" data-id="${sid}" data-x="${nid}" aria-label="Giusto: la storia sta bene qui">${ico('spunta', 16)}</button><button type="button" class="btn-micro" data-az="sposta" data-id="${sid}" data-x="${nid}" aria-label="Sposta in un altro filone">${ico('sposta', 16)}</button></span>`;

/** Assegnazioni senza i genitori di un'altra assegnazione della stessa storia (si mostra il filone piu preciso). */
function specifici(dove) {
  const vere = dove.filter(a => a.m !== 'sciolta');
  const genitori = new Set(vere.flatMap(a => Motore.antenati(S.I, a.id)));
  return vere.filter(a => !genitori.has(a.id));
}
/** Riga di una storia nelle liste (Ultime storie, Elenco completo). */
function rigaStoria(s, ctx, opz = {}) {
  const I = S.I;
  const dove = Motore.doveSta(I, s.id);
  const sotto = ctx ? new Set([Motore.nodo(I, ctx).id, ...Motore.discendenti(I, Motore.nodo(I, ctx).id)]) : null;
  const piuPrecisi = specifici(dove);
  const chips = piuPrecisi.map(a => {
    const qui = !sotto || sotto.has(a.id);
    const inc = a.m === 'incerta';
    return chipNodo(a.id, { lungo: !qui, incerta: inc, icona: !opz.compatta }) + (inc && qui ? microAzioni(s.id, a.id) : '');
  }).join('');
  return `<li><a class="rg-storia" href="#/storia/${s.id}${ctx ? '/' + ctx : ''}" draggable="true" data-trascina="${s.id}" data-ctx="${ctx || ''}">` +
    `<span class="rg-data mono">${opz.breve ? dataBreve(s.p) : data(s.p)}</span><span class="rg-corpo">${titoloStoriaHtml(s, 'span', 'rg-tit')}<span class="rg-chips">${chips}</span></span>` +
    `<span class="rg-conta mu" aria-label="${plurale(Motore.fontiVisibili(I, s), 'fonte', 'fonti')}">${ico('storia', 13)}${Motore.fontiVisibili(I, s)}</span></a></li>`;
}

// ---------- Oggi (mock 02) ----------
function vistaOggi() {
  const I = S.I, o = Motore.oggi(I, S.rif);
  let html = `<div class="sch-testa"><h1>Oggi</h1><span class="spinta"></span><span class="mono mu">${dataGiorno(S.D.adesso)}</span></div><p class="frase">${esc(o.frase)}</p>`;
  if (S.errore) html += `<p class="avviso-err" role="status">${esc(S.errore)}</p>`;
  if (!S.D.storie.size) html += `<p class="vuoto">${S.aggiornando ? 'Sto scaricando le prime storie…' : 'Ancora nessuna storia sul dispositivo. Tocca l\'ora in alto per aggiornare.'}</p>`;
  for (const c of o.carte) {
    const cat = Motore.categoria(I, c.id), gen = Motore.antenati(I, c.id).slice(1).pop();
    const perc = [Motore.nome(I, cat), gen ? Motore.nome(I, gen) : null].filter(Boolean).join(' › ');
    html += `<a class="carta oggi-carta" href="#/nodo/${c.id}"><span class="oc-testa">${quadratino(cat, 24)}<strong>${esc(Motore.nome(I, c.id))}</strong><span class="ell mu">${esc(perc)}</span>${c.nuovo ? '<span class="etichetta e-o">nuovo</span>' : ''}${Motore.stella(I, c.id) ? `<span class="tx-o oc-stella" aria-label="Preferito">${ico('stella', 13, 'pieno')}</span>` : ''}</span>` +
      `${titoloStoriaHtml(c.s, 'span', 'oc-tit')}<span class="oc-meta mu"><span>${ico('orologio', 13)}<span class="mono">${quando(c.s.u, S.D.adesso)}</span></span><span>${ico('notizia', 13)}${plurale(Motore.fontiVisibili(I, c.s), 'fonte', 'fonti')}</span>${c.riaperto ? `<span class="etichetta e-a">${ico('riaperto', 13)}riaperto</span>` : ''}</span></a>`;
  }
  for (const e of o.eventi) {
    const cat = Motore.categoria(I, e.id);
    html += `<div class="evento"><span class="mu">${ico(e.tipo === 'concluso' ? 'bandiera' : 'riaperto', 18)}</span>${quadratino(cat, 26)}<span>${e.tipo === 'concluso' ? 'Concluso' : 'Riaperto'}: <a href="#/nodo/${e.id}"><strong>${esc(Motore.nome(I, e.id))}</strong></a></span><span class="spinta"></span><button type="button" class="btn-testo" data-az="annulla" data-id="${e.id}" data-x="${e.tipo}">Annulla</button></div>`;
  }
  const copia = S.D.scelte.ultimaCopia;
  if (S.D.storie.size && (!copia || giorniFra(copia, S.D.adesso) > S.D.par.giorni_promemoria_copia)) {
    html += `<a class="evento promemoria" href="#/dati">${ico('scarica', 18)}<span>${copia ? `L'ultima copia di sicurezza è del ${data(copia)}.` : 'Non hai ancora una copia di sicurezza.'} Conviene farne una.</span></a>`;
  }
  return html;
}

// ---------- Seguiti (mock 03) ----------
function vistaSeguiti() {
  const f = S.filtroSeguiti;
  const filtri = [['tutti', 'Tutti'], ['in corso', 'In corso'], ['fermi', 'Fermi'], ['conclusi', 'Conclusi'], ['stella', '']];
  const segni = { 'in corso': '<span class="pallino" aria-hidden="true"></span>', fermi: `<span class="tx-o">${ico('pausa', 14)}</span>`, conclusi: ico('spunta', 14), stella: `<span class="tx-o">${ico('stella', 15, 'pieno')}</span>` };
  return titoloSchermata('Seguiti', infoBtn('seguiti', 'Seguiti') + '<span class="spinta"></span><a class="btn-ottone" href="#/esplora">' + ico('piu', 18) + 'Segui altro</a>') +
    `<div class="filtri" role="group" aria-label="Filtra i seguiti">${filtri.map(([k, t]) => `<button type="button" class="filtro" data-az="filtro" data-id="${k}" aria-pressed="${f === k}"${k === 'stella' ? ' aria-label="Solo con stella"' : ''}>${segni[k] || ''}${t}</button>`).join('')}</div>` +
    alberoSeguiti(f);
}

// ---------- Preferiti (mock 05) ----------
function vistaPreferiti() {
  const I = S.I, v = S.vistaPref;
  const nodi = S.D.scelte.stelle.filter(id => S.D.nodi.has(id) && I.genDi.has(Motore.nodo(I, id).id));
  const storie = S.D.scelte.stelle.map(id => S.D.storie.get(id)).filter(Boolean).sort((a, b) => b.p.localeCompare(a.p));
  let html = titoloSchermata('Preferiti', infoBtn('preferiti', 'Preferiti')) +
    `<div class="segmenti" role="group" aria-label="Mostra">${[['tutti', 'Tutti'], ['filoni', 'Filoni'], ['storie', 'Storie']].map(([k, t]) => `<button type="button" data-az="pref" data-id="${k}" aria-pressed="${v === k}">${t}</button>`).join('')}</div>`;
  if (v !== 'storie') {
    html += '<h2 class="sezione">Filoni</h2>' + (nodi.length ? nodi.map(id => {
      const st = Motore.stato(I, id), cat = Motore.categoria(I, id);
      return `<a class="carta pref-filone" href="#/nodo/${id}"><span class="tx-o">${ico('stella', 16, 'pieno')}</span><span class="pf-corpo"><strong class="serif">${esc(Motore.nome(I, id))}</strong><span class="mu pf-meta">${quadratino(cat, 22)}<span class="ell">${esc(percorsoNodo(id).join(' › '))}${st.ultima ? ' - ' + data(st.ultima) : ''}</span></span></span></a>`;
    }).join('') : '<p class="vuoto">Tocca la stella su un filone per tenerlo qui.</p>');
  }
  if (v !== 'filoni') {
    html += '<h2 class="sezione">Storie</h2>' + (storie.length ? '<ul class="carta lista">' + storie.map(s => {
      const dove = Motore.doveSta(I, s.id)[0];
      const seg = Motore.doveSta(I, s.id).some(a => Motore.seguito(I, a.id));
      const perc = dove ? [Motore.antenati(I, dove.id).slice(-1).map(a => Motore.nome(I, a))[0], Motore.nome(I, dove.id)].filter(Boolean).join(' › ') : '';
      return `<li><a class="pref-storia" href="#/storia/${s.id}${dove ? '/' + dove.id : ''}"><span class="tx-o">${ico('stella', 15, 'pieno')}</span><span class="pf-corpo">${titoloStoriaHtml(s, 'span', 'serif pf-tit')}<span class="mu pf-meta">${dove ? quadratino(Motore.categoria(I, dove.id), 22) : ''}<span class="mono">${data(s.p)}</span><span class="ell">- ${esc(perc)}</span>${seg ? '' : '<span class="etichetta e-a">non seguito</span>'}</span></span></a></li>`;
    }).join('') + '</ul>' : '<p class="vuoto">Tocca la stella su una storia per tenerla qui.</p>');
  }
  return html;
}

// ---------- Esplora (mock 04) ----------
function vistaEsplora() {
  const I = S.I;
  let html = titoloSchermata('Esplora', infoBtn('esplora', 'Esplora')) +
    `<label class="ricerca">${ico('cerca', 20)}<input type="search" id="cerca" placeholder="Cerca filoni, storie, luoghi" aria-label="Cerca filoni, storie, luoghi" value="${esc(S.q)}" autocomplete="off"></label>`;
  if (S.q.trim().length >= 2) return html + `<div id="risultati">${risultati()}</div>`;
  const ieri = S.D.adesso - 86400000;
  const nati = [...I.genDi.keys()].map(id => S.D.nodi.get(id)).filter(n => n.tipo === 'sotto' && n.nato && new Date(n.nato) > ieri);
  if (nati.length) {
    html += '<h2 class="sezione">Nati oggi</h2>' + nati.map(n => {
      const cat = Motore.categoria(I, n.id), seg = Motore.seguito(I, n.id), stella = Motore.stella(I, n.id);
      return `<div class="carta nato"><a href="#/nodo/${n.id}" class="nato-link">${quadratino(cat, 38)}<span><strong class="serif">${esc(Motore.nome(I, n.id))}</strong><span class="mu">${esc(percorsoNodo(n.id).join(' › '))} - ${plurale(Motore.storieDi(I, n.id).length, 'storia', 'storie')}</span></span></a>` +
        `<button type="button" class="btn-icona${stella ? ' tx-o' : ''}" data-az="stella" data-id="${n.id}" aria-pressed="${stella}" aria-label="${stella ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}">${ico('stella', 20, stella ? 'pieno' : '')}</button>` +
        (seg ? `<span class="seguito">${ico('spunta', 16)}seguito</span>` : `<button type="button" class="btn-segui" data-az="segui" data-id="${n.id}">${ico('piu', 16)}Segui</button>`) + '</div>';
    }).join('');
  }
  html += '<h2 class="sezione">Categorie</h2><div class="carta lista">';
  for (const cat of Motore.figli(I, null)) {
    const c = Motore.conteggi(I, cat.id), st = Motore.statoSegui(I, cat.id);
    html += `<div class="cat-riga"><a href="#/nodo/${cat.id}" class="cat-link">${quadratino(cat.id, 38)}<span><strong>${esc(cat.nome)}</strong><span class="mu">${plurale(c.filoni, 'filone', 'filoni')} - ${plurale(c.sotto, 'sotto-filone', 'sotto-filoni')}</span></span></a>` +
      (st === 'seguita' ? `<span class="seguito">${ico('spunta', 16)}seguita</span>` : st === 'in parte' ? '<span class="mu">in parte</span>' : `<button type="button" class="btn-segui" data-az="segui" data-id="${cat.id}">${ico('piu', 16)}Segui</button>`) + '</div>';
  }
  return html + '</div>';
}
function risultati() {
  const I = S.I, r = Motore.cerca(I, S.q);
  if (!r.nodi.length && !r.storie.length) return '<p class="vuoto">Nessun risultato.</p>';
  let html = '';
  if (r.nodi.length) html += '<h2 class="sezione">Filoni</h2><div class="carta lista">' + r.nodi.map(id => `<a class="cerca-riga" href="#/nodo/${id}">${quadratino(Motore.categoria(I, id), 28)}<span><strong>${esc(Motore.nome(I, id))}</strong><span class="mu">${esc(percorsoNodo(id).join(' › '))}</span></span></a>`).join('') + '</div>';
  if (r.storie.length) html += '<h2 class="sezione">Storie</h2><ul class="carta lista">' + r.storie.map(s => rigaStoria(s, null)).join('') + '</ul>';
  return html;
}

// ---------- Linea del tempo (mock 01 e 06) ----------
function corsie(id) {
  const I = S.I, n = Motore.nodo(I, id);
  const figli = Motore.figli(I, n.id).filter(f => f.tipo === 'sotto');
  const lane = figli.length ? figli : [n];
  const tutte = Motore.storieDi(I, n.id);
  const inizio = tutte.length ? tutte[tutte.length - 1].p : S.D.adesso;
  const sc = Motore.scala(S.scala, inizio, S.D.adesso);
  const pos = x => Math.max(0, Math.min(100, ((new Date(x).getTime() - sc.da) / (sc.a - sc.da)) * 100));
  const oggiP = pos(S.D.adesso);
  const assi = `<div class="lt-anni">${sc.anni.map(a => `<span style="left:${pos(a.da)}%;width:${pos(a.a) - pos(a.da)}%">${a.et}</span>`).join('')}</div>` +
    `<div class="lt-tacche">${sc.tacche.map(t => `<span style="left:${pos(t.t)}%">${t.et}</span>`).join('')}</div>`;
  const griglia = sc.tacche.map(t => `<i style="left:${pos(t.t)}%"></i>`).join('');
  const righe = lane.map(l => {
    const st = Motore.stato(I, l.id), q = quandoNodo(st);
    const ss = Motore.storieDi(I, l.id).filter(s => new Date(s.p).getTime() >= sc.da).sort((a, b) => a.p.localeCompare(b.p));
    const cl = { 'in corso': 'v', fermo: 'o', concluso: 'a' }[st.stato];
    const xs = ss.map(s => pos(s.p));
    const linea = xs.length ? `<span class="lt-linea" style="left:${xs[0]}%;width:${xs[xs.length - 1] - xs[0]}%"></span>` : '';
    const attesa = st.stato === 'fermo' && xs.length ? `<span class="lt-attesa" style="left:${xs[xs.length - 1]}%;width:${oggiP - xs[xs.length - 1]}%"></span>` : '';
    const punti = ss.map((s, i) => {
      const a = Motore.assegnazione(I, s.id, l.id) || {};
      const altri = specifici(Motore.doveSta(I, s.id)).length > 1;
      const nf = Motore.fontiVisibili(I, s), d = 9 + Math.min(nf, 5) * 2.4;
      const chiusa = st.stato === 'concluso' && l.chiusa === s.id;
      const cls = ['lt-p', a.m === 'incerta' ? 'tratt' : '', altri ? 'cavo' : '', i === ss.length - 1 && st.stato === 'in corso' ? 'ultimo' : '', chiusa ? 'chiusa' : ''].join(' ');
      const tit = Motore.titolo(I, s).t;
      return `<a class="${cls}" href="#/storia/${s.id}/${l.id}" style="left:${xs[i]}%;width:${chiusa ? 22 : d}px;height:${chiusa ? 22 : d}px" aria-label="${esc(data(s.p))}: ${esc(tit)}" title="${esc(data(s.p))}: ${esc(tit)}">${chiusa ? ico('spunta', 12) : ''}</a>`;
    }).join('');
    const det = st.stato === 'fermo' ? `Fermo da ${st.giorni} giorni` : st.stato === 'concluso' ? `Concluso il ${data(st.chiuso || st.ultima)}` : `In corso - ${plurale(Math.max(ss.length || Motore.storieDi(I, l.id).length, l.ns || 0), 'storia', 'storie')}`;
    return `<div class="lt-riga c-${cl}"><a class="lt-nome" href="#/nodo/${l.id}">${segnoStato(st.stato)}<strong class="ell">${esc(Motore.nome(I, l.id))}</strong><span class="lt-det">${esc(det)}</span><span class="lt-q ${q.c}">${st.stato === 'fermo' ? 'fermo da ' + st.giorni + ' giorni' : esc(q.t)}</span></a>` +
      `<div class="lt-pista">${griglia}${linea}${attesa}${punti}</div></div>`;
  }).join('');
  return `<div class="lt" style="--oggi:${oggiP}%"><div class="lt-assi"><span class="lt-et">Sotto-filone</span><div class="lt-scala">${assi}</div></div>${righe}<span class="lt-oggi" aria-hidden="true"></span></div>`;
}
function legenda() {
  return `<strong>Come leggere la linea del tempo</strong>
  <span class="lg"><i class="lg-p"></i>Una storia; più è grande, più fonti la raccontano</span>
  <span class="lg"><i class="lg-p cavo"></i>La storia sta anche in altri filoni</span>
  <span class="lg"><i class="lg-p tratt"></i>Messa qui in automatico, poco sicura</span>
  <span class="lg"><span class="tx-o">${ico('pausa', 12)}</span>Fermo: tace più del doppio del suo ritmo</span>
  <span class="lg">${ico('spunta', 12)}Concluso</span>`;
}

// ---------- Nodo: categoria, filone, sotto-filone (mock 06, 07, 01 centro) ----------
function vistaNodo(id) {
  const I = S.I, n = Motore.nodo(I, id);
  if (!n || !I.genDi.has(n.id)) return '<p class="vuoto">Questo filone non c\'è più.</p>';
  if (n.tipo !== 'sotto') return vistaRamo(n);
  const st = Motore.stato(I, n.id), c = Motore.conteggi(I, n.id), cat = Motore.categoria(I, n.id);
  const figli = Motore.figli(I, n.id).filter(f => f.tipo === 'sotto');
  const fr = Motore.fraseNodo(I, n.id, S.D.adesso, x => { const q = quandoGiorno(x, S.D.adesso); return q.includes(' ') ? 'il ' + q : q; });
  const frase = `${esc(fr.testo)}${fr.forte ? `<strong>${esc(fr.forte)}</strong>` : ''}${fr.coda ? `<span class="mu">${esc(fr.coda)}</span>` : ''}`;
  const stella = Motore.stella(I, n.id), seg = Motore.seguito(I, n.id);
  const annullabile = (n.stato === 'concluso' && n.chiuso_il) || (n.riaperto_il && st.stato === 'in corso' && !n.chiuso_il) || (n.riaperto_il && n.riaperto_il > (n.chiuso_il || ''));
  const btnAnnulla = annullabile && !figli.length ? `<button type="button" class="btn-testo" data-az="annulla" data-id="${n.id}" data-x="${n.stato === 'concluso' ? 'concluso' : 'riaperto'}">Annulla ${n.stato === 'concluso' ? 'la chiusura' : 'la riapertura'}</button>` : '';
  const meta = `<div class="meta mu">${figli.length ? `<span>${ico('ramo', 14)}${figli.length}<span class="solo-pc">&nbsp;sotto-filoni</span></span>` : ''}<span>${ico('storia', 14)}${plurale(c.storie, 'storia', 'storie')}</span><span>${ico('notizia', 14)}${plurale(c.fonti, 'fonte', 'fonti')}</span>${c.dal ? `<span>${ico('calendario', 14)}dal ${data(c.dal)}</span>` : ''}</div>`;
  let html = `<div class="nd-testa"><div class="nd-tit"><span class="nd-perc mu">${quadratino(cat, 22)}${esc(percorsoNodo(n.id).join(' › '))}</span><h1 class="nd-nome">${esc(Motore.nome(I, n.id))}</h1>${figli.length ? meta : `<div class="nd-stato">${pillolaStato(st)}${meta}</div>`}</div>` +
    `<div class="nd-azioni solo-pc"><button type="button" class="btn-quad${stella ? ' tx-o' : ''}" data-az="stella" data-id="${n.id}" aria-pressed="${stella}" aria-label="${stella ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}">${ico('stella', 18, stella ? 'pieno' : '')}</button>` +
    `<button type="button" class="btn-bordo" data-az="segui" data-id="${n.id}" aria-pressed="${seg}">${seg ? ico('spunta', 16) + 'Seguito' : ico('piu', 16) + 'Segui'}</button><button type="button" class="btn-quad" data-az="menu" data-id="${n.id}" aria-label="Altre azioni">${ico('altro', 18)}</button></div></div>`;
  if (!figli.length) html += `<div class="nd-i">${infoBtn('fermo', 'Quando diventa fermo')}${btnAnnulla}</div>`;
  const nota = S.D.scelte.note[n.id] || '';
  if (figli.length) {
    html += `<div class="carta stato-carta">${pillolaStato(st)}<p class="frase-n">${frase}</p></div>`;
    html += `<div class="solo-pc scala-riga"><div class="segmenti piccolo" role="group" aria-label="Scala del tempo">${[['settimane', 'Settimane'], ['mesi', 'Mesi'], ['anni', 'Anni']].map(([k, t]) => `<button type="button" data-az="scala" data-id="${k}" aria-pressed="${S.scala === k}">${t}</button>`).join('')}</div>${infoBtn('linea', 'Come leggere la linea del tempo')}</div>`;
    html += `<section class="carta lt-carta" aria-label="Sotto-filoni nel tempo"><div class="solo-tel lt-titolo"><strong>Sotto-filoni nel tempo</strong>${infoBtn('linea', 'Come leggere la linea del tempo')}</div>${corsie(n.id)}</section>`;
    const ultime = Motore.storieDi(I, n.id).slice(0, S.D.par.ultime_storie);
    const primo = Dati.primoGiorno(S.meta);
    if (primo && n.nato && n.nato.slice(0, 10) < primo)
      html += `<p class="el-vecchie mu">Le storie prima del ${dataBreve(primo)} ${primo.slice(0, 4)} non sono ancora sul dispositivo.<button type="button" class="btn-testo" data-az="vecchie" data-id="${n.id}">Scaricale</button></p>`;
    html += `<div class="sez-testa"><h2>Ultime storie</h2><a class="link-o" href="#/elenco/${n.id}">${ico('elenco', 16)}<span>Elenco completo<span class="solo-pc"> (${c.storie})</span></span></a></div><ul class="carta lista storie-lista">${ultime.map(s => rigaStoria(s, n.id)).join('')}</ul>`;
  } else {
    html += `<div class="carta stato-carta col"><p class="frase-n">${frase}</p><label class="nota-et mu" for="nota">${ico('matita', 14)}La mia nota</label><textarea id="nota" rows="2" data-nota="${n.id}" placeholder="Scrivi qui cosa vuoi ricordare">${esc(nota)}</textarea></div>`;
    const storie = Motore.storieDi(I, n.id);
    const mostra = storie.slice(0, S.D.par.ultime_storie);
    html += `<div class="sez-testa"><h2>Storie</h2><a class="link-o" href="#/elenco/${n.id}">${ico('elenco', 16)}<span>Elenco completo<span class="solo-pc"> (${storie.length})</span></span></a></div>`;
    html += `<ol class="carta verticale">${mostra.map((s, i) => {
      const a = Motore.assegnazione(I, s.id, n.id) || {};
      const altri = specifici(Motore.doveSta(I, s.id)).length > 1;
      return `<li class="vt-voce${a.m === 'incerta' ? ' incerta' : ''}"><span class="vt-p${i === 0 && st.stato === 'in corso' ? ' ultimo' : ''}${altri ? ' cavo' : ''}${a.m === 'incerta' ? ' tratt' : ''}" aria-hidden="true"></span><a href="#/storia/${s.id}/${n.id}" draggable="true" data-trascina="${s.id}" data-ctx="${n.id}"><span class="mono mu">${data(s.p)} ${ico('notizia', 12)}${Motore.fontiVisibili(I, s)}</span>${titoloStoriaHtml(s, 'span', i === 0 ? 'vt-tit forte' : 'vt-tit')}${a.m === 'incerta' ? '<span class="sr">Messa qui in automatico, poco sicura</span>' : ''}</a>${a.m === 'incerta' ? microAzioni(s.id, n.id) : ''}</li>`;
    }).join('') || '<li class="vuoto">Ancora nessuna storia.</li>'}</ol>`;
    const parole = S.D.scelte.parole[n.id] || n.parole || [];
    html += `<section class="parole" aria-label="Parole del filone"><div class="sez-testa"><h2 class="piccolo-tit">${ico('cancelletto', 16)}Parole del filone${infoBtn('parole', 'Parole del filone')}</h2><button type="button" class="btn-testo" data-az="parole" data-id="${n.id}">Modifica</button></div><div class="chips">${parole.map(p => `<span class="parola">${esc(p)}</span>`).join('')}</div></section>`;
  }
  return html;
}
function vistaRamo(n) {
  const I = S.I, cat = Motore.categoria(I, n.id), seg = Motore.statoSegui(I, n.id), c = Motore.conteggi(I, n.id);
  const stella = Motore.stella(I, n.id);
  let html = `<div class="nd-testa"><div class="nd-tit">${n.tipo === 'filone' ? `<span class="nd-perc mu">${quadratino(cat, 22)}${esc(Motore.nome(I, cat))}</span>` : ''}<h1 class="nd-nome">${n.tipo === 'categoria' ? quadratino(cat, 34) : ''}${esc(Motore.nome(I, n.id))}</h1><div class="meta mu">${n.tipo === 'categoria' ? `<span>${ico('ramo', 14)}${plurale(c.filoni, 'filone', 'filoni')}</span>` : ''}<span>${plurale(c.sotto, 'sotto-filone', 'sotto-filoni')}</span><span>${ico('storia', 14)}${plurale(c.storie, 'storia', 'storie')}</span></div></div>` +
    `<div class="nd-azioni">${n.tipo === 'filone' ? `<button type="button" class="btn-quad${stella ? ' tx-o' : ''}" data-az="stella" data-id="${n.id}" aria-pressed="${stella}" aria-label="${stella ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}">${ico('stella', 18, stella ? 'pieno' : '')}</button>` : ''}<button type="button" class="btn-bordo" data-az="segui" data-id="${n.id}" aria-pressed="${seg !== 'no'}">${seg === 'seguita' ? ico('spunta', 16) + 'Seguito' : seg === 'in parte' ? 'In parte' : ico('piu', 16) + 'Segui'}</button></div></div>`;
  const gruppi = n.tipo === 'categoria' ? Motore.figli(I, n.id) : [n];
  for (const f of gruppi) {
    const sotto = Motore.figli(I, f.id).filter(x => x.tipo === 'sotto');
    const sciolte = Motore.storieDi(I, f.id, false);
    if (n.tipo === 'categoria' && !sotto.length && !sciolte.length) continue;
    const sf = Motore.statoSegui(I, f.id);
    html += `<section class="carta ramo-carta">` + (n.tipo === 'categoria' ? `<div class="ramo-testa"><a href="#/nodo/${f.id}">${ico('ramo', 17)}<strong>${esc(Motore.nome(I, f.id))}</strong></a><span class="spinta"></span><button type="button" class="btn-segui piccolo" data-az="segui" data-id="${f.id}" aria-pressed="${sf !== 'no'}">${sf === 'no' ? ico('piu', 14) + 'Segui' : ico('spunta', 14) + 'Seguito'}</button></div>` : '');
    html += sotto.map(x => { const st = Motore.stato(I, x.id), q = quandoNodo(st); return `<a class="sg-riga" href="#/nodo/${x.id}">${segnoStato(st.stato, 12)}<span class="ell">${esc(Motore.nome(I, x.id))}</span>${Motore.seguito(I, x.id) ? '' : '<span class="etichetta e-a">non seguito</span>'}<span class="spinta"></span><span class="${q.c}">${esc(q.t)}</span></a>`; }).join('');
    if (sciolte.length && n.tipo === 'filone') html += `<h2 class="sezione">Storie sciolte</h2><ul class="lista storie-lista">${sciolte.slice(0, 30).map(s => rigaStoria(s, f.id)).join('')}</ul>`;
    else if (sciolte.length) html += `<a class="sg-riga mu" href="#/nodo/${f.id}">${plurale(sciolte.length, 'storia sciolta', 'storie sciolte')}</a>`;
    if (!sotto.length && !sciolte.length) html += '<p class="vuoto">Ancora nessuna storia.</p>';
    html += '</section>';
  }
  return html;
}

// ---------- Elenco completo (mock 09) ----------
function vistaElenco(id) {
  const I = S.I, n = Motore.nodo(I, id);
  if (!n) return '';
  const storie = Motore.storieDi(I, n.id);
  const notizie = storie.flatMap(s => Motore.notizieVisibili(I, s).map(x => ({ x, s }))).sort((a, b) => b.x.d.localeCompare(a.x.d));
  const v = S.elencoVista, voci = v === 'storie' ? storie : notizie;
  const quanti = Math.min(S.elencoQuanti, voci.length);
  const per = S.D.imp.perVolta;
  let html = `<div class="sch-testa col"><h1>Elenco completo</h1><span class="mu">Dal più recente${Motore.figli(I, n.id).some(f => f.tipo === 'sotto') ? ' - tutti i sotto-filoni' : ''}</span></div>` +
    `<div class="el-comandi"><div class="segmenti chiari" role="group" aria-label="Mostra">${[['storie', 'Storie', storie.length], ['notizie', 'Notizie', notizie.length]].map(([k, t, q]) => `<button type="button" data-az="elenco-vista" data-id="${k}" aria-pressed="${v === k}">${t} <span class="mono">${q}</span></button>`).join('')}</div>` +
    `<span class="spinta"></span><span class="mu">Per volta</span><div class="segmenti chiari" role="group" aria-label="Quante per volta">${S.D.par.elenco_per_volta.map(k => `<button type="button" data-az="per-volta" data-id="${k}" aria-pressed="${per === k}">${k}</button>`).join('')}</div></div>`;
  let mese = '';
  const gruppi = [];
  voci.slice(0, quanti).forEach(o => {
    const d = new Date(v === 'storie' ? o.p : o.x.d), m = `${MESI_LUNGHI[d.getMonth()]} ${d.getFullYear()}`;
    if (m !== mese) { gruppi.push({ m, voci: [] }); mese = m; }
    gruppi[gruppi.length - 1].voci.push(o);
  });
  html += gruppi.map(g => `<h2 class="sezione">${g.m}</h2><ul class="carta lista storie-lista">${g.voci.map(o => v === 'storie' ? rigaStoria(o, n.id, { breve: true }) :
    `<li><a class="rg-storia" href="#/storia/${o.s.id}/${n.id}"><span class="rg-data mono">${dataBreve(o.x.d)}</span><span class="rg-corpo"><strong class="piccolo">${esc(Motore.fonteNome(I, o.x.f))} <span class="lingua">${lingua(o.x.l)}</span></strong><span class="rg-tit" lang="${o.x.l}">${esc(o.x.t)}</span></span></a></li>`).join('')}</ul>`).join('');
  if (!voci.length) html += '<p class="vuoto">Ancora niente qui.</p>';
  const primo = Dati.primoGiorno(S.meta);
  if (primo && n.nato && n.nato.slice(0, 10) < primo && quanti >= voci.length)
    html += `<p class="el-vecchie"><button type="button" class="btn-bordo" data-az="vecchie" data-id="${n.id}">${ico('giu', 16)}Scarica le storie prima del ${dataBreve(primo)} ${primo.slice(0, 4)}</button></p>`;
  html += `<div class="el-piede"><span class="mono">${quanti}</span>&nbsp;di&nbsp;<span class="mono">${voci.length}</span><span class="spinta"></span>${quanti < voci.length ? `<button type="button" class="btn-ottone chiaro" data-az="altre">${ico('giu', 16)}Mostra le altre ${Math.min(per, voci.length - quanti)}</button>` : ''}</div>`;
  return html;
}

// ---------- Storia (mock 08 e colonna destra del computer) ----------
function vistaStoria(id, ctx, colonna = false) {
  const I = S.I, s = S.D.storie.get(id);
  if (!s) return '<p class="vuoto">Questa storia non è più sul dispositivo.</p>';
  const dove = specifici(Motore.doveSta(I, s.id));
  const qui = ctx && Motore.nodo(I, ctx) ? Motore.nodo(I, ctx).id : (dove[0] || {}).id;
  const nn = Motore.notizieVisibili(I, s);
  const prima = nn.find(x => x.e) || nn[0];
  const stella = Motore.stella(I, s.id);
  let html = `<div class="st-testa mono mu">${ico('calendario', 14)}Storia del ${data(s.p)}${colonna ? `<span class="spinta"></span><button type="button" class="btn-icona${stella ? ' tx-o' : ''}" data-az="stella" data-id="${s.id}" aria-pressed="${stella}" aria-label="${stella ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}">${ico('stella', 18, stella ? 'pieno' : '')}</button><a class="btn-icona" href="#/${S.centro || 'oggi'}" aria-label="Chiudi il dettaglio">${ico('chiudi', 18)}</a>` : ''}</div>` +
    `${titoloStoriaHtml(s, 'h1', 'st-tit')}<div class="chips st-chips">${dove.map(a => chipNodo(a.id, { lungo: !colonna, incerta: a.m === 'incerta' })).join('')}<button type="button" class="chip-sposta" data-az="sposta" data-id="${s.id}" data-x="${qui || ''}">${ico('sposta', 14)}Sposta</button></div>`;
  if (prima && prima.e) {
    const est = prima.l !== 'it' && prima.it && prima.it.e && !S.D.imp.lingueOriginali.includes(prima.l) && S.D.imp.altreLingue === 'traduci' ? prima.it.e : prima.e;
    html += `<p class="st-estratto">${esc(est)}</p><p class="mu piccolo">dal feed di ${esc(Motore.fonteNome(I, prima.f))}</p>`;
  }
  html += `<h2 class="sezione">${ico('notizia', 14)}${plurale(nn.length || s.nf, 'notizia', 'notizie')}</h2>`;
  html += nn.map(x => {
    const tr = !S.D.imp.lingueOriginali.includes(x.l) && S.D.imp.altreLingue === 'traduci' && x.it && x.it.t;
    return `<article class="carta notizia"><div class="nz-testa"><strong>${esc(Motore.fonteNome(I, x.f))}</strong>${tr ? `<span class="lingua tradotta">${ico('lingue', 12)}${lingua(x.l)} tradotto</span>` : `<span class="lingua">${lingua(x.l)}</span>`}<span class="spinta"></span><span class="mono mu">${ora(x.d)}</span><a class="btn-icona tx-ot" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer" aria-label="Apri l'articolo di ${esc(Motore.fonteNome(I, x.f))}">${ico('esterno', 18)}</a></div>` +
      `<p class="nz-tit" lang="${tr ? 'it' : x.l}">${esc(tr ? x.it.t : x.t)}</p>${tr ? `<button type="button" class="btn-testo piccolo" data-az="originale" aria-expanded="false">Mostra il titolo originale</button><p class="nz-orig mu" lang="${x.l}" hidden>${esc(x.t)}</p>` : ''}</article>`;
  }).join('');
  if (qui) html += `<div class="st-piede"><button type="button" class="btn-bordo largo" data-az="togli" data-id="${s.id}" data-x="${qui}">${ico('meno', 18)}Togli da ${esc(Motore.nome(I, qui))}</button>${infoBtn('togli', 'Togli da qui')}</div>`;
  return html;
}

// ---------- Impostazioni (mock 10) ----------
function vistaImpostazioni() {
  const imp = S.D.imp, attive = (S.D.fonti || []).filter(f => imp.fonti[f.id] !== false).length;
  const scelta = (az, valori, att, cls = '') => `<div class="segmenti ${cls}" role="group">${valori.map(([k, t]) => `<button type="button" data-az="${az}" data-id="${k}" aria-pressed="${String(att) === String(k)}">${t}</button>`).join('')}</div>`;
  const interruttore = (az, on, et) => `<button type="button" class="interr" role="switch" aria-checked="${on}" data-az="${az}" aria-label="${esc(et)}"><span></span></button>`;
  return titoloSchermata('Impostazioni') +
    `<section class="carta imp"><div class="imp-testa">${ico('aggiorna', 20)}<h2>Cerca nuove storie</h2><span class="spinta"></span>${infoBtn('aggiornamento', 'Aggiornamento')}</div>` +
    `<div class="pillole" role="group" aria-label="Ogni quanto">${[[15, '15 min'], [30, '30 min'], [60, '1 ora'], [180, '3 ore'], [360, '6 ore'], [0, 'a mano']].map(([k, t]) => `<button type="button" class="pill" data-az="intervallo" data-id="${k}" aria-pressed="${imp.intervallo === k}">${imp.intervallo === k ? ico('spunta', 15) : ''}${t}</button>`).join('')}</div>` +
    `<div class="imp-riga"><span>All'apertura dell'app</span><span class="spinta"></span>${interruttore('apertura', imp.aggiornaApertura, "Cerca nuove storie all'apertura")}</div></section>` +
    `<section class="carta imp"><div class="imp-testa">${ico('lingue', 20)}<h2>Lingue</h2><span class="spinta"></span>${infoBtn('lingue', 'Lingue')}</div>` +
    `<div class="imp-riga ling-riga"><span class="mu">In originale</span><span class="spinta"></span><div class="lingue" role="group" aria-label="Lingue in originale">${['it', 'en', 'fr', 'es', 'de'].map(l => `<button type="button" class="ling" data-az="lingua" data-id="${l}" aria-pressed="${imp.lingueOriginali.includes(l)}">${l.toUpperCase()}</button>`).join('')}</div></div>` +
    `<div class="imp-sotto mu">Le altre lingue</div>${scelta('altre-lingue', [['traduci', 'Traduci'], ['originale', 'Originale'], ['nascondi', 'Nascondi']], imp.altreLingue)}</section>` +
    `<section class="carta imp riga-sola">${ico('luna', 20)}<h2>Tema</h2><span class="spinta"></span>${scelta('tema', [['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']], imp.tema)}</section>` +
    `<section class="carta imp"><div class="imp-riga">${ico('avvio', 20)}<h2>Animazione di apertura</h2><span class="spinta"></span>${interruttore('splash', imp.splash, 'Animazione di apertura')}</div></section>` +
    `<section class="carta imp"><div class="imp-testa"><span class="tx-o">${ico('pausa', 20)}</span><h2>Quando è fermo</h2><span class="spinta"></span>${infoBtn('fermo', 'Quando è fermo')}</div>${scelta('fermo', [['auto', 'Automatico'], [14, '14 giorni'], [30, '30 giorni']], imp.fermo)}</section>` +
    `<nav class="carta lista" aria-label="Altre impostazioni"><a class="imp-link" href="#/fonti">${ico('fonte', 20)}<strong>Fonti</strong><span class="spinta"></span><span class="mu">${attive} di ${(S.D.fonti || []).length} attive</span>${ico('avanti', 18)}</a>` +
    `<a class="imp-link" href="#/guida">${ico('libro', 20)}<strong>Guida</strong><span class="spinta"></span>${ico('avanti', 18)}</a><a class="imp-link" href="#/dati">${ico('scarica', 20)}<strong>Dati e copia di sicurezza</strong><span class="spinta"></span>${ico('avanti', 18)}</a></nav>` +
    `<p class="mu piccolo centro">scia 0.1 - by nautargo</p>`;
}

// ---------- Fonti (mock 11, con "via Google News") ----------
function vistaFonti() {
  const imp = S.D.imp, stato = S.D.fontiStato || {};
  const righe = (S.D.fonti || []).map(f => {
    const s = stato[f.id] || {}, on = imp.fonti[f.id] !== false;
    const giudizio = f.valutazione && f.valutazione.ente ? `${f.valutazione.ente}: ${f.valutazione.giudizio}` : 'non valutata';
    const sotto = s.ok === false ? `<span class="tx-r">Non risponde dalle ${ora(s.errore_dal)}${giorniFra(s.errore_dal, S.D.adesso) ? ' del ' + data(s.errore_dal) : ''}, riprovo da solo</span>`
      : `${esc(f.tipo)}${(f.gn || (f.feed || []).some(x => x.google)) ? ' - via Google News' : ''}${f.lingue.includes('de') ? ' - tradotta in italiano' : ''} - ${esc(giudizio)}`;
    return `<div class="fonte-riga"><div><strong>${esc(f.nome)}</strong> <span class="mono mu">${f.lingue.map(lingua).join(' ')}</span><div class="mu piccolo">${sotto}</div></div><span class="spinta"></span><button type="button" class="interr" role="switch" aria-checked="${on}" data-az="fonte" data-id="${f.id}" aria-label="${esc(f.nome)}"><span></span></button></div>`;
  }).join('');
  return titoloSchermata('Fonti', infoBtn('fonti', 'Fonti')) + `<div class="carta lista fonti">${righe || '<p class="vuoto">Le fonti arrivano con il primo aggiornamento.</p>'}</div>` +
    `<button type="button" class="btn-aggiungi" data-az="aggiungi-feed">${ico('piu', 18)}Aggiungi un feed RSS</button>`;
}

// ---------- Guida (mock 12) ----------
function vistaGuida(n) {
  if (n && CAPITOLI[n - 1]) {
    const c = CAPITOLI[n - 1];
    return `<div class="sch-testa col"><span class="mono mu">${c.n}</span><h1>${esc(c.t)}</h1></div>` + c.p.map(([t, p]) => `<section class="carta guida-par"><h2>${esc(t)}</h2><p class="serif">${esc(p)}</p></section>`).join('') +
      `<nav class="guida-nav">${n > 2 ? `<a class="link-o" href="#/guida/${n - 1}">${ico('indietro', 16)}${esc(CAPITOLI[n - 2].t)}</a>` : '<a class="link-o" href="#/guida">' + ico('indietro', 16) + 'Le parole di scia</a>'}<span class="spinta"></span>${CAPITOLI[n] ? `<a class="link-o" href="#/guida/${n + 1}">${esc(CAPITOLI[n].t)}${ico('avanti', 16)}</a>` : ''}</nav>`;
  }
  return titoloSchermata('Guida') +
    `<section class="carta guida"><button type="button" class="guida-testa" data-az="parole-guida" aria-expanded="${S.paroleAperte}"><h2>Le parole di scia</h2><span class="spinta"></span>${ico(S.paroleAperte ? 'su' : 'giu', 18)}</button>` +
    (S.paroleAperte ? PAROLE.map(p => `<div class="parola-guida"><span class="pg-ico">${p.ico ? ico(p.ico, 22) : '<span class="pallino grande" aria-hidden="true"></span>'}</span><div><strong>${p.p}</strong><p class="serif">${esc(p.t)}</p></div></div>`).join('') : '') + '</section>' +
    `<nav class="carta lista">${CAPITOLI.slice(1).map((c, i) => `<a class="imp-link" href="#/guida/${i + 2}"><span class="mono mu">${c.n}</span><span>${esc(c.t)}</span><span class="spinta"></span>${ico('avanti', 18)}</a>`).join('')}</nav>`;
}

// ---------- Dati e copia di sicurezza ----------
function vistaDati() {
  const ult = S.D.scelte.ultimaCopia;
  return titoloSchermata('Dati e copia di sicurezza') +
    `<section class="carta imp"><h2>Copia di sicurezza</h2><p class="serif">Scelte, note, stelle e storie salvate restano solo su questo dispositivo. ${ult ? `Ultima copia: ${data(ult)}.` : 'Non hai ancora fatto una copia.'}</p>` +
    `<div class="riga-btn"><button type="button" class="btn-bordo" data-az="esporta">${ico('scarica', 18)}Esporta</button><button type="button" class="btn-bordo" data-az="importa">${ico('carica', 18)}Importa</button><input type="file" id="file-copia" accept="application/json,.json" hidden></div></section>` +
    `<section class="carta imp"><h2>Archivio</h2><p class="serif">${plurale(S.D.storie.size, 'storia', 'storie')} e ${plurale(S.D.notizie.size, 'notizia', 'notizie')} sul dispositivo. Le storie dei rami seguiti o con stella restano per sempre, le altre ${S.D.par.giorni_storie_non_seguite} giorni.</p>` +
    `<button type="button" class="btn-bordo rosso" data-az="cancella">${ico('cestino', 18)}Cancella tutto</button></section>`;
}

// ---------- barra in basso e testata ----------
function barra() {
  const voci = [['oggi', 'oggi', 'Oggi'], ['seguiti', 'ramo', 'Seguiti'], ['preferiti', 'stella', 'Preferiti'], ['esplora', 'bussola', 'Esplora']];
  return voci.map(([k, i, t]) => `<a href="#/${k}"${S.tab === k ? ' aria-current="page"' : ''}>${ico(i, 26, S.tab === k && k === 'preferiti' ? 'pieno' : '')}<span>${t}</span></a>`).join('');
}
function testata() {
  const I = S.I, r = S.rotta;
  const dettaglio = !['oggi', 'seguiti', 'preferiti', 'esplora'].includes(r.nome);
  const ind = indietro();
  let briciole = '';
  const nb = r.nome === 'nodo' ? r.id : r.nome === 'elenco' ? r.id : (r.nome === 'storia' && S.centro && S.centro.startsWith('nodo/')) ? S.centro.slice(5) : null;
  if (nb && Motore.nodo(I, nb)) {
    const cat = Motore.categoria(I, nb), cat2 = Motore.nodo(I, nb);
    briciole = `${quadratino(cat, 24)}${[...Motore.antenati(I, nb), cat2.id].map((a, i, arr) => i === arr.length - 1 ? `<span class="tx">${esc(Motore.nome(I, a))}</span>` : `<a href="#/nodo/${a}">${esc(Motore.nome(I, a))}</a><span aria-hidden="true">›</span>`).join('')}`;
  }
  const stato = S.aggiornando ? ico('aggiorna', 14, 'gira') : S.errore ? `<span class="tx-r">${ico('info', 14)}</span>` : ico(S.ultimoOk ? 'spunta' : 'aggiorna', 14);
  const giro = S.meta.ultimoGiro ? ora(S.meta.ultimoGiro) : '--:--';
  let azioni = '';
  if (r.nome === 'nodo' && Motore.nodo(I, r.id)) {
    const st = Motore.stella(I, r.id), n = Motore.nodo(I, r.id);
    azioni = (n.tipo !== 'categoria' ? `<button type="button" class="btn-icona${st ? ' tx-o' : ''}" data-az="stella" data-id="${r.id}" aria-pressed="${st}" aria-label="${st ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}">${ico('stella', 22, st ? 'pieno' : '')}</button>` : '') +
      `<button type="button" class="btn-icona" data-az="menu" data-id="${r.id}" aria-label="Altre azioni">${ico('altro', 22)}</button>`;
  } else if (r.nome === 'storia' && S.D.storie.has(r.id)) {
    const st = Motore.stella(I, r.id);
    const ctx = r.da && Motore.nodo(I, r.da) ? Motore.storieDi(I, r.da).slice().reverse() : [];
    const i = ctx.findIndex(s => s.id === r.id);
    azioni = (i >= 0 ? `<span class="mono mu">${i + 1} di ${ctx.length}</span>` : '') + `<button type="button" class="btn-icona${st ? ' tx-o' : ''}" data-az="stella" data-id="${r.id}" aria-pressed="${st}" aria-label="${st ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}">${ico('stella', 22, st ? 'pieno' : '')}</button>` +
      `<button type="button" class="btn-icona" data-az="menu-storia" data-id="${r.id}" data-x="${r.da || ''}" aria-label="Altre azioni">${ico('altro', 22)}</button>`;
  }
  return `<a class="t-logo${dettaglio ? ' su-pc' : ''}" href="#/oggi" aria-label="scia, vai a Oggi">${segno(30)}<span class="nome-app">scia</span></a>` +
    (dettaglio ? `<a class="t-indietro solo-tel" href="#/${ind.href}">${ico('indietro', 22)}<span class="ell">${esc(ind.t)}</span></a>` : '') +
    `<nav class="t-briciole solo-pc" aria-label="Percorso">${briciole}</nav><span class="spinta"></span>` +
    `<label class="ricerca t-cerca solo-pc">${ico('cerca', 18)}<input type="search" id="cerca-pc" placeholder="Cerca filoni, storie, luoghi" aria-label="Cerca filoni, storie, luoghi" value="${esc(S.q)}" autocomplete="off"></label>` +
    `<button type="button" class="t-stato${dettaglio ? ' su-pc' : ''}" data-az="aggiorna" aria-label="Ultimo aggiornamento ${giro}. Aggiorna ora"><span class="${S.errore ? '' : 'tx-v'}">${stato}</span><span class="mono">${giro}</span></button>` +
    `<button type="button" class="btn-quad solo-pc" data-az="aggiorna" aria-label="Aggiorna ora">${ico('aggiorna', 18)}</button>` +
    (dettaglio ? `<span class="t-azioni solo-tel">${azioni}</span>` : '') +
    `<a class="t-imp${dettaglio ? ' su-pc' : ''}" href="#/impostazioni" aria-label="Impostazioni">${ico('regola', 22)}</a>`;
}
/** Dove porta Indietro sul telefono. */
function indietro() {
  const I = S.I, r = S.rotta, tab = { oggi: 'Oggi', seguiti: 'Seguiti', preferiti: 'Preferiti', esplora: 'Esplora' };
  const aTab = { href: S.tab, t: tab[S.tab] };
  if (r.nome === 'storia') return r.da && Motore.nodo(I, r.da) ? { href: 'nodo/' + r.da, t: Motore.nome(I, r.da) } : aTab;
  if (r.nome === 'elenco') return { href: 'nodo/' + r.id, t: Motore.nome(I, r.id) };
  if (r.nome === 'nodo' && Motore.nodo(I, r.id)) {
    const g = I.genDi.get(Motore.nodo(I, r.id).id), gn = g && S.D.nodi.get(g);
    if (gn && gn.tipo === 'sotto') return { href: 'nodo/' + g, t: Motore.nome(I, g) };
    return aTab;
  }
  if (['fonti', 'guida', 'dati'].includes(r.nome)) return r.nome === 'guida' && r.id ? { href: 'guida', t: 'Guida' } : { href: 'impostazioni', t: 'Impostazioni' };
  return { href: S.tab, t: 'Indietro' };
}
