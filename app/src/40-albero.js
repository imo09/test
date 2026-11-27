/* 40-albero: pezzi dell'albero (esploratore del computer, albero dei Seguiti, stati a vista). */

/** Da quando una cosa e nuova: l'apertura precedente, o due giorni fa al primo avvio. */
const riferimento = () => (S.rif ? new Date(S.rif).getTime() : S.D.adesso - 2 * 86400000);

/** Pallino, pausa o spunta, sempre con la parola accanto dove serve (punto 104). */
function segnoStato(st, px = 9) {
  if (st === 'fermo') return `<span class="st-fermo" aria-hidden="true">${ico('pausa', px + 4)}</span>`;
  if (st === 'concluso') return `<span class="st-concluso" aria-hidden="true">${ico('spunta', px + 4)}</span>`;
  return `<span class="pallino" style="width:${px}px;height:${px}px" aria-hidden="true"></span>`;
}
function pillolaStato(st) {
  const p = { 'in corso': ['v', 'In corso'], fermo: ['o', 'Fermo'], concluso: ['a', 'Concluso'] }[st.stato] || ['v', 'In corso'];
  return `<span class="pillola p-${p[0]}">${st.stato === 'in corso' ? '<span class="pallino" aria-hidden="true"></span>' : segnoStato(st.stato, 8)}${p[1]}</span>`;
}
/** Testo a destra nelle righe: oggi, ieri, data di chiusura, fermo. */
function quandoNodo(st) {
  if (st.stato === 'concluso') return { t: data(st.chiuso || st.ultima), c: 'mono mu' };
  if (st.stato === 'fermo') return { t: 'fermo', c: 'tx-ot' };
  return st.ultima ? { t: quandoGiorno(st.ultima, S.D.adesso), c: 'mono tx-v' } : { t: '', c: '' };
}
const percorsoNodo = id => Motore.antenati(S.I, id).map(a => Motore.nome(S.I, a));

/** Esploratore a sinistra sul computer. */
function esploratore() {
  const I = S.I, att = S.rotta.nome === 'nodo' ? Motore.nodo(I, S.rotta.id) : null;
  const n = Motore.oggi(I, S.rif).carte.length;
  const voce = (href, icona, testo, extra = '', attivo = false) =>
    `<a class="es-voce" href="${href}"${attivo ? ' aria-current="page"' : ''}>${ico(icona, 18)}${testo}${extra}</a>`;
  let html = voce('#/oggi', 'oggi', 'Oggi', n ? `<span class="conta">${n}</span>` : '', S.rotta.nome === 'oggi') +
    voce('#/preferiti', 'stella', 'Preferiti', '', S.rotta.nome === 'preferiti') +
    voce('#/esplora', 'bussola', 'Esplora', '', S.rotta.nome === 'esplora') +
    '<div class="es-titolo">Seguiti</div>';
  const nuoviDa = riferimento();
  const riga = (id, liv) => {
    const nd = Motore.nodo(I, id), st = Motore.stato(I, id);
    const nuovo = nd.nato && new Date(nd.nato).getTime() > nuoviDa;
    const nuove = Motore.storieDi(I, id, false).filter(s => new Date(s.u).getTime() > nuoviDa).length;
    const destra = Motore.stella(I, id) ? `<span class="tx-o">${ico('stella', 12, 'pieno')}</span>` :
      nuovo ? '<span class="etichetta e-o">nuovo</span>' : nuove ? `<span class="conta c-v">${nuove}</span>` : '';
    const att2 = att && att.id === id;
    return `<a class="es-sotto${att2 ? ' attivo' : ''}" style="padding-left:${54 + liv * 18}px" href="#/nodo/${id}" data-cade="${id}"${att2 ? ' aria-current="page"' : ''}>${segnoStato(st.stato)}<span class="ell">${esc(Motore.nome(I, id))}</span><span class="spinta"></span>${destra}</a>` +
      Motore.figli(I, id).filter(f => f.tipo === 'sotto').map(f => riga(f.id, liv + 1)).join('');
  };
  for (const cat of Motore.figli(I, null)) {
    const segue = Motore.statoSegui(I, cat.id);
    if (segue === 'no') continue;
    const filoni = Motore.figli(I, cat.id).filter(f => Motore.figli(I, f.id).some(x => Motore.seguito(I, x.id)));
    const aperta = S.aperte.has(cat.id) || (att && Motore.categoria(I, att.id) === cat.id);
    html += `<button type="button" class="es-cat" data-az="apri-cat" data-id="${cat.id}" aria-expanded="${aperta}">${quadratino(cat.id, 26)}${esc(cat.nome)}${aperta ? '' : `<span class="spinta"></span><span class="mu piccolo">${plurale(filoni.length, 'filone', 'filoni')}</span>${ico('avanti', 14)}`}</button>`;
    if (!aperta) continue;
    for (const f of filoni) {
      const sotto = Motore.figli(I, f.id).filter(x => x.tipo === 'sotto' && Motore.seguito(I, x.id));
      html += `<a class="es-filone" href="#/nodo/${f.id}" data-cade="${f.id}">${ico('ramo', 14)}<span class="ell">${esc(Motore.nome(I, f.id))}</span></a>`;
      html += sotto.sort((a, b) => (Motore.stato(I, b.id).ultima || '').localeCompare(Motore.stato(I, a.id).ultima || '')).map(x => riga(x.id, 0)).join('');
    }
  }
  return html + '<div class="spinta-v"></div><a class="es-altro" href="#/esplora">' + ico('bussola', 16) + 'Esplora e segui altro</a>';
}

/** Albero dei Seguiti con filtri (punto 75). */
function alberoSeguiti(filtro) {
  const I = S.I;
  const passa = id => {
    const st = Motore.stato(I, id).stato;
    if (filtro === 'stella') return Motore.stella(I, id) || Motore.discendenti(I, id).some(d => Motore.stella(I, d));
    if (filtro === 'in corso') return st === 'in corso';
    if (filtro === 'fermi') return st === 'fermo';
    if (filtro === 'conclusi') return st === 'concluso';
    return true;
  };
  const rigaSotto = (id, liv) => {
    const st = Motore.stato(I, id), q = quandoNodo(st);
    const figli = Motore.figli(I, id).filter(f => f.tipo === 'sotto' && Motore.seguito(I, f.id));
    const forte = liv === 0 && figli.length;
    let html = `<a class="sg-riga${forte ? ' forte' : ''}" style="padding-left:${(liv ? 46 : 0) + 4}px" href="#/nodo/${id}">${segnoStato(st.stato, 12)}<span class="ell">${esc(Motore.nome(I, id))}</span>${Motore.stella(I, id) ? `<span class="tx-o">${ico('stella', 13, 'pieno')}</span>` : ''}<span class="spinta"></span>${figli.length ? ico('avanti', 16) : `<span class="${q.c}">${esc(q.t)}</span>`}</a>`;
    if (figli.length) html += figli.filter(f => filtro === 'tutti' || passa(f.id)).map(f => rigaSotto(f.id, liv + 1)).join('');
    return html;
  };
  let out = '';
  for (const cat of Motore.figli(I, null)) {
    if (Motore.statoSegui(I, cat.id) === 'no') continue;
    const filoni = Motore.figli(I, cat.id).map(f => ({ f, sotto: Motore.figli(I, f.id).filter(x => x.tipo === 'sotto' && Motore.seguito(I, x.id) && (filtro === 'tutti' || passa(x.id) || Motore.figli(I, x.id).some(y => passa(y.id)))) }))
      .filter(x => x.sotto.length);
    if (filtro !== 'tutti' && !filoni.length) continue;
    const c = Motore.conteggi(I, cat.id);
    const nuovi = Motore.discendenti(I, cat.id).filter(d => { const n = S.D.nodi.get(d); return n.tipo === 'sotto' && n.nato && new Date(n.nato).getTime() > riferimento() && Motore.seguito(I, d); }).length;
    const aperta = S.aperte.has(cat.id);
    out += `<section class="carta sg-cat"><button type="button" class="sg-testa" data-az="apri-cat" data-id="${cat.id}" aria-expanded="${aperta}">${quadratino(cat.id, 34)}<strong>${esc(cat.nome)}</strong>${nuovi ? `<span class="etichetta e-o">${nuovi} ${nuovi === 1 ? 'nuovo' : 'nuovi'}</span>` : ''}<span class="spinta"></span>${aperta ? ico('giu', 18) : `<span class="mu">${plurale(filoni.length, 'filone', 'filoni')}${c.sotto ? ' - ' + plurale(filoni.reduce((k, x) => k + x.sotto.length, 0), 'sotto-filone', 'sotto-filoni') : ''}</span>${ico('avanti', 18)}`}</button>`;
    if (aperta) {
      out += '<div class="sg-corpo">';
      for (const { f, sotto } of filoni) {
        out += `<a class="sg-filone" href="#/nodo/${f.id}">${ico('ramo', 17)}<span class="ell">${esc(Motore.nome(I, f.id))}</span></a>`;
        out += sotto.map(x => rigaSotto(x.id, 0)).join('');
      }
      out += '</div>';
    }
    out += '</section>';
  }
  return out || `<p class="vuoto">${filtro === 'tutti' ? 'Non segui ancora nessun ramo. Apri Esplora e tocca Segui.' : 'Nessun ramo con questo filtro.'}</p>`;
}
