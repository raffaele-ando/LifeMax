/* ============================================================
   L'ARCHIVIO PER IL SECOND BRAIN: tutto quello che hai fatto e scritto in
   LifeMax, dall'inizio, detto in righe semplici.

   Qui LifeMax è una FONTE: racconta quello che c'è e non riceve niente. Di là
   le righe si salvano nella repo, l'AI le analizza e il sito le mostra.

   A BLOCCHI. Un blocco per mese, più `sempre` per quello che un mese non ce
   l'ha (le cose da fare, le abitudini, le scoperte, gli esperimenti). Ogni
   blocco è intero: ripeterlo non cambia niente, e una riga che non c'è più
   vuol dire che qui è stata tolta. Si mandano solo i blocchi cambiati.

   I COMPLEANNI stanno nel calendario collegato, spesso lontani: da lì escono
   solo quelli (gli altri eventi diventano attività quando si avvicinano, e
   passano con loro). Un blocco a parte, perché un telefono che il calendario
   non l'ha ancora letto non deve poter dire «non ce ne sono».

   COSA NON ESCE: i dati di esempio, le impostazioni, il registro dei
   cambiamenti, i punti, i permessi dei calendari.
   ============================================================ */
import { LM } from '../dati/dati';
import { eventiSpecchio, specchio } from '../calendari/server';
import type { Stato } from '../tipi/stato';

type Valore = string | number | boolean | null | string[] | Record<string, number | string>;
export interface Riga { tipo: string; id: string; giorno?: string; [campo: string]: Valore | undefined }
export interface Blocco { blocco: string; righe: Riga[] }

const MAX_TESTO = 2000;
const testo = function (t: unknown): string { return String(t == null ? '' : t).trim().slice(0, MAX_TESTO); };
/* le righe portano solo quello che c'è: un campo vuoto non si scrive */
function riga(r: Riga): Riga {
  const out: Riga = { tipo: r.tipo, id: r.id.slice(0, 120) };
  Object.keys(r).forEach(function (k) {
    const v = r[k];
    if (k === 'tipo' || k === 'id' || v === undefined || v === null || v === '' || v === false) return;
    if (typeof v === 'object' && !Object.keys(v).length) return;
    out[k] = v;
  });
  return out;
}
/* l'ora di qui, senza fuso: si legge e si confronta com'è */
function istante(ts: number): string {
  const d = new Date(ts), due = function (n: number) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()) + 'T' + due(d.getHours()) + ':' + due(d.getMinutes());
}

export function blocchi(s: Stato): Blocco[] {
  const area = function (id: string | null | undefined): string {
    if (!id) return '';
    const a = s.aree.find(function (x) { return x.id === id; });
    return (a ? a.nome : 'Altro').slice(0, 60);
  };
  const perArea = function (m: Record<string, number> | undefined): Record<string, number> {
    const out: Record<string, number> = {};
    Object.keys(m || {}).sort().forEach(function (id) { const n = (m || {})[id]; if (n) out[area(id)] = (out[area(id)] || 0) + n; });
    return out;
  };
  const mancata = function (m: { quanto: string; perche: string; nota: string } | undefined) {
    return m ? { quanto: testo(m.quanto), perche: testo(m.perche), nota: testo(m.nota) } : {};
  };
  const per: Record<string, Riga[]> = {};
  const metti = function (blocco: string, r: Riga) { (per[blocco] = per[blocco] || []).push(riga(r)); };
  const nelGiorno = function (k: string, r: Riga) { if (/^\d{4}-\d{2}-\d{2}$/.test(k)) metti(k.slice(0, 7), Object.assign(r, { giorno: k })); };

  s.azioni.forEach(function (a) {
    nelGiorno(a.data, Object.assign({ tipo: 'attivita', id: a.id, testo: testo(a.testo), area: area(a.areaId), progetto: a.progetto || '',
      stato: a.done ? 'fatta' : a.mancata ? 'non riuscita' : 'aperta', fatta_il: a.done && a.doneAt ? istante(a.doneAt) : '',
      ora: a.ora || '', minuti: a.durata || 0, priorita: a.mit, aggiunta_dopo: !!a.dopo, da_calendario: !!a.esterno, creata_il: a.creata ? istante(a.creata) : '' }, mancata(a.mancata)));
  });
  s.checkins.forEach(function (c) {
    nelGiorno(c.data, { tipo: 'checkin', id: 'checkin-' + (c.ts || c.data), quando: c.ts ? istante(c.ts) : '', energia: c.energia, concentrazione: c.focus, umore: c.umore, contesto: testo(c.contesto) });
  });
  /* una giornata raccoglie quello che si compila di mattina e di sera */
  const giorni = new Set<string>();
  [s.pianoMattina, s.reviewSera, s.valutazioni, s.ritmoGiorno].forEach(function (m) { Object.keys(m || {}).forEach(function (k) { giorni.add(k); }); });
  giorni.forEach(function (k) {
    const m = s.pianoMattina[k], r = s.reviewSera[k], rit = s.ritmoGiorno[k];
    const g = riga({ tipo: 'giornata', id: 'giornata-' + k, intenzione: testo(m && m.intenzione), bene: testo(r && r.vittoria), ostacolo: testo(r && r.blocco),
      voti: perArea(s.valutazioni[k]), sveglia: (rit && rit.sveglia) || '', a_letto: (rit && rit.sonno) || '', orari_circa: !!rit && rit.prec === 'circa' && !!(rit.sveglia || rit.sonno),
      pasti: ((rit && rit.pasti) || []).filter(function (p) { return p.fatto; }).map(function (p) { return p.nome; }),
      pasti_saltati: ((rit && rit.pasti) || []).filter(function (p) { return p.fatto === false; }).map(function (p) { return p.nome; }) });
    if (Object.keys(g).length > 2) nelGiorno(k, g);
  });
  Object.keys(s.reviewSettimana).forEach(function (k) {
    const r = s.reviewSettimana[k];
    const g = riga({ tipo: 'settimana', id: 'settimana-' + k, vittorie: testo(r && r.vittorie), blocchi: testo(r && r.blocchi), imparato: testo(r && r.imparato), prossima: testo(r && r.prossima) });
    if (Object.keys(g).length > 2) nelGiorno(k, g);
  });
  /* i minuti di prima delle sessioni sono un totale per area; dopo, righe */
  Object.keys(s.minuti).forEach(function (k) {
    const m = perArea(s.minuti[k]);
    Object.keys(m).forEach(function (a) { nelGiorno(k, { tipo: 'timer', id: 'minuti-' + k + '-' + a, area: a, minuti: Math.round(m[a] || 0) }); });
  });
  (s.sessioni || []).forEach(function (x) {
    nelGiorno(x.giorno, { tipo: 'timer', id: x.id, inizio: istante(x.inizio), minuti: x.minuti, area: area(x.areaId), testo: testo(x.testo), attivita: x.azioneId || '' });
  });
  s.inbox.forEach(function (n) { const q = istante(n.creata); nelGiorno(q.slice(0, 10), { tipo: 'nota', id: n.id, quando: q, testo: testo(n.testo) }); });
  s.abitudini.forEach(function (h) {
    metti('sempre', { tipo: 'abitudine', id: h.id, testo: testo(h.testo), area: area(h.areaId), giorni: h.giorni.slice().sort().map(String), ora: h.ora || '', minuti: h.durata || 0, da: h.da || '', a: h.a || '' });
    const stato: Record<string, string> = {};
    Object.keys(h.salti || {}).forEach(function (k) { if (h.salti[k]) stato[k] = 'saltata'; });
    Object.keys(h.fatti || {}).forEach(function (k) { if (h.fatti[k]) stato[k] = 'fatta'; });
    Object.keys(stato).forEach(function (k) { nelGiorno(k, { tipo: 'abitudine_giorno', id: h.id + ':' + k, abitudine: h.id, testo: testo(h.testo), stato: stato[k] as string }); });
  });
  s.backlog.forEach(function (b) {
    metti('sempre', Object.assign({ tipo: 'da_fare', id: b.id, testo: testo(b.testo), area: area(b.areaId), progetto: b.progetto || '', scadenza: b.scadenza || '', stato: b.done ? 'fatta' : b.mancata ? 'non riuscita' : 'aperta',
      in_evidenza: !!b.pin, passi: (b.steps || []).map(function (p) { return (p.done ? '[x] ' : '[ ] ') + testo(p.testo).slice(0, 300); }), creata_il: b.creata ? istante(b.creata) : '' }, mancata(b.mancata)));
  });
  s.lezioni.forEach(function (l) {
    metti('sempre', { tipo: 'scoperta', id: l.id, testo: testo(l.testo), esito: l.verso === 'si' ? 'funziona' : 'non funziona', forza: LM.forzaLezione(l.forza).eti, area: area(l.areaId), dal: istante(l.creata).slice(0, 10), esperimento: l.espId || '' });
  });
  s.esperimenti.forEach(function (e) {
    const m = LM.METRICHE_ESPERIMENTO.find(function (x) { return x.id === e.metrica; });
    metti('sempre', { tipo: 'esperimento', id: e.id, testo: testo(e.nome), cambio: testo(e.intervento), misura: m ? m.nome : e.metrica, area: area(e.areaId), prima_dal: e.inizioBaseline, dal: e.inizioIntervento, al: e.fine || '',
      stato: e.stato === 'concluso' || (e.fine && e.fine < LM.todayKey()) ? 'finito' : 'in corso', scoperta: e.lezioneId || '' });
  });

  return Object.keys(per).sort().map(function (b) {
    return { blocco: b, righe: (per[b] || []).sort(function (x, y) { const a = (x.giorno || '') + x.tipo + x.id, c = (y.giorno || '') + y.tipo + y.id; return a < c ? -1 : a > c ? 1 : 0; }) };
  });
}

/* «Compleanno di Luca», «Compleanno Luca», «Luca's birthday» → Luca */
export function festeggiato(titolo: string): string {
  const t = titolo.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
  const m = /^(?:compleanno|birthday)(?:\s*[:\-–])?\s+(?:(?:di|of|del|della)\s+)?(.+)$/i.exec(t) || /^(.+?)(?:['’]s)\s+birthday$/i.exec(t);
  const nome = m ? (m[1] || '').replace(/[!.\s]+$/, '') : '';
  return /^\p{L}/u.test(nome) && nome.length <= 80 ? nome : '';
}
/* `null`: il calendario qui non si è ancora letto, quindi non si dice niente */
export function compleanni(): Blocco | null {
  if (!specchio().seq) return null;
  const per: Record<string, Riga> = {};
  eventiSpecchio().forEach(function (e) {
    const nome = e.n.tg && e.n.di ? festeggiato(e.n.t || '') : '';
    if (!nome) return;
    const id = nome.toLowerCase() + '|' + (e.n.di as string).slice(5);
    per[id] = { tipo: 'compleanno', id: id, nome: nome, data: (e.n.di as string).slice(5) };
  });
  const righe = Object.keys(per).sort().map(function (k) { return per[k] as Riga; });
  return righe.length ? { blocco: 'compleanni', righe: righe } : null;
}

/* un numero corto che cambia se cambia il contenuto: per sapere quali
   blocchi rimandare, senza tenersene una copia */
export function impronta(b: Blocco): string {
  const t = JSON.stringify(b.righe);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + '.' + t.length;
}

/* I CONTI SONO IN PARI COL CLOUD? Un telefono appena entrato ha ancora poco o
   niente: se raccontasse quello che vede, di là sparirebbe la storia. «saved»
   lo dice solo un giro finito: letto, unito e riscritto (nuvola.ts). */
export function inPari(): boolean { const x = window.LM_SYNC; return !!x && x.state === 'saved' && !!x.at; }
