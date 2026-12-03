/* 40-albero: navigatore del computer (selezione, trascinamento, letti), albero dei Seguiti, albero degli eventi. */

/** Testo a destra nelle righe: la data dell'ultima storia (niente stati, punto 64). */
function quandoNodo(id) {
  const u = Motore.ultima(S.I, id);
  return u ? quandoGiorno(u, S.D.adesso) : '';
}
const percorsoNodo = id => Motore.antenati(S.I, id).map(a => Motore.nome(S.I, a));
/** A destra: "nuovo" se mai aperto, altrimenti le storie non viste o la data. */
function destraNodo(id) {
  const I = S.I;
  if (Motore.stella(I, id)) return `<span class="tx-o">${ico('stella', 12, 'pieno')}</span>`;
  if (Motore.nuovo(I, id)) return '<span class="etichetta e-o">nuovo</span>';
  const k = Motore.nonViste(I, id);
  return k ? `<span class="conta c-v">${k}</span>` : `<span class="mono mu">${esc(quandoNodo(id))}</span>`;
}
const casella = id => S.selModo ? `<input type="checkbox" class="sel-cb" tabindex="-1" ${S.sel.has(id) ? 'checked' : ''} aria-label="Seleziona ${esc(Motore.nome(S.I, id))}">` : '';

/** Navigatore a sinistra sul computer (punti 66-71). */
function esploratore() {
  const I = S.I, att = S.rotta.nome === 'nodo' ? Motore.nodo(I, S.rotta.id) : null;
  const n = Motore.oggi(I, S.rif).carte.length;
  const voce = (href, icona, testo, extra = '', attivo = false) =>
    `<a class="es-voce" href="${href}"${attivo ? ' aria-current="page"' : ''}>${ico(icona, 18)}${testo}${extra}</a>`;
  let html = voce('#/oggi', 'oggi', 'Oggi', n ? `<span class="conta">${n}</span>` : '', S.rotta.nome === 'oggi') +
    voce('#/preferiti', 'stella', 'Preferiti', '', S.rotta.nome === 'preferiti') +
    voce('#/esplora', 'bussola', 'Esplora', '', S.rotta.nome === 'esplora') +
    `<div class="es-seg"><span class="es-titolo">Seguiti</span><span class="spinta"></span><button type="button" class="btn-t" data-az="sel-modo" aria-pressed="${S.selModo}">Seleziona</button><button type="button" class="btn-t" data-az="letti-tutto" title="Segna tutto come letto">${ico('letti', 15)}Tutto letto</button></div>`;
  const riga = (id, liv) => {
    const nd = Motore.nodo(I, id), att2 = att && att.id === id;
    return `<div class="es-sotto nr${att2 ? ' attivo' : ''}${Motore.nuovo(I, id) ? ' non-letto' : ''}" role="treeitem" tabindex="0" draggable="true" data-az="nav" data-id="${id}" data-cade="${id}" aria-selected="${S.sel.has(id)}"${att2 ? ' aria-current="page"' : ''} style="padding-left:${44 + liv * 16}px">${casella(id)}<span class="ell">${esc(Motore.nome(I, id))}</span><span class="spinta"></span>${destraNodo(id)}</div>` +
      Motore.figli(I, nd.id).filter(f => f.tipo === 'sotto').map(f => riga(f.id, liv + 1)).join('');
  };
  html += '<div class="es-albero" role="tree" aria-label="Categorie, filoni e sotto-filoni seguiti" aria-multiselectable="true">';
  for (const cat of Motore.figli(I, null)) {
    if (Motore.statoSegui(I, cat.id) === 'no') continue;
    const filoni = Motore.figli(I, cat.id).filter(f => Motore.figli(I, f.id).some(x => Motore.seguito(I, x.id)));
    const aperta = S.aperte.has(cat.id) || (att && Motore.categoria(I, att.id) === cat.id);
    const nuovi = Motore.discendenti(I, cat.id).filter(d => Motore.nuovo(I, d) && Motore.seguito(I, d)).length;
    html += `<div class="es-cat nr" role="treeitem" aria-expanded="${aperta}" data-cade="${cat.id}"><button type="button" class="es-cat-btn" data-az="apri-cat" data-id="${cat.id}">${ico(aperta ? 'giu' : 'avanti', 14)}${quadratino(cat.id, 26)}<span class="ell">${esc(cat.nome)}</span></button><span class="spinta"></span>${nuovi ? `<span class="etichetta e-o">${nuovi} ${nuovi === 1 ? 'nuovo' : 'nuovi'}</span>` : ''}<button type="button" class="btn-t az-cat" data-az="letti-cat" data-id="${cat.id}" aria-label="Segna come letti in ${esc(cat.nome)}" title="Segna come letti">${ico('letti', 15)}</button></div>`;
    if (!aperta) continue;
    for (const f of filoni) {
      const sotto = Motore.figli(I, f.id).filter(x => x.tipo === 'sotto' && Motore.seguito(I, x.id));
      html += `<div class="es-filone nr" role="treeitem" tabindex="0" draggable="true" data-az="nav" data-id="${f.id}" data-cade="${f.id}" aria-selected="${S.sel.has(f.id)}">${casella(f.id)}${ico('ramo', 14)}<span class="ell">${esc(Motore.nome(I, f.id))}</span></div>`;
      html += sotto.sort((a, b) => (Motore.ultima(I, b.id) || '').localeCompare(Motore.ultima(I, a.id) || '')).map(x => riga(x.id, 0)).join('');
    }
  }
  html += '</div><div class="spinta-v"></div>';
  if (S.sel.size) html += barraSelezione();
  return html + '<a class="es-altro" href="#/esplora">' + ico('bussola', 16) + 'Esplora e segui altro</a>';
}
/** Barra delle azioni sulla selezione (punto 67). */
function barraSelezione() {
  const ids = [...S.sel], sotto = ids.every(id => (Motore.nodo(S.I, id) || {}).tipo === 'sotto');
  return `<div class="barra-sel" role="toolbar" aria-label="Azioni sulla selezione"><strong>${plurale(ids.length, 'selezionato', 'selezionati')}</strong>` +
    '<button type="button" data-az="sel-letti">Segna come letti</button><button type="button" data-az="sel-sposta">Sposta in…</button>' +
    (sotto && ids.length > 1 ? '<button type="button" data-az="sel-unisci">Unisci</button>' : '') +
    `<button type="button" data-az="sel-segui">Non seguire</button><button type="button" class="x" data-az="sel-via" aria-label="Annulla la selezione">${ico('chiudi', 16)}</button></div>`;
}

/** Albero dei Seguiti con filtri Tutti, Nuovi, stella (punto 64). */
function alberoSeguiti(filtro) {
  const I = S.I;
  const passa = id => filtro === 'stella' ? (Motore.stella(I, id) || Motore.discendenti(I, id).some(d => Motore.stella(I, d)))
    : filtro === 'nuovi' ? (Motore.nuovo(I, id) || Motore.nonViste(I, id) > 0 || Motore.discendenti(I, id).some(d => Motore.nuovo(I, d) || Motore.nonViste(I, d) > 0)) : true;
  const rigaSotto = (id, liv) => {
    const figli = Motore.figli(I, id).filter(f => f.tipo === 'sotto' && Motore.seguito(I, f.id));
    const forte = (liv === 0 && figli.length) || Motore.nuovo(I, id);
    let html = `<a class="sg-riga${forte ? ' forte' : ''}${S.sel.has(id) ? ' scelta' : ''}" style="padding-left:${(liv ? 30 : 0) + 4}px" href="#/nodo/${id}" data-sel="${id}">${casella(id)}<span class="ell">${esc(Motore.nome(I, id))}</span><span class="spinta"></span>${destraNodo(id)}</a>`;
    if (figli.length) html += figli.filter(f => filtro === 'tutti' || passa(f.id)).map(f => rigaSotto(f.id, liv + 1)).join('');
    return html;
  };
  let out = '';
  for (const cat of Motore.figli(I, null)) {
    if (Motore.statoSegui(I, cat.id) === 'no') continue;
    const filoni = Motore.figli(I, cat.id).map(f => ({ f, sotto: Motore.figli(I, f.id).filter(x => x.tipo === 'sotto' && Motore.seguito(I, x.id) && (filtro === 'tutti' || passa(x.id))) }))
      .filter(x => x.sotto.length);
    if (filtro !== 'tutti' && !filoni.length) continue;
    const nuovi = Motore.discendenti(I, cat.id).filter(d => Motore.nuovo(I, d) && Motore.seguito(I, d)).length;
    const aperta = S.aperte.has(cat.id);
    out += `<section class="carta sg-cat"><div class="sg-testa-r"><button type="button" class="sg-testa" data-az="apri-cat" data-id="${cat.id}" aria-expanded="${aperta}">${quadratino(cat.id, 34)}<strong>${esc(cat.nome)}</strong>${nuovi ? `<span class="etichetta e-o">${nuovi} ${nuovi === 1 ? 'nuovo' : 'nuovi'}</span>` : ''}<span class="spinta"></span>${aperta ? ico('giu', 18) : `<span class="mu">${plurale(filoni.length, 'filone', 'filoni')}</span>${ico('avanti', 18)}`}</button>${aperta ? `<button type="button" class="btn-t" data-az="letti-cat" data-id="${cat.id}">${ico('letti', 15)}Tutti letti</button>` : ''}</div>`;
    if (aperta) {
      out += '<div class="sg-corpo">';
      for (const { f, sotto } of filoni) out += `<a class="sg-filone" href="#/nodo/${f.id}">${ico('ramo', 17)}<span class="ell">${esc(Motore.nome(I, f.id))}</span></a>` + sotto.map(x => rigaSotto(x.id, 0)).join('');
      out += '</div>';
    }
    out += '</section>';
  }
  return out || `<p class="vuoto">${filtro === 'tutti' ? 'Non segui ancora nessun ramo. Apri Esplora e tocca Segui.' : 'Nessun ramo con questo filtro.'}</p>`;
}

// ---------- albero degli eventi (punti 52-60) ----------
/** Righe: tronco (categoria), corsie (filoni), rami (sotto-filoni, con i figli). */
function righeAlbero(cat) {
  const I = S.I, righe = [{ tipo: 'cat', id: cat, nome: Motore.nome(I, cat), ss: [] }];
  const sottoRic = (id, liv) => Motore.figli(I, id).filter(x => x.tipo === 'sotto').flatMap(x => {
    const ss = Motore.storieDi(I, x.id, false);
    return ss.length ? [{ tipo: 'ev', id: x.id, nome: Motore.nome(I, x.id), ss, liv }, ...sottoRic(x.id, liv + 1)] : sottoRic(x.id, liv + 1);
  });
  for (const f of Motore.figli(I, cat).filter(x => x.tipo === 'filone')) {
    const tutte = Motore.storieDi(I, f.id);
    if (!tutte.length) continue;
    const aperto = !S.alb.chiusi.has(f.id);
    righe.push({ tipo: 'fil', id: f.id, nome: Motore.nome(I, f.id), aperto, ss: aperto ? Motore.storieDi(I, f.id, false) : tutte, n: tutte.length });
    if (aperto) righe.push(...sottoRic(f.id, 0).sort((a, b) => a.liv - b.liv || a.ss[a.ss.length - 1].p.localeCompare(b.ss[b.ss.length - 1].p)));
  }
  return righe;
}
/** SVG dell'albero. Colori dai gettoni del tema, nello style perché valgano in ogni browser. */
function alberoSvg({ righe, da, a, W, RH = 30, etichette = false, sel = null, selStoria = null, cat }) {
  const x = d => ((new Date(d).getTime() - da) / (a - da)) * W, Ht = righe.length * RH, k = (CATEGORIE[cat] || CATEGORIE.societa).k;
  const y = i => i * RH + (etichette ? RH * 0.66 : RH / 2), adesso = S.D.adesso.getTime();
  const tk = Motore.tacche(da, a), xo = Math.min(x(adesso), W), xs = 8;
  let g = tk.map(t => `<line x1="${x(t.t)}" x2="${x(t.t)}" y1="0" y2="${Ht}" style="stroke:var(--ll)" stroke-width="${t.forte ? 1.2 : 0.7}"/>`).join('');
  const tronco = righe[0] && righe[0].tipo === 'cat', iF = righe.map((r, i) => (r.tipo === 'fil' ? i : -1)).filter(i => i >= 0);
  if (tronco) g += `<line x1="${xs}" x2="${xo}" y1="${y(0)}" y2="${y(0)}" style="stroke:var(--kf)" class="k${k}" stroke-width="3" stroke-linecap="round"/>`;
  if (tronco && iF.length) g += `<line x1="${xs}" x2="${xs}" y1="${y(0)}" y2="${y(iF[iF.length - 1]) - 8}" style="stroke:var(--kf)" class="k${k}" stroke-width="2"/>`;
  const pt = (s, cy, attenua, nodo) => {
    const cx = x(s.p);
    if (cx < -10 || cx > W + 10) return '';
    const r = 3.4 + Math.min(Motore.fontiVisibili(S.I, s), 4) * 1.15, scelta = s.id === selStoria, tit = Motore.titolo(S.I, s).t;
    return `<g class="pt" data-az="albero-storia" data-id="${s.id}" data-x="${nodo}" tabindex="0" role="button" aria-label="${esc(data(s.p) + ', ' + ora(s.p) + ': ' + tit)}"><title>${esc(data(s.p) + ', ' + ora(s.p) + ': ' + tit)}</title>${scelta ? `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" style="stroke:var(--tx)" stroke-width="2"/>` : ''}<circle class="c" cx="${cx}" cy="${cy}" r="${r}" style="fill:var(${attenua ? '--al' : '--v'});stroke:var(--ca)" stroke-width="1.5"/></g>`;
  };
  const fy = {};
  let ultimaFy = null;
  righe.forEach((r, i) => {
    const cy = y(i), ss = r.ss.slice().sort((p, q) => p.p.localeCompare(q.p));
    if (etichette && r.tipo !== 'cat') g += `<text x="${r.tipo === 'ev' ? 22 + (r.liv || 0) * 10 : 18}" y="${cy - 10}" font-size="11.5" style="fill:var(${r.tipo === 'fil' ? '--tx' : '--t2'});font-family:var(--ui);font-weight:${r.tipo === 'fil' ? 600 : 400}">${esc(r.nome)}</text>`;
    if (r.tipo === 'fil') {
      ultimaFy = cy;
      g += `<path d="${tronco ? `M${xs} ${cy - 8} Q${xs} ${cy} ${xs + 8} ${cy}` : `M${xs} ${cy}`} H${xo}" fill="none" style="stroke:var(--al)" stroke-width="2"/>`;
      ss.forEach(s => { g += pt(s, cy, sel && r.aperto, r.id); });
    } else if (r.tipo === 'ev') {
      const gen = S.I.genDi.get(r.id), py = fy[gen] != null ? fy[gen] : ultimaFy;
      fy[r.id] = cy;
      const x0 = Math.max(x(ss[0].p), xs + 10), x1 = Math.max(x(ss[ss.length - 1].p), x0 + 2), on = r.id === sel;
      const col = on ? 'var(--kf)' : sel ? 'var(--al)' : 'var(--vl)';
      g += `<path class="k${k}" d="${py == null ? `M${x0} ${cy}` : `M${x0 - 14} ${py} C${x0 - 4} ${py} ${x0 - 8} ${cy} ${x0} ${cy}`} H${x1}" fill="none" style="stroke:${col}" stroke-width="${on ? 3 : 2}" stroke-linecap="round"/>`;
      g += `<line data-az="albero-ramo" data-id="${r.id}" x1="${x0 - 14}" x2="${x1 + 8}" y1="${cy}" y2="${cy}" style="stroke:transparent;cursor:pointer" stroke-width="16"/>`;
      ss.forEach(s => { g += pt(s, cy, sel && !on, r.id); });
    }
  });
  if (x(adesso) <= W) g += `<line x1="${x(adesso)}" x2="${x(adesso)}" y1="0" y2="${Ht}" style="stroke:var(--o)" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${x(adesso) - 4}" y="11" text-anchor="end" font-size="10.5" style="fill:var(--ot);font-family:var(--mono)">oggi</text>`;
  return { svg: `<svg width="${W}" height="${Ht}" viewBox="0 0 ${W} ${Ht}" role="group" aria-label="Albero degli eventi di ${esc(Motore.nome(S.I, cat))}">${g}</svg>`, tk, x };
}
/** Guscio dell'albero sul computer: si riempie dopo il disegno, quando la larghezza è nota. */
function alberoEventi(cat) {
  return `<section class="albero solo-pc" aria-label="Albero degli eventi" data-cat="${cat}"><div class="al-carta"><div class="al-testa"><h2>${ico('ramo', 16)}Albero degli eventi</h2>${infoBtn('linea', 'Come leggere l\'albero degli eventi')}<span class="mu piccolo">${esc(Motore.nome(S.I, cat))}</span><span class="spinta"></span>` +
    `<div class="segmenti chiari piccolo" role="group" aria-label="Scala del tempo">${[['adatta', 'Adatta'], ['giorni', 'Giorni'], ['settimane', 'Settimane'], ['mesi', 'Mesi'], ['anni', 'Anni']].map(([k, t]) => `<button type="button" data-az="scala" data-id="${k}" aria-pressed="${S.alb.scala === k}">${t}</button>`).join('')}</div>` +
    `<button type="button" class="btn-p" data-az="albero-pan" data-id="-1" aria-label="Indietro nel tempo">${ico('indietro', 15)}</button><button type="button" class="btn-p" data-az="albero-pan" data-id="1" aria-label="Avanti nel tempo">${ico('avanti', 15)}</button>` +
    `<button type="button" class="btn-t" data-az="albero-oggi">Oggi</button><button type="button" class="btn-t" data-az="albero-riduci">${S.alb.chiusi.size ? 'Espandi' : 'Riduci'}</button></div>` +
    '<div class="al-corpo"><div class="al-et"></div><div class="al-tr" tabindex="0" aria-label="Disegno dell\'albero: trascina o usa le frecce per spostarti nel tempo"></div></div><div class="al-asse"><span class="al-anno"></span><div class="al-tk"></div></div></div></section>';
}
/** Intervallo di tempo dell'albero per la categoria (resta finché non cambia categoria). */
function intervalloAlbero(cat) {
  if (S.alb.cat !== cat || !S.alb.da) {
    const ss = Motore.storieDi(S.I, cat), prima = ss.length ? ss[ss.length - 1].p : null;
    [S.alb.da, S.alb.a] = Motore.intervallo(S.alb.scala, prima, S.D.adesso, S.D.par);
    S.alb.cat = cat;
  }
  return [S.alb.da, S.alb.a];
}
function riempiAlberi() {
  const box = document.querySelector('.albero[data-cat]');
  if (!box) return;
  const cat = box.dataset.cat, righe = righeAlbero(cat), [da, a] = intervalloAlbero(cat);
  const tr = box.querySelector('.al-tr'), W = Math.max(200, tr.clientWidth || 600);
  const sel = S.rotta.nome === 'nodo' ? Motore.nodo(S.I, S.rotta.id) : S.rotta.da ? Motore.nodo(S.I, S.rotta.da) : null;
  const { svg, tk, x } = alberoSvg({ righe, da, a, W, sel: sel && sel.tipo === 'sotto' ? sel.id : null, selStoria: S.rotta.nome === 'storia' ? S.rotta.id : null, cat });
  tr.innerHTML = svg;
  box.querySelector('.al-et').innerHTML = righe.map(r => r.tipo === 'cat' ? `<div class="ar cat">${quadratino(cat, 20)}<span class="ell">${esc(r.nome)}</span></div>`
    : r.tipo === 'fil' ? `<button type="button" class="ar fil" data-az="albero-filone" data-id="${r.id}" aria-expanded="${r.aperto}">${ico(r.aperto ? 'giu' : 'avanti', 14)}<span class="ell">${esc(r.nome)}</span><span class="n mono">${r.n}</span></button>`
      : `<a class="ar ev${sel && sel.id === r.id ? ' sel' : ''}" href="#/nodo/${r.id}" style="padding-left:${30 + r.liv * 12}px"><span class="ell">${esc(r.nome)}</span><span class="n mono">${r.ss.length}</span></a>`).join('');
  box.querySelector('.al-tk').innerHTML = tk.filter(t => t.et).map(t => `<span style="left:${x(t.t)}px">${t.et}</span>`).join('');
  const y1 = new Date(da).getFullYear(), y2 = new Date(a).getFullYear();
  box.querySelector('.al-anno').textContent = y1 === y2 ? y2 : `${y1}-${y2}`;
}
/** Linea del tempo del solo sotto-filone (telefono, punto 59). */
function lineaSotto(id) {
  const ss = Motore.storieDi(S.I, id);
  if (!ss.length) return '';
  const prima = ss[ss.length - 1].p, [da, a] = Motore.intervallo('adatta', prima, S.D.adesso, S.D.par);
  const { svg, tk, x } = alberoSvg({ righe: [{ tipo: 'ev', id, nome: '', ss, liv: 0 }], da, a, W: 326, RH: 40, sel: id, cat: Motore.categoria(S.I, id) });
  return `<section class="carta linea-sotto solo-tel" aria-label="Linea del tempo"><div class="ls-testa"><strong>Linea del tempo</strong><span class="spinta"></span><span class="mono mu">${new Date(a).getFullYear()}</span></div>${svg}<div class="ls-asse">${tk.filter(t => t.et).map(t => `<span style="left:${x(t.t)}px">${t.et}</span>`).join('')}</div></section>`;
}
/** Albero della categoria sul telefono: scorre di lato, etichette sopra le corsie. */
function alberoTelefono(cat) {
  const righe = righeAlbero(cat);
  if (righe.length < 2) return '';
  const ss = Motore.storieDi(S.I, cat), [da, a] = Motore.intervallo('adatta', ss.length ? ss[ss.length - 1].p : null, S.D.adesso, S.D.par);
  const W = 640, { svg, tk, x } = alberoSvg({ righe, da, a, W, RH: 36, etichette: true, cat });
  return `<section class="carta al-tel solo-tel" aria-label="Albero degli eventi"><div class="ls-testa"><strong>${ico('ramo', 15)}Albero degli eventi</strong><span class="spinta"></span><span class="mono mu">scorri</span></div><div class="al-tel-scorri">${svg}<div class="ls-asse" style="width:${W}px">${tk.filter(t => t.et).map(t => `<span style="left:${x(t.t)}px">${t.et}</span>`).join('')}</div></div></section>`;
}
