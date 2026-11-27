/* 30-motore: stati, fermo, viste, correzioni. Nessun accesso al DOM: si prova da solo. */
const Motore = (() => {
  const G = 86400000;
  const t = s => (s ? new Date(s).getTime() : 0);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function scelteVuote(par) {
    return {
      seguiti: [...(par.seguiti_iniziali || [])], nonSeguiti: [], stelle: [], rinomine: {}, sposta: {},
      tolte: [], giuste: [], unioni: {}, spostaNodo: {}, nascosti: [], attese: {}, note: {}, parole: {},
      annulla: {}, ultimaCopia: null
    };
  }
  function impostazioniVuote(fonti) {
    const f = {};
    (fonti || []).forEach(x => { f[x.id] = !!x.predefinita; });
    return {
      intervallo: 30, aggiornaApertura: true, lingueOriginali: ['it', 'en', 'fr', 'es'], altreLingue: 'traduci',
      tema: 'auto', fermo: 'auto', fonti: f, splash: true, perVolta: 10, scala: 'mesi'
    };
  }

  // ---------- vettori ----------
  function vettore(s) {
    if (s._v || !s.v) return s._v;
    let b;
    if (typeof atob === 'function') b = Uint8Array.from(atob(s.v), c => c.charCodeAt(0));
    else b = Uint8Array.from(Buffer.from(s.v, 'base64'));
    const v = new Float32Array(b.length);
    let n = 0;
    for (let i = 0; i < b.length; i++) { const x = b[i] > 127 ? b[i] - 256 : b[i]; v[i] = x; n += x * x; }
    n = Math.sqrt(n) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= n;
    s._v = v;
    return v;
  }
  function coseno(a, b) {
    if (!a || !b) return 0;
    let x = 0;
    for (let i = 0; i < a.length; i++) x += a[i] * b[i];
    return x;
  }

  // ---------- indice ----------
  function indice(D) {
    const { scelte: sc, imp, par } = D;
    const I = { D, figli: new Map(), alias: new Map(), membri: new Map(), di: new Map(), genDi: new Map() };
    for (const n of D.nodi.values()) (n.alias || []).forEach(a => I.alias.set(a, n.id));
    for (const [a, b] of Object.entries(sc.unioni)) I.alias.set(a, b);
    I.vero = id => { let x = id, k = 0; while (I.alias.has(x) && k++ < 20) x = I.alias.get(x); return x; };
    const nascosti = new Set(sc.nascosti);
    for (const n of D.nodi.values()) {
      if (sc.unioni[n.id] || n.stato === 'archiviato') continue;
      const gen = sc.spostaNodo[n.id] || n.gen || null;
      I.genDi.set(n.id, gen);
      if (nascosti.has(n.id)) continue;
      if (!I.figli.has(gen)) I.figli.set(gen, []);
      I.figli.get(gen).push(n.id);
    }
    for (const l of I.figli.values()) l.sort((a, b) => (D.nodi.get(a).o ?? 0) - (D.nodi.get(b).o ?? 0));
    // notizie visibili: fonte accesa e lingua non nascosta
    const orig = new Set(imp.lingueOriginali);
    I.notiziaVisibile = n => imp.fonti[n.f] !== false && (orig.has(n.l) || imp.altreLingue !== 'nascondi');
    // correzioni e apprendimento sul dispositivo (punto 68)
    const tolte = new Set(sc.tolte), giuste = new Set(sc.giuste);
    const spostate = Object.entries(sc.sposta).map(([sid, m]) => ({ s: D.storie.get(sid), da: m.da, a: m.a })).filter(x => x.s);
    const tolteSt = sc.tolte.map(k => { const [sid, nid] = k.split('|'); return { s: D.storie.get(sid), nid }; }).filter(x => x.s);
    const soglia = par.impara_soglia;
    const parole = Object.fromEntries(Object.entries(sc.parole).map(([k, v]) => [k, v.map(norm)]));
    for (const s of D.storie.values()) {
      let lista = [];
      const visti = new Set();
      for (const a of s.s || []) {
        const id = I.vero(a.id);
        if (visti.has(id) || !D.nodi.has(id)) continue;
        visti.add(id);
        lista.push({ id, c: a.c, m: a.m });
      }
      const mossa = sc.sposta[s.id];
      const togli = id => { lista = lista.filter(a => a.id !== id); };
      const metti = id => { if (!lista.some(a => a.id === id)) lista.push({ id, c: 1, m: 'sicura', locale: true }); };
      if (mossa) { togli(I.vero(mossa.da)); metti(I.vero(mossa.a)); }
      lista = lista.filter(a => !tolte.has(`${s.id}|${a.id}`));
      if (!mossa && (spostate.length || tolteSt.length) && s.v) {
        const v = vettore(s);
        for (const x of spostate) {
          if (x.s.id !== s.id && coseno(v, vettore(x.s)) >= soglia && lista.some(a => a.id === I.vero(x.da))) {
            togli(I.vero(x.da)); metti(I.vero(x.a));
          }
        }
        for (const x of tolteSt) {
          if (x.s.id !== s.id && coseno(v, vettore(x.s)) >= soglia) togli(I.vero(x.nid));
        }
      }
      for (const a of lista) {
        if (a.m === 'incerta' && (giuste.has(`${s.id}|${a.id}`) ||
            (parole[a.id] && parole[a.id].some(p => norm(s.t).includes(p))))) a.m = 'sicura';
        if (!I.membri.has(a.id)) I.membri.set(a.id, new Set());
        I.membri.get(a.id).add(s.id);
      }
      I.di.set(s.id, lista);
    }
    return I;
  }

  // ---------- albero ----------
  const nodo = (I, id) => I.D.nodi.get(I.vero(id));
  const nome = (I, id) => I.D.scelte.rinomine[I.vero(id)] || (nodo(I, id) || {}).nome || '';
  const figli = (I, id) => (I.figli.get(id) || []).map(x => I.D.nodi.get(x));
  function discendenti(I, id) {
    const out = [];
    const giro = x => (I.figli.get(x) || []).forEach(f => { out.push(f); giro(f); });
    giro(id);
    return out;
  }
  function antenati(I, id) {
    const out = [];
    let g = I.genDi.get(I.vero(id)), k = 0;
    while (g && k++ < 20) { out.unshift(g); g = I.genDi.get(g); }
    return out;
  }
  const categoria = (I, id) => { const a = antenati(I, id); return a.length ? a[0] : I.vero(id); };
  const haFigliSotto = (I, id) => figli(I, id).some(n => n.tipo === 'sotto');

  function storiaVisibile(I, s) {
    const nn = (s.n || []).map(i => I.D.notizie.get(i)).filter(Boolean);
    return !nn.length || nn.some(I.notiziaVisibile);
  }
  /** Storie del nodo (e dei discendenti), dalla piu recente. */
  function storieDi(I, id, conDiscendenti = true) {
    const ids = new Set(I.membri.get(I.vero(id)) || []);
    if (conDiscendenti) discendenti(I, I.vero(id)).forEach(d => (I.membri.get(d) || []).forEach(x => ids.add(x)));
    return [...ids].map(x => I.D.storie.get(x)).filter(s => s && storiaVisibile(I, s)).sort((a, b) => t(b.u) - t(a.u));
  }
  const assegnazione = (I, sid, nid) => (I.di.get(sid) || []).find(a => a.id === I.vero(nid));
  const doveSta = (I, sid) => (I.di.get(sid) || []).filter(a => !(I.D.scelte.nascosti || []).includes(a.id));

  // ---------- stati (punti 25, 48, 65, 66) ----------
  function sogliaFermo(I, id, storie) {
    const { par, imp } = I.D;
    if (imp.fermo === 14 || imp.fermo === 30) return imp.fermo;
    const date = storie.map(s => t(s.p)).sort((a, b) => a - b).slice(-(par.fermo_storie_ritmo + 1));
    if (date.length < par.fermo_poche_storie) return par.fermo_min_giorni;
    let somma = 0;
    for (let i = 1; i < date.length; i++) somma += date[i] - date[i - 1];
    const ritmo = somma / (date.length - 1) / G;
    return Math.min(par.fermo_max_giorni, Math.max(par.fermo_min_giorni, 2 * ritmo));
  }
  function statoProprio(I, n) {
    const a = I.D.scelte.annulla[n.id];
    let st = n.stato === 'concluso' ? 'concluso' : 'in corso';
    if (a && a.tipo === 'concluso' && st === 'concluso' && a.il === n.chiuso_il) st = 'in corso';
    if (a && a.tipo === 'riaperto' && st === 'in corso' && n.riaperto_il && a.il === n.riaperto_il) st = 'concluso';
    return st;
  }
  /** {stato: 'in corso'|'fermo'|'concluso', giorni, soglia, ultima} */
  function stato(I, id, adesso = I.D.adesso) {
    const n = nodo(I, id);
    if (!n) return { stato: 'in corso' };
    const sotto = figli(I, n.id).filter(f => f.tipo !== 'categoria');
    if (sotto.length && n.tipo !== 'sotto' || (n.tipo === 'sotto' && haFigliSotto(I, n.id))) {
      const st = sotto.map(f => stato(I, f.id, adesso));
      const ultima = st.map(x => x.ultima).filter(Boolean).sort().pop() || null;
      if (st.some(x => x.stato === 'in corso')) return { stato: 'in corso', ultima };
      if (st.some(x => x.stato === 'fermo')) return { stato: 'fermo', ultima, giorni: Math.min(...st.filter(x => x.giorni != null).map(x => x.giorni)) };
      if (st.length && st.every(x => x.stato === 'concluso')) return { stato: 'concluso', ultima, chiuso: n.chiuso_il };
      return { stato: 'in corso', ultima };
    }
    const storie = storieDi(I, n.id, false);
    const ultima = [storie.length ? storie[0].u : null, n.ultima].filter(Boolean).sort().pop() || null;
    if (statoProprio(I, n) === 'concluso') return { stato: 'concluso', ultima, chiuso: n.chiuso_il };
    const giorni = ultima ? Math.floor((adesso - t(ultima)) / G) : 0;
    const soglia = sogliaFermo(I, n.id, storie);
    const attesa = I.D.scelte.attese[n.id];
    if (giorni > soglia && !(attesa && t(attesa) > adesso)) return { stato: 'fermo', giorni, soglia, ultima };
    return { stato: 'in corso', giorni, soglia, ultima };
  }

  // ---------- seguiti e preferiti ----------
  function seguito(I, id) {
    const sc = I.D.scelte;
    for (const x of [I.vero(id), ...antenati(I, id).reverse()]) {
      if (sc.nonSeguiti.includes(x)) return false;
      if (sc.seguiti.includes(x)) return true;
    }
    return false;
  }
  function statoSegui(I, id) {
    const sc = I.D.scelte, dd = discendenti(I, I.vero(id));
    if (seguito(I, id)) return dd.some(d => sc.nonSeguiti.includes(d)) ? 'in parte' : 'seguita';
    return dd.some(d => sc.seguiti.includes(d)) ? 'in parte' : 'no';
  }
  function segui(I, id, si) {
    const sc = I.D.scelte, v = I.vero(id), dd = new Set(discendenti(I, v));
    sc.seguiti = sc.seguiti.filter(x => x !== v && !dd.has(x));
    sc.nonSeguiti = sc.nonSeguiti.filter(x => x !== v && !dd.has(x));
    const daSopra = antenati(I, v).reverse().find(x => sc.seguiti.includes(x) || sc.nonSeguiti.includes(x));
    const ereditato = daSopra ? sc.seguiti.includes(daSopra) : false;
    if (si && !ereditato) sc.seguiti.push(v);
    if (!si && ereditato) sc.nonSeguiti.push(v);
  }
  const stella = (I, id) => I.D.scelte.stelle.includes(id);
  function cambiaStella(I, id) {
    const sc = I.D.scelte;
    sc.stelle = sc.stelle.includes(id) ? sc.stelle.filter(x => x !== id) : [...sc.stelle, id];
  }

  // ---------- Oggi (punto 69) ----------
  function daQuando(rif, adesso) {
    const r = new Date(rif), a = new Date(adesso);
    const stesso = r.toDateString() === a.toDateString();
    const y = new Date(a); y.setDate(y.getDate() - 1);
    const h = r.getHours();
    if (stesso) return h < 12 ? 'da stamattina' : h < 18 ? 'da oggi pomeriggio' : 'da stasera';
    if (r.toDateString() === y.toDateString()) return h < 12 ? 'da ieri mattina' : h < 18 ? 'da ieri pomeriggio' : 'da ieri sera';
    if ((a - r) < 6 * G) return 'da ' + ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'][r.getDay()];
    return `dal ${r.getDate()} ${MESI_M[r.getMonth()]}`;
  }
  const MESI_M = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  const hhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  function frase(n, rif, adesso) {
    if (!rif) return n ? `${n === 1 ? '1 filone si è mosso' : n + ' filoni si sono mossi'} negli ultimi giorni.` : 'Nessuna novità per ora.';
    if (n) return `${n === 1 ? '1 filone si è mosso' : n + ' filoni si sono mossi'} ${daQuando(rif, adesso)}.`;
    const r = new Date(rif), a = new Date(adesso);
    if (r.toDateString() === a.toDateString()) return `Nessuna novità dalle ${hhmm(r)}.`;
    return `Nessuna novità dal ${r.getDate()} ${MESI_M[r.getMonth()]} alle ${hhmm(r)}.`;
  }
  function oggi(I, rif, adesso = I.D.adesso) {
    const lim = rif ? t(rif) : adesso - 2 * G;
    const carte = [], eventi = [];
    for (const id of I.genDi.keys()) {
      const n = I.D.nodi.get(id);
      if (n.tipo !== 'sotto' || I.D.scelte.nascosti.includes(id) || !seguito(I, id)) continue;
      const nuove = storieDi(I, id, false).filter(s => t(s.u) > lim);
      const st = statoProprio(I, n);
      if (nuove.length) {
        carte.push({ id, s: nuove[0], quante: nuove.length, nuovo: t(n.nato) > lim,
                     riaperto: !!n.riaperto_il && t(n.riaperto_il) > lim && st === 'in corso' });
      }
      if (n.chiuso_il && t(n.chiuso_il) > lim && st === 'concluso') eventi.push({ tipo: 'concluso', id, il: n.chiuso_il });
      if (n.riaperto_il && t(n.riaperto_il) > lim && st === 'in corso') eventi.push({ tipo: 'riaperto', id, il: n.riaperto_il });
    }
    const conFigli = new Set(carte.flatMap(c => antenati(I, c.id)));
    const tenute = carte.filter(c => !conFigli.has(c.id)).sort((a, b) => t(b.s.u) - t(a.s.u));
    return { carte: tenute, eventi: eventi.sort((a, b) => t(b.il) - t(a.il)), frase: frase(tenute.length, rif, adesso) };
  }

  // ---------- frasi dei nodi ----------
  function fonteNome(I, id) { const f = (I.D.fonti || []).find(x => x.id === id); return f ? f.nome : id; }
  function notizieVisibili(I, s) {
    return (s.n || []).map(i => I.D.notizie.get(i)).filter(n => n && I.notiziaVisibile(n)).sort((a, b) => t(a.d) - t(b.d));
  }
  const fontiVisibili = (I, s) => { const nn = notizieVisibili(I, s); return nn.length ? new Set(nn.map(n => n.f)).size : s.nf; };
  function titolo(I, s) {
    const imp = I.D.imp, orig = new Set(imp.lingueOriginali);
    const nn = notizieVisibili(I, s);
    let n = nn.find(x => x.t === s.t);
    if (!n) n = nn.find(x => orig.has(x.l)) || nn[0];
    if (!n) return { t: s.t, l: s.tl };
    if (orig.has(n.l) || imp.altreLingue !== 'traduci' || !n.it || !n.it.t) return { t: n.t, l: n.l };
    return { t: n.it.t, l: 'it', tradotto: n.l, originale: n.t };
  }
  /** Frase-risposta di un nodo: {testo, forte, coda} senza HTML. */
  function fraseNodo(I, id, adesso = I.D.adesso, quando) {
    const n = nodo(I, id), st = stato(I, id, adesso), storie = storieDi(I, id);
    if (!storie.length) return { testo: 'Ancora nessuna storia.' };
    const ultima = storie[0], q = quando(ultima.u);
    const nf = fontiVisibili(I, ultima);
    const prima = notizieVisibili(I, ultima)[0];
    const coda = prima ? `(${fonteNome(I, prima.f)}${nf > 1 ? ` e ${nf === 2 ? 'un\'altra fonte' : 'altre ' + (nf - 1) + ' fonti'}` : ''}).` : '';
    const tit = titolo(I, ultima).t;
    if (st.stato === 'concluso') return { testo: `Concluso il ${dataTxt(st.chiuso || ultima.u)}. Ultima storia: `, forte: minuscolaIniziale(tit), coda: '.' };
    if (st.stato === 'fermo') return { testo: `Fermo da ${st.giorni} giorni, più del doppio del suo ritmo. Ultima storia ${q}: `, forte: minuscolaIniziale(tit), coda: '.' };
    if (n.tipo === 'sotto' && !haFigliSotto(I, n.id)) {
      const dal = storie[storie.length - 1].p;
      const giorni = Math.max(1, Math.floor((adesso - t(dal)) / G));
      return { testo: `In corso da ${giorni === 1 ? '1 giorno' : giorni + ' giorni'}. Ultima storia ${q}, raccontata da ${nf === 1 ? '1 fonte' : nf + ' fonti'}.` };
    }
    const dove = figli(I, n.id).find(f => (I.membri.get(f.id) || new Set()).has(ultima.id));
    return { testo: `Ultima storia ${q}${dove ? ', in ' + nome(I, dove.id) : ''}: `, forte: minuscolaIniziale(tit), coda: ' ' + coda };
  }
  const dataTxt = s => { const d = new Date(s); return `${d.getDate()} ${MESI_M[d.getMonth()]} ${d.getFullYear()}`; };
  // minuscola solo se l'inizio non e un nome proprio ("Porto di Levante, ..." resta com'e)
  const minuscolaIniziale = s => {
    if (!s || !/^[A-ZÀ-Ý][a-zà-ý]/.test(s)) return s;
    const p = s.split(/\s+/).slice(1, 4);
    return p.some(w => /^[A-ZÀ-Ý]/.test(w)) ? s : s[0].toLowerCase() + s.slice(1);
  };

  // ---------- conteggi ----------
  function conteggi(I, id) {
    const dd = discendenti(I, I.vero(id)).map(x => I.D.nodi.get(x));
    const storie = storieDi(I, id);
    const fonti = new Set();
    storie.forEach(s => notizieVisibili(I, s).forEach(n => fonti.add(n.f)));
    return {
      filoni: dd.filter(n => n.tipo === 'filone').length, sotto: dd.filter(n => n.tipo === 'sotto').length,
      figliSotto: figli(I, id).filter(n => n.tipo === 'sotto').length,
      // le storie più vecchie possono non essere ancora sul dispositivo: vale il conteggio del raccoglitore
      storie: Math.max(storie.length, (nodo(I, id) || {}).ns || 0), fonti: fonti.size,
      dal: [storie.length ? storie[storie.length - 1].p : null, (nodo(I, id) || {}).tipo === 'sotto' ? nodo(I, id).nato : null].filter(Boolean).sort()[0] || null
    };
  }

  // ---------- ricerca (punto 70) ----------
  function cerca(I, q, max = 20) {
    const k = norm(q).trim();
    if (k.length < 2) return { nodi: [], storie: [] };
    const nodi = [...I.genDi.keys()].filter(id => !I.D.scelte.nascosti.includes(id) && norm(nome(I, id)).includes(k)).slice(0, max);
    const storie = [];
    for (const s of I.D.storie.values()) {
      if (storie.length >= max) break;
      const testi = [s.t, ...(s.n || []).map(i => I.D.notizie.get(i)).filter(Boolean).flatMap(n => [n.t, n.it && n.it.t])];
      if (testi.some(x => norm(x).includes(k)) && storiaVisibile(I, s)) storie.push(s);
    }
    return { nodi, storie: storie.sort((a, b) => t(b.u) - t(a.u)) };
  }

  // ---------- esportazioni e copia di sicurezza (punti 71-72) ----------
  function markdown(I, id) {
    const n = nodo(I, id), c = conteggi(I, id), st = stato(I, id);
    const righe = [`# ${nome(I, id)}`, '', `${antenati(I, id).map(a => nome(I, a)).join(' › ')}`, '',
      `${maiuscolaIniziale(st.stato)} - ${c.storie} storie - ${c.fonti} fonti${c.dal ? ' - dal ' + dataTxt(c.dal) : ''}`];
    const nota = I.D.scelte.note[n.id];
    if (nota) righe.push('', `> ${nota.replace(/\n/g, '\n> ')}`);
    righe.push('', '## Storie');
    for (const s of storieDi(I, id)) {
      righe.push('', `### ${dataTxt(s.p)} - ${titolo(I, s).t}`);
      for (const x of notizieVisibili(I, s)) righe.push(`- ${fonteNome(I, x.f)} (${x.l.toUpperCase()}): [${x.t}](${x.u})${x.it && x.it.t && x.l !== 'it' ? ` - in italiano: ${x.it.t}` : ''}`);
    }
    return righe.join('\n') + '\n';
  }
  const maiuscolaIniziale = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  /** Storie da tenere: rami seguiti o con stella per sempre, le altre per N giorni. */
  function daTenere(I, s, adesso = I.D.adesso) {
    if (I.D.scelte.stelle.includes(s.id)) return true;
    if ((I.di.get(s.id) || []).some(a => seguito(I, a.id) || I.D.scelte.stelle.includes(a.id))) return true;
    return adesso - t(s.u) < I.D.par.giorni_storie_non_seguite * G;
  }
  function copia(I, adesso = I.D.adesso) {
    const storie = [...I.D.storie.values()].filter(s => daTenere(I, s, adesso)).map(({ _v, ...s }) => s);
    const ids = new Set(storie.flatMap(s => s.n || []));
    return { app: 'scia', v: 1, creato: new Date(adesso).toISOString(), scelte: I.D.scelte, impostazioni: I.D.imp,
             storie, notizie: [...I.D.notizie.values()].filter(n => ids.has(n.id)) };
  }
  function unisciCopia(D, c, modo) {
    if (!c || c.app !== 'scia') throw new Error('Il file non è una copia di scia.');
    if (modo === 'sostituisci') return { scelte: { ...scelteVuote(D.par), ...c.scelte }, imp: { ...D.imp, ...c.impostazioni }, storie: c.storie || [], notizie: c.notizie || [] };
    const a = D.scelte, b = c.scelte || {};
    const u = (x, y) => [...new Set([...(x || []), ...(y || [])])];
    const scelte = { ...a };
    for (const k of ['seguiti', 'nonSeguiti', 'stelle', 'tolte', 'giuste', 'nascosti']) scelte[k] = u(a[k], b[k]);
    for (const k of ['rinomine', 'sposta', 'unioni', 'spostaNodo', 'attese', 'note', 'parole', 'annulla']) scelte[k] = { ...(b[k] || {}), ...(a[k] || {}) };
    scelte.seguiti = scelte.seguiti.filter(x => !(a.nonSeguiti || []).includes(x) || (b.seguiti || []).includes(x));
    return { scelte, imp: D.imp, storie: c.storie || [], notizie: c.notizie || [] };
  }

  /** Corsie della linea del tempo: intervallo e tacche per Settimane, Mesi, Anni. */
  function scala(tipo, inizio, adesso) {
    const a = new Date(adesso);
    let da, a2, tacche = [];
    if (tipo === 'settimane') {
      da = new Date(a); da.setHours(0, 0, 0, 0); da.setDate(da.getDate() - ((da.getDay() + 6) % 7) - 7 * 11);
      a2 = new Date(da); a2.setDate(a2.getDate() + 7 * 12);
      for (let d = new Date(da); d < a2; d.setDate(d.getDate() + 7)) tacche.push({ t: d.getTime(), et: `${d.getDate()} ${MESI_M[d.getMonth()]}` });
    } else if (tipo === 'anni') {
      const y0 = Math.min(new Date(inizio || adesso).getFullYear(), a.getFullYear() - 1);
      da = new Date(y0, 0, 1); a2 = new Date(a.getFullYear() + 1, 0, 1);
      for (let y = y0; y <= a.getFullYear(); y++) tacche.push({ t: new Date(y, 0, 1).getTime(), et: String(y) });
    } else {
      const i = new Date(inizio || adesso);
      let m0 = new Date(i.getFullYear(), i.getMonth(), 1);
      const min = new Date(a.getFullYear(), a.getMonth() - 11, 1);
      if (m0 < min) m0 = min;
      if ((a.getFullYear() - m0.getFullYear()) * 12 + a.getMonth() - m0.getMonth() < 3) m0 = new Date(a.getFullYear(), a.getMonth() - 3, 1);
      da = m0; a2 = new Date(a.getFullYear(), a.getMonth() + 1, 1);
      for (let d = new Date(da); d < a2; d.setMonth(d.getMonth() + 1)) tacche.push({ t: d.getTime(), et: MESI_M[d.getMonth()] });
    }
    const anni = [];
    for (let y = new Date(da).getFullYear(); y <= new Date(a2 - 1).getFullYear(); y++) {
      anni.push({ da: Math.max(da.getTime(), new Date(y, 0, 1).getTime()), a: Math.min(a2.getTime(), new Date(y + 1, 0, 1).getTime()), et: String(y) });
    }
    return { da: da.getTime(), a: a2.getTime(), tacche, anni };
  }

  return {
    scelteVuote, impostazioniVuote, indice, nodo, nome, figli, discendenti, antenati, categoria, haFigliSotto,
    storieDi, assegnazione, doveSta, stato, statoProprio, sogliaFermo, seguito, statoSegui, segui, stella, cambiaStella,
    oggi, frase, daQuando, fraseNodo, titolo, notizieVisibili, fontiVisibili, fonteNome, conteggi, cerca, markdown,
    daTenere, copia, unisciCopia, scala, vettore, coseno, storiaVisibile
  };
})();
if (typeof module === 'object') module.exports = Motore;
