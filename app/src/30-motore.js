/* 30-motore: viste, letti, correzioni, albero degli eventi. Nessun accesso al DOM: si prova da solo. */
const Motore = (() => {
  const G = 86400000;
  const t = s => (s ? new Date(s).getTime() : 0);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function scelteVuote(par) {
    return {
      seguiti: [...(par.seguiti_iniziali || [])], nonSeguiti: [], stelle: [], rinomine: {}, sposta: {},
      tolte: [], giuste: [], unioni: {}, spostaNodo: {}, nascosti: [], note: {}, parole: {},
      visti: {}, separati: [], primoAvvio: null, ultimaCopia: null
    };
  }
  function impostazioniVuote(fonti, par = {}) {
    const f = {};
    (fonti || []).forEach(x => { f[x.id] = !!x.predefinita; });
    const l = par.larghezze || { nav: [0, 0, 290], det: [0, 0, 360] };
    return {
      intervallo: 30, aggiornaApertura: true, lingueOriginali: [...(par.lingue_originali || ['it', 'en', 'es'])], altreLingue: 'traduci',
      tema: 'auto', fonti: f, splash: true, perVolta: 10, scala: 'adatta', larghezze: { nav: l.nav[2], det: l.det[2] }, v02: true
    };
  }
  /** Una volta sola: chi aveva il predefinito della 0.1 (IT, EN, FR, ES) passa al nuovo, FR tradotto (punto 79). */
  /** Scelte della 0.1: Esteri diventa Mondo. */
  function migraScelte(sc) {
    for (const k of ['seguiti', 'nonSeguiti', 'stelle', 'nascosti']) sc[k] = (sc[k] || []).map(x => (x === 'esteri' ? 'mondo' : x));
    delete sc.attese; delete sc.annulla;
    return sc;
  }
  function migra(imp, par) {
    if (imp.v02) return imp;
    const vecchio = ['it', 'en', 'fr', 'es'];
    if ((imp.lingueOriginali || []).slice().sort().join() === vecchio.slice().sort().join()) imp.lingueOriginali = [...par.lingue_originali];
    delete imp.fermo;
    if (!imp.larghezze) imp.larghezze = { nav: par.larghezze.nav[2], det: par.larghezze.det[2] };
    if (['settimane', 'mesi', 'anni'].includes(imp.scala) === false) imp.scala = 'adatta';
    imp.v02 = true;
    return imp;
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
    // Separa (punto 62): il sotto-filone fuso torna per conto suo, solo su questo dispositivo
    const separate = new Map();
    for (const [resta, va] of sc.separati || []) {
      const r = D.nodi.get(resta), f = r && (r.fuso_da || []).find(x => x.id === va);
      if (!f) continue;
      D.nodi.set(va, { id: va, tipo: 'sotto', nome: f.nome, gen: r.gen, nato: r.nato, ns: f.n, separato: true });
      I.alias.delete(va);
      (f.storie || []).forEach(sid => separate.set(sid, { da: resta, a: va }));
    }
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
      const sep = separate.get(s.id);
      if (sep) lista = lista.map(a => (a.id === sep.da ? { ...a, id: sep.a } : a));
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

  // ---------- ultima storia, nuovo e letto (punti 64, 71-72) ----------
  function ultima(I, id) {
    const n = nodo(I, id), ss = storieDi(I, id);
    return [ss.length ? ss[0].u : null, n && n.ultima].filter(Boolean).sort().pop() || null;
  }
  /** Da quando un nodo e visto: aperto o segnato come letto, oppure il primo avvio. */
  const visto = (I, id) => [I.D.scelte.visti[I.vero(id)], I.D.scelte.primoAvvio].filter(Boolean).sort().pop() || null;
  const nuovo = (I, id) => { const n = nodo(I, id); return !!(n && n.tipo === 'sotto' && n.nato && t(n.nato) > t(visto(I, id))); };
  const nonViste = (I, id) => storieDi(I, id, false).filter(s => t(s.u) > t(visto(I, id))).length;
  function segnaLetti(I, ids, adesso = I.D.adesso) {
    const v = I.D.scelte.visti, il = new Date(adesso).toISOString();
    for (const id of ids) [I.vero(id), ...discendenti(I, I.vero(id))].forEach(x => { v[x] = il; });
  }
  /** Regole del trascinamento (punto 68): sotto-filone su filone o sotto-filone, filone su categoria. */
  function puoCadere(I, ids, meta) {
    const m = nodo(I, meta);
    return !!m && ids.length > 0 && ids.every(id => {
      const n = nodo(I, id);
      if (!n || n.id === m.id || discendenti(I, n.id).includes(m.id) || I.genDi.get(n.id) === m.id) return false;
      if (n.tipo === 'sotto') return m.tipo === 'filone' || m.tipo === 'sotto';
      if (n.tipo === 'filone') return m.tipo === 'categoria';
      return false;
    });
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
    const carte = [];
    for (const id of I.genDi.keys()) {
      const n = I.D.nodi.get(id);
      if (n.tipo !== 'sotto' || I.D.scelte.nascosti.includes(id) || !seguito(I, id)) continue;
      const da = t(I.D.scelte.visti[id]) || (rif ? t(rif) : adesso - 2 * G);  // Oggi guarda le aperture, non il primo avvio
      const nuove = storieDi(I, id, false).filter(s => t(s.u) > da);
      if (nuove.length) carte.push({ id, s: nuove[0], quante: nuove.length, nuovo: nuovo(I, id) });
    }
    const conFigli = new Set(carte.flatMap(c => antenati(I, c.id)));
    const tenute = carte.filter(c => !conFigli.has(c.id)).sort((a, b) => t(b.s.u) - t(a.s.u));
    return { carte: tenute, frase: frase(tenute.length, rif, adesso) };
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
  const dataTxt = s => { const d = new Date(s); return `${d.getDate()} ${MESI_M[d.getMonth()]} ${d.getFullYear()}`; };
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
    const n = nodo(I, id), c = conteggi(I, id);
    const righe = [`# ${nome(I, id)}`, '', `${antenati(I, id).map(a => nome(I, a)).join(' › ')}`, '',
      `${c.storie} storie - ${c.fonti} fonti${c.dal ? ' - dal ' + dataTxt(c.dal) : ''}`];
    const nota = I.D.scelte.note[n.id];
    if (nota) righe.push('', `> ${nota.replace(/\n/g, '\n> ')}`);
    righe.push('', '## Storie');
    for (const s of storieDi(I, id)) {
      righe.push('', `### ${dataTxt(s.p)} - ${titolo(I, s).t}`);
      for (const x of notizieVisibili(I, s)) righe.push(`- ${fonteNome(I, x.f)} (${x.l.toUpperCase()}): [${x.t}](${x.u})${x.it && x.it.t && x.l !== 'it' ? ` - in italiano: ${x.it.t}` : ''}`);
    }
    return righe.join('\n') + '\n';
  }

  /** Storie da tenere: rami seguiti o con stella per sempre, le altre per N giorni. */
  function daTenere(I, s, adesso = I.D.adesso) {
    if (I.D.scelte.stelle.includes(s.id)) return true;
    if ((I.di.get(s.id) || []).some(a => seguito(I, a.id) || I.D.scelte.stelle.includes(a.id))) return true;
    return adesso - t(s.u) < I.D.par.giorni_storie_non_seguite * G;
  }
  function copia(I, adesso = I.D.adesso) {
    const storie = [...I.D.storie.values()].filter(s => daTenere(I, s, adesso)).map(({ _v, ...s }) => s);
    const ids = new Set(storie.flatMap(s => s.n || []));
    return { app: 'scia', v: 2, creato: new Date(adesso).toISOString(), scelte: I.D.scelte, impostazioni: I.D.imp,
             storie, notizie: [...I.D.notizie.values()].filter(n => ids.has(n.id)) };
  }
  function unisciCopia(D, c, modo) {
    if (!c || !['scia', 'nodo'].includes(c.app)) throw new Error('Il file non è una copia di nodo.');
    if (modo === 'sostituisci') return { scelte: { ...scelteVuote(D.par), ...c.scelte }, imp: { ...D.imp, ...c.impostazioni }, storie: c.storie || [], notizie: c.notizie || [] };
    const a = D.scelte, b = c.scelte || {};
    const u = (x, y) => [...new Set([...(x || []), ...(y || [])])];
    const scelte = { ...a };
    for (const k of ['seguiti', 'nonSeguiti', 'stelle', 'tolte', 'giuste', 'nascosti']) scelte[k] = u(a[k], b[k]);
    for (const k of ['rinomine', 'sposta', 'unioni', 'spostaNodo', 'note', 'parole']) scelte[k] = { ...(b[k] || {}), ...(a[k] || {}) };
    scelte.visti = { ...(b.visti || {}) };
    for (const [k, v] of Object.entries(a.visti || {})) if (!scelte.visti[k] || v > scelte.visti[k]) scelte.visti[k] = v;
    const sep = new Set((a.separati || []).map(x => x.join('|')));
    scelte.separati = [...(a.separati || []), ...(b.separati || []).filter(x => !sep.has(x.join('|')))];
    scelte.seguiti = scelte.seguiti.filter(x => !(a.nonSeguiti || []).includes(x) || (b.seguiti || []).includes(x));
    return { scelte, imp: D.imp, storie: c.storie || [], notizie: c.notizie || [] };
  }

  /** Albero degli eventi (punto 55): intervallo [da, a] per la scala; Adatta va dalla prima storia a oggi. */
  function intervallo(scala, prima, adesso, par) {
    const fine = t(adesso);
    if (scala === 'adatta' || !par.albero_scale[scala]) {
      const span = Math.max(fine - (t(prima) || fine), 2 * G);
      return [fine - span * 1.06, fine + span * 0.05];
    }
    const span = par.albero_scale[scala] * G;
    return [fine - span * 0.96, fine + span * 0.04];
  }
  /** Tacche dell'asse: ore, giorni, settimane o mesi secondo l'ampiezza; forte = inizio di giorno o mese. */
  function tacche(da, a) {
    const ore = (a - da) / 3600000, out = [];
    const d = new Date(da);
    if (ore <= 40) {
      d.setMinutes(0, 0, 0); while (d.getHours() % 3) d.setHours(d.getHours() + 1);
      for (; d <= a; d.setHours(d.getHours() + 3)) if (d >= da) out.push({ t: d.getTime(), et: d.getHours() ? hhmm(d) : `${d.getDate()} ${MESI_M[d.getMonth()]}`, forte: !d.getHours() });
    } else if (ore <= 24 * 9) {
      d.setHours(0, 0, 0, 0);
      for (; d <= a; d.setHours(d.getHours() + 6)) if (d >= da) out.push({ t: d.getTime(), et: d.getHours() ? '' : `${d.getDate()} ${MESI_M[d.getMonth()]}`, forte: !d.getHours() });
    } else if (ore <= 24 * 75) {
      d.setHours(0, 0, 0, 0);
      for (; d <= a; d.setDate(d.getDate() + 1)) if (d >= da) out.push({ t: d.getTime(), et: d.getDay() === 1 ? `${d.getDate()} ${MESI_M[d.getMonth()]}` : '', forte: d.getDay() === 1 });
    } else {
      d.setDate(1); d.setHours(0, 0, 0, 0);
      for (; d <= a; d.setMonth(d.getMonth() + 1)) if (d >= da) out.push({ t: d.getTime(), et: MESI_M[d.getMonth()], forte: true });
    }
    return out;
  }

  return {
    scelteVuote, impostazioniVuote, migra, migraScelte, indice, nodo, nome, figli, discendenti, antenati, categoria, haFigliSotto,
    storieDi, assegnazione, doveSta, ultima, visto, nuovo, nonViste, segnaLetti, puoCadere, seguito, statoSegui, segui, stella, cambiaStella,
    oggi, frase, daQuando, titolo, notizieVisibili, fontiVisibili, fonteNome, conteggi, cerca, markdown,
    daTenere, copia, unisciCopia, intervallo, tacche, vettore, coseno, storiaVisibile
  };
})();
if (typeof module === 'object') module.exports = Motore;
