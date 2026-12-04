/* ============================================================
   IL RAPPORTO PER L'ASSISTENZA — da tutti gli eventi, di tutti i dispositivi.

   Chi incolla il registro in una chat deve far capire TUTTO, su OGNI
   dispositivo, senza che gli si chieda niente. Il registro di prima era la
   storia di un dispositivo solo, in frasi, e diceva «5013 KB di LifeMax»
   senza dire di cosa; e il guasto che si vedeva sul telefono era nato sul
   computer, di cui lì non c'era traccia.

   Qui non si raccoglie niente: si legge. Gli eventi arrivano già tutti (quelli
   di questo dispositivo dall'IndexedDB, quelli degli altri dal cloud, vedi
   registro.ts e nuvola.ts) e questo modulo ne fa due cose:
     · `rapporto`: il testo da incollare. Prima, per ogni dispositivo,
       l'intestazione, la salute (✓/✗) e i problemi con le ripetizioni
       raccolte in un intervallo e un conto; poi la cronologia di tutti
       insieme, in ordine, con le date intere, l'inizio di ogni sessione e le
       cose cambiate (com'era → com'è). In coda il blocco NDJSON. Tutto sotto
       un tetto (`TETTO`, circa 150 KB): quando non ci sta, il dettaglio più
       vecchio diventa un riassunto per ora e per dispositivo.
     · `ndjson`: un evento per riga, tutto, per il file da scaricare.
   Funzioni pure: niente rete, niente memoria, niente pagina. Si provano da
   sole e si rifanno uguali da qualunque dispositivo.
   ============================================================ */

export type LivelloEvento = 'info' | 'avviso' | 'errore';

/* UN EVENTO. I campi fissi stanno qui; quelli di ogni tipo (rev, pezzi,
   durata, codice d'errore, cambi…) ci si aggiungono accanto. */
export interface Evento {
  id?: number;        /* il numero dell'evento su quel dispositivo */
  t: number;          /* quando, in millisecondi dall'epoca */
  dev: string;        /* il dispositivo (lo stesso id dei dati: `lm-dispositivo`) */
  de: string;         /* com'è fatto: «PC Chrome Windows», «iPhone Safari app» */
  ses: string;        /* la sessione: una per apertura della pagina */
  b: string;          /* la versione dell'app (il pacco) */
  tipo: string;       /* sync.start, merge, save.local, fs.error… */
  liv: LivelloEvento;
  msg?: string;
  n?: number;         /* ripetuto n volte (il rumore del trasporto) … */
  t2?: number;        /* … fino a quest'ora */
  [campo: string]: unknown;
}

/* un cambiamento: + nata, - tolta, ~ cambiata (campo da → a) */
export interface Cambio { op: '+' | '-' | '~'; k: string; id?: string; tit?: string; campo?: string; da?: string; a?: string }

export const TETTO = 150000;
const ORE_ASSISTENZA = 48;

function p2(n: number): string { return n < 10 ? '0' + n : String(n); }
export function dataOra(t: number): string {
  const d = new Date(t);
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
}
function soloOra(t: number): string { return dataOra(t).slice(11); }
function corto(s: unknown, n: number): string {
  const v = typeof s === 'string' ? s : (s === undefined || s === null ? '' : JSON.stringify(s));
  return v.length > n ? v.slice(0, n) + '…' : v;
}
/* un nome corto per dispositivo, per le righe della cronologia */
function sigla(de: string, dev: string): string { return (de || dev).split(' ').slice(0, 2).join(' ') + '·' + dev.slice(-4); }

/* stesso dispositivo, stessa sessione, stesso numero: lo stesso evento (lo
   si legge sia dall'IndexedDB sia dal cloud) */
export function unisciEventi(gruppi: Evento[][]): Evento[] {
  const visti = new Map<string, Evento>();
  gruppi.forEach(function (g) {
    g.forEach(function (e) {
      if (!e || typeof e.t !== 'number') return;
      const k = e.dev + '|' + e.ses + '|' + (e.id !== undefined ? e.id : e.t + e.tipo);
      const c = visti.get(k);
      /* un evento ripetuto che ha contato ancora vince sulla sua copia vecchia */
      if (!c || (e.n || 1) > (c.n || 1)) visti.set(k, e);
    });
  });
  return Array.from(visti.values()).sort(function (a, b) { return a.t - b.t || (a.id || 0) - (b.id || 0); });
}

/* ---------------------------------------------- le righe di un evento */
function dettagli(e: Evento): string {
  const x: string[] = [];
  const v = function (k: string, et?: string) { const y = e[k]; if (y !== undefined && y !== null && y !== '') x.push((et || k) + ' ' + corto(y, 120)); };
  v('motivo'); v('esito'); v('ms'); v('rev'); v('revCloud', 'rev cloud'); v('scrittore');
  v('letti', 'pezzi letti'); v('scritti', 'pezzi scritti'); v('byte'); v('codice'); v('nome'); v('errore');
  v('online'); v('visibile'); v('scarto', 'orologio'); v('trasporto'); v('origine'); v('fonte', 'da');
  v('tolte'); v('spiegate'); v('ignote', 'SENZA RAGIONE');
  return x.join(' · ');
}
function righeCambi(e: Evento, max: number): string[] {
  const c = Array.isArray(e['cambi']) ? e['cambi'] as Cambio[] : [];
  const out = c.slice(0, max).map(function (x) {
    const chi = x.k + (x.id ? ' ' + x.id : '') + (x.tit ? ' «' + corto(x.tit, 60) + '»' : '');
    if (x.op === '~') return '      ~ ' + chi + ': ' + (x.campo || '') + ' ' + corto(x.da, 60) + ' → ' + corto(x.a, 60);
    return '      ' + x.op + ' ' + chi;
  });
  const altri = (Number(e['ncambi']) || c.length) - Math.min(c.length, max);
  if (altri > 0) out.push('      … e altri ' + altri + ' cambiamenti');
  const perse = Array.isArray(e['perse']) ? e['perse'] as { k: string; id: string; tit?: string; perche: string }[] : [];
  perse.slice(0, max).forEach(function (p) {
    out.push('      ' + (p.perche === 'inspiegata' ? '!! SPARITA SENZA RAGIONE ' : '- sparita (' + p.perche + ') ') + p.k + ' ' + p.id + (p.tit ? ' «' + corto(p.tit, 60) + '»' : ''));
  });
  return out;
}
function riga(e: Evento, conCambi: number): string {
  const testa = dataOra(e.t) + ' [' + sigla(e.de, e.dev) + '] ' + (e.liv === 'info' ? '' : e.liv.toUpperCase() + ' ') + e.tipo +
    (e.n && e.n > 1 ? ' ×' + e.n + ' fino alle ' + soloOra(e.t2 || e.t) : '') +
    (e.msg ? ' — ' + corto(e.msg, 300) : '');
  const d = dettagli(e);
  return [testa + (d ? '  {' + d + '}' : '')].concat(conCambi ? righeCambi(e, conCambi) : []).join('\n');
}

/* ------------------------------------------------- i problemi, raccolti */
function chiaveProblema(e: Evento): string {
  return e.dev + '|' + e.tipo + '|' + String(e.msg || e['codice'] || '').replace(/0x[0-9a-f]+|\[[^\]]*Z\]|\d+/gi, '#').slice(0, 120);
}
function problemi(ev: Evento[]): string[] {
  const g = new Map<string, { e: Evento; da: number; a: number; n: number }>();
  ev.forEach(function (e) {
    if (e.liv === 'info' && !(Number(e['ignote']) > 0)) return;
    const k = chiaveProblema(e);
    const x = g.get(k);
    const n = e.n || 1;
    if (x) { x.a = Math.max(x.a, e.t2 || e.t); x.n += n; }
    else g.set(k, { e: e, da: e.t, a: e.t2 || e.t, n: n });
  });
  return Array.from(g.values()).sort(function (a, b) { return a.da - b.da; }).map(function (x) {
    return '  ' + (x.e.liv === 'errore' || Number(x.e['ignote']) > 0 ? '✗ ' : '! ') + '[' + sigla(x.e.de, x.e.dev) + '] ' +
      (x.n > 1 ? dataOra(x.da) + ' – ' + (dataOra(x.a).slice(0, 10) === dataOra(x.da).slice(0, 10) ? soloOra(x.a) : dataOra(x.a)) + ' ×' + x.n : dataOra(x.da)) +
      ' ' + x.e.tipo + (x.e.msg ? ' — ' + corto(x.e.msg, 220) : '') + (x.e['codice'] ? ' (' + corto(x.e['codice'], 40) + ')' : '');
  });
}

/* ------------------------------------------------ la salute di un dispositivo */
interface Dispositivo { dev: string; de: string; b: string; primo: number; ultimo: number; sessioni: Set<string>; ev: Evento[] }
function dispositivi(ev: Evento[]): Dispositivo[] {
  const m = new Map<string, Dispositivo>();
  ev.forEach(function (e) {
    let d = m.get(e.dev);
    if (!d) { d = { dev: e.dev, de: e.de, b: e.b, primo: e.t, ultimo: e.t, sessioni: new Set(), ev: [] }; m.set(e.dev, d); }
    d.ultimo = Math.max(d.ultimo, e.t2 || e.t); d.b = e.b || d.b; d.de = e.de || d.de;
    d.sessioni.add(e.ses); d.ev.push(e);
  });
  return Array.from(m.values()).sort(function (a, b) { return b.ultimo - a.ultimo; });
}
function salute(d: Dispositivo): string[] {
  const conta = function (f: (e: Evento) => boolean) { let n = 0; d.ev.forEach(function (e) { if (f(e)) n += e.n || 1; }); return n; };
  const ultimo = function (f: (e: Evento) => boolean): Evento | undefined { for (let i = d.ev.length - 1; i >= 0; i--) { const e = d.ev[i]; if (e && f(e)) return e; } return undefined; };
  const syncOk = ultimo(function (e) { return e.tipo === 'sync.end' && e['esito'] === 'ok'; });
  const syncKo = ultimo(function (e) { return (e.tipo === 'sync.end' && e['esito'] !== 'ok') || e.tipo === 'sync.abandon'; });
  const cloud = !syncKo || (!!syncOk && syncOk.t > syncKo.t);
  const nKo = conta(function (e) { return (e.tipo === 'sync.end' && e['esito'] !== 'ok') || e.tipo === 'sync.abandon'; });
  const fs = conta(function (e) { return e.tipo === 'fs.error'; });
  const ascolto = conta(function (e) { return e.tipo === 'listen.error'; });
  const perse = conta(function (e) { return e.tipo === 'merge' && Number(e['ignote']) > 0; });
  const locale = conta(function (e) { return e.tipo === 'storage.quota' || e.tipo === 'save.error'; });
  const js = conta(function (e) { return e.tipo === 'js.error'; });
  const foto = ultimo(function (e) { return e.tipo === 'stato.foto'; });
  const s = function (b: boolean) { return b ? '✓' : '✗'; };
  const out = [
    '  ' + s(cloud) + ' cloud: ' + (syncOk ? 'ultima sincronizzazione riuscita ' + dataOra(syncOk.t) : 'nessuna sincronizzazione riuscita nella finestra') +
      (nKo ? ' · ' + nKo + ' giri non riusciti' : '') + (fs ? ' · ' + fs + ' errori di Firestore' : ''),
    '  ' + s(!ascolto) + ' ascolto degli altri dispositivi' + (ascolto ? ': caduto ' + ascolto + ' volte' : ''),
    '  ' + s(!perse) + ' fusioni' + (perse ? ': ' + perse + ' con cose sparite SENZA lapide' : ': niente sparito senza ragione'),
    '  ' + s(!locale) + ' memoria del dispositivo' + (locale ? ': ' + locale + ' volte piena' : ''),
    '  ' + s(!js) + ' errori JavaScript' + (js ? ': ' + js : ': nessuno')
  ];
  if (foto) {
    out.push('  stato all’ultima fotografia (' + dataOra(foto.t) + '): ' + corto(foto['conti'], 300));
    out.push('    in sospeso: ' + String(foto['sospeso']) + ' · ascolto: ' + String(foto['ascolto']) + ' · ultima sync: ' + (foto['ultimaSync'] ? dataOra(Number(foto['ultimaSync'])) : '—') +
      ' · pacco: ' + corto(foto['pacco'], 40) + ' · spazio: ' + corto(foto['spazio'], 260) + (foto['idb'] ? ' · IndexedDB: ' + corto(foto['idb'], 60) : '') +
      (foto['calendari'] ? ' · calendari: ' + corto(foto['calendari'], 200) : ''));
  }
  return out;
}

/* ------------------------------------- il riassunto del dettaglio più vecchio */
function riassunto(ev: Evento[]): string[] {
  const g = new Map<string, { da: number; de: string; dev: string; tipi: Record<string, number>; n: number }>();
  ev.forEach(function (e) {
    const ora = Math.floor(e.t / 3600000) * 3600000;
    const k = ora + '|' + e.dev;
    let x = g.get(k);
    if (!x) { x = { da: ora, de: e.de, dev: e.dev, tipi: {}, n: 0 }; g.set(k, x); }
    x.n += e.n || 1; x.tipi[e.tipo] = (x.tipi[e.tipo] || 0) + (e.n || 1);
  });
  return Array.from(g.values()).sort(function (a, b) { return a.da - b.da; }).map(function (x) {
    return dataOra(x.da).slice(0, 13) + ':00–' + p2((new Date(x.da).getHours() + 1) % 24) + ':00 [' + sigla(x.de, x.dev) + '] ' + x.n + ' eventi: ' +
      Object.keys(x.tipi).sort(function (a, b) { return (x.tipi[b] || 0) - (x.tipi[a] || 0); }).map(function (t) { return t + ' ' + x.tipi[t]; }).join(', ');
  });
}

/* ------------------------------------------------------------ il rapporto */
export interface OpzRapporto { ora: number; qui: { dev: string; de: string; b: string }; ore?: number; tetto?: number; nota?: string; ambiente?: string }
export function rapporto(tutti: Evento[], o: OpzRapporto): string {
  const tetto = o.tetto || TETTO;
  const da = o.ora - (o.ore || ORE_ASSISTENZA) * 3600000;
  const ev = tutti.filter(function (e) { return (e.t2 || e.t) >= da; });
  const disp = dispositivi(ev);
  const testa: string[] = [
    'LifeMax — registro per l’assistenza, tutti i dispositivi',
    '==========================================================',
    'generato: ' + dataOra(o.ora) + ' da ' + o.qui.de + ' (' + o.qui.dev + ') · versione ' + o.qui.b,
    'finestra: ' + dataOra(da) + ' → ' + dataOra(o.ora) + ' · ' + ev.length + ' eventi da ' + disp.length + ' dispositivi' + (o.nota ? ' · ' + o.nota : ''),
    ''
  ];
  if (o.ambiente) testa.push('QUESTO DISPOSITIVO, ADESSO', '--------------------------', o.ambiente, '');
  testa.push('DISPOSITIVI', '-----------');
  disp.forEach(function (d) {
    testa.push('■ ' + d.de + ' (' + d.dev + ') · versione ' + d.b + ' · visto l’ultima volta ' + dataOra(d.ultimo) + ' · ' + d.sessioni.size + ' sessioni');
    salute(d).forEach(function (r) { testa.push(r); });
  });
  testa.push('', 'PROBLEMI (le ripetizioni raccolte)', '----------------------------------');
  const pr = problemi(ev);
  (pr.length ? pr : ['  nessuno']).forEach(function (r) { testa.push(r); });
  testa.push('', 'CRONOLOGIA (tutti i dispositivi insieme, dalla più vecchia)', '-----------------------------------------------------------');
  let testo = testa.join('\n') + '\n';
  /* la cronologia dal più nuovo indietro finché c'è posto (la metà del
     tetto: l'altra metà è per il blocco NDJSON); quello che resta fuori si
     riassume per ora e dispositivo */
  const posto = Math.floor(tetto * 0.58) - testo.length;
  const righe: string[] = [];
  let usato = 0, fino = ev.length;
  for (let i = ev.length - 1; i >= 0; i--) {
    const e = ev[i]; if (!e) continue;
    let r = riga(e, 25);
    const nuovaSessione = e.tipo === 'app.avvio';
    if (nuovaSessione) r = '── ' + e.de + ' · sessione ' + e.ses + ' · versione ' + e.b + ' ──\n' + r;
    if (usato + r.length + 1 > posto) break;
    righe.push(r); usato += r.length + 1; fino = i;
  }
  if (fino > 0) {
    testo += '(il dettaglio prima del ' + dataOra((ev[fino] || { t: o.ora }).t) + ' è riassunto: eventi per ora e dispositivo)\n';
    const rias = riassunto(ev.slice(0, fino));
    let r2 = rias.join('\n');
    if (r2.length > tetto * 0.12) r2 = r2.slice(r2.length - Math.floor(tetto * 0.12)).replace(/^[^\n]*\n/, '…\n');
    testo += r2 + '\n·····\n';
  }
  testo += righe.reverse().join('\n') + '\n';
  /* IL BLOCCO NDJSON: gli eventi interi, i più importanti prima (problemi,
     fusioni, cambiamenti, fotografie), dal più nuovo, finché c'è posto */
  const resto = tetto - testo.length - 200;
  const peso = function (e: Evento): number {
    if (e.liv !== 'info' || Number(e['ignote']) > 0) return 0;
    if (e.tipo === 'merge' || e.tipo === 'stato.foto' || e.tipo === 'undo' || e.tipo === 'restore' || e.tipo === 'import') return 1;
    if (e.tipo === 'save.local' || e.tipo.indexOf('sync.') === 0) return 2;
    return 3;
  };
  const scelti: { e: Evento; s: string }[] = [];
  let pesoTot = 0;
  ev.slice().sort(function (a, b) { return peso(a) - peso(b) || b.t - a.t; }).some(function (e) {
    const s = JSON.stringify(e);
    if (pesoTot + s.length + 1 > resto) return pesoTot > resto - 300;
    scelti.push({ e: e, s: s }); pesoTot += s.length + 1;
    return false;
  });
  scelti.sort(function (a, b) { return a.e.t - b.e.t; });
  testo += '\nNDJSON (' + scelti.length + ' eventi di ' + ev.length + ', i più importanti; un evento per riga)\n```ndjson\n' +
    scelti.map(function (x) { return x.s; }).join('\n') + '\n```\n';
  return testo;
}

/* tutto, un evento per riga (il file da scaricare) */
export function ndjson(ev: Evento[]): string {
  return ev.map(function (e) { return JSON.stringify(e); }).join('\n') + '\n';
}
