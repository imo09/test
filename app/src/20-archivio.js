/* 20-archivio: IndexedDB del dispositivo (notizie, storie, nodi, scelte, impostazioni, meta).
   Se IndexedDB manca (prove, navigazione privata) tiene tutto in memoria. */
const Archivio = (() => {
  const NOME = 'scia', VERSIONE = 1, TABELLE = ['notizie', 'storie', 'nodi', 'kv'];
  let db = null;
  const mem = { notizie: new Map(), storie: new Map(), nodi: new Map(), kv: new Map() };
  const chiave = tab => (tab === 'kv' ? 'k' : 'id');

  function apri() {
    return new Promise(ok => {
      if (typeof indexedDB === 'undefined') return ok(false);
      try {
        const r = indexedDB.open(NOME, VERSIONE);
        r.onupgradeneeded = () => TABELLE.forEach(t => { if (!r.result.objectStoreNames.contains(t)) r.result.createObjectStore(t, { keyPath: chiave(t) }); });
        r.onsuccess = () => { db = r.result; ok(true); };
        r.onerror = () => ok(false);
      } catch (e) { ok(false); }
    });
  }
  function giro(tab, modo, fn) {
    return new Promise((ok, ko) => {
      const tr = db.transaction(tab, modo);
      const st = tr.objectStore(tab);
      const esito = fn(st);
      tr.oncomplete = () => ok(esito && esito.result !== undefined ? esito.result : undefined);
      tr.onerror = () => ko(tr.error);
    });
  }
  async function tutti(tab) {
    if (!db) return [...mem[tab].values()];
    return giro(tab, 'readonly', st => st.getAll());
  }
  async function metti(tab, righe) {
    if (!righe.length) return;
    if (!db) { righe.forEach(r => mem[tab].set(r[chiave(tab)], r)); return; }
    return giro(tab, 'readwrite', st => { righe.forEach(r => st.put(r)); });
  }
  async function togli(tab, ids) {
    if (!ids.length) return;
    if (!db) { ids.forEach(i => mem[tab].delete(i)); return; }
    return giro(tab, 'readwrite', st => { ids.forEach(i => st.delete(i)); });
  }
  async function leggi(k, predefinito) {
    if (!db) return mem.kv.has(k) ? mem.kv.get(k).v : predefinito;
    const r = await giro('kv', 'readonly', st => st.get(k));
    return r ? r.v : predefinito;
  }
  const scrivi = (k, v) => metti('kv', [{ k, v }]);
  async function svuota() {
    if (!db) { TABELLE.forEach(t => mem[t].clear()); return; }
    for (const t of TABELLE) await giro(t, 'readwrite', st => { st.clear(); });
  }
  return { apri, tutti, metti, togli, leggi, scrivi, svuota, inMemoria: () => !db };
})();
