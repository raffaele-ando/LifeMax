/* IL DIARIO: scriverci una riga, e ricostruire la cronologia dai dati. */
import type { NomeSegno } from '../grafica/icone';
import { giorno } from '../tipi/stato';
import type { Abitudine, Disfa, Giorno, VoceArchivio, VoceRegistro } from '../tipi/stato';
import { puntoDiRitorno } from './annulla';
import { archivia, areaDiAllora, perOra, tagliaArchivio } from './archivio';
import { PERCHE_MANCATA, QUANTO_FATTO } from './attivita';
import { datiCopia, mie, safeParse } from './backup';
import { titoloDi } from './cambiamenti';
import { dayKey, fmtShort, parseKey, todayKey } from './date';
import { chiaveRiga, eMappa, leggiOggetto } from './fusione';
import type { Mappa } from './fusione';
import { load, save } from './stato';
import type { VoceDiario } from './tipi';

/* Registro: storia di TUTTO ciò che si fa (impostazioni, scritte, selezioni,
   eliminazioni…). `imp` = importante (mostrato di default nel Diario; il
   resto si vede col flag "mostra tutto"). Non salva da solo: lo fa il
   chiamante col suo save(). */
/* `disfa` è come si torna indietro da questa riga: {t: tipo, k: chiave} per
   annullaRecord. La portano le righe che raccontano un cambiamento di cui
   esiste un inverso preciso ma che nel diario non hanno una riga loro — la
   spunta di un'abitudine, per esempio, che come evento a sé riempirebbe il
   diario di una riga per abitudine al giorno. */
export function registra(cat: string, testo: string, imp?: boolean, disfa?: Disfa | null) {
  var s = load();
  if (!Array.isArray(s.registro)) s.registro = [];
  var e: VoceRegistro = { ts: Date.now(), cat: cat, testo: testo, imp: !!imp };
  if (disfa) e.disfa = disfa;
  s.registro.push(e);
  /* nessun tetto: le righe vecchie si comprimono, non si buttano (vedi `completaDiario`) */
}

/* ---------- diario / storico ---------- */
/* Ricostruisce la cronologia degli eventi dai dati già registrati
   (azioni completate, check-in, piani, review, catture), raggruppati
   per giorno e ordinati dal più recente. Nessun log separato da tenere
   allineato: la storia è sempre coerente con lo stato reale. */

export function diario(giorniMax: number, tutto?: boolean, cerca?: string) {
  var s = load();
  var perGiorno: Record<string, VoceDiario[]> = {};
  function agg(k: Giorno, ev: VoceDiario) { (perGiorno[k] = perGiorno[k] || []).push(ev); }

  /* `chiave` è come si ritrova il dato che sta dietro alla riga, per poterlo
     disfare da lì (vedi annullaRecord). Le righe di registro di norma non ne
     hanno — raccontano un cambiamento, non sono il cambiamento — tranne
     quelle che se la portano scritta dietro (`disfa`). */
  /* registro di tutto ciò che è stato fatto: di default solo le cose
     importanti; con `tutto` anche le minori (impostazioni, modifiche…). */
  (s.registro || []).forEach(function (rg) {
    if (!tutto && !rg.imp) return;
    var ev: VoceDiario = { ts: rg.ts, tipo: 'registro', cat: rg.cat, testo: rg.testo, imp: rg.imp };
    if (rg.disfa) { ev.chiave = rg.disfa.k; ev.tipoDisfa = rg.disfa.t; }
    agg(dayKey(new Date(rg.ts)), ev);
  });

  s.azioni.forEach(function (a) {
    if (!a.done) return;
    var k = a.doneAt ? dayKey(new Date(a.doneAt)) : a.data;
    agg(k, { ts: a.doneAt || parseKey(a.data).getTime() + 12 * 3600000, tipo: 'azione', id: a.id, chiave: a.id, testo: a.testo, areaId: a.areaId, mit: a.mit });
  });
  s.checkins.forEach(function (c) {
    agg(c.data, { ts: c.ts || parseKey(c.data).getTime(), tipo: 'checkin', chiave: String(c.ts || parseKey(c.data).getTime()), energia: c.energia, focus: c.focus, umore: c.umore });
  });
  Object.keys(s.pianoMattina).forEach(function (kk) {
    var k = giorno(kk), p = s.pianoMattina[kk];
    if (!p) return;
    agg(k, { ts: p.ts || parseKey(k).getTime() + 8 * 3600000, tipo: 'mattina', chiave: k, intenzione: p.intenzione });
  });
  Object.keys(s.reviewSera).forEach(function (kk) {
    var k = giorno(kk), r = s.reviewSera[kk];
    if (!r) return;
    agg(k, { ts: r.ts || parseKey(k).getTime() + 21 * 3600000, tipo: 'sera', chiave: k, vittoria: r.vittoria, blocco: r.blocco });
  });
  Object.keys(s.reviewSettimana).forEach(function (kk) {
    var k = giorno(kk), r = s.reviewSettimana[kk];
    if (!r) return;
    agg(k, { ts: r.ts || parseKey(k).getTime() + 20 * 3600000, tipo: 'settimana', chiave: k, vittorie: r.vittorie, blocchi: r.blocchi, imparato: r.imparato, prossima: r.prossima });
  });
  s.inbox.forEach(function (el) {
    agg(dayKey(new Date(el.creata)), { ts: el.creata, tipo: 'cattura', chiave: el.id, testo: el.testo });
  });

  /* TUTTO IL RESTO DELLA GIORNATA. Il diario raccontava le spunte, i
     check-in e le riflessioni: abitudini, timer, voti, sonno e cose non
     riuscite c'erano ma non si vedevano da nessuna parte, dopo qualche
     giorno. E quello che non è più negli elenchi sta in archivio: compare
     nel suo giorno, e si può rimettere. */
  var alle = function (k: Giorno, ora: string | null | undefined, ripiego: number) {
    var m = /^(\d\d):(\d\d)$/.exec(ora || '');
    return parseKey(k).getTime() + (m ? (Number(m[1]) * 60 + Number(m[2])) * 60000 : ripiego * 3600000);
  };
  var nomeArea = function (id: string | null | undefined) { var a = id ? areaDiAllora(id) : null; return a ? a.nome : ''; };
  var dove = function (k: string) { return /^\d{4}-\d\d-\d\d$/.test(k); };
  var cosa = function (k: string, ts: number, ico: NomeSegno, titolo: string, testo: string, piu?: Partial<VoceDiario>) {
    if (dove(k)) agg(giorno(k), Object.assign({ ts: ts, tipo: 'cosa', ico: ico, titolo: titolo, testo: testo, imp: true } as VoceDiario, piu || {}));
  };
  /* le abitudini di ogni giorno, anche quelle eliminate: in una riga */
  var fatteIl: Record<string, string[]> = {}, saltateIl: Record<string, string[]> = {};
  var vive: Record<string, 1> = {};
  var contaAb = function (h: Abitudine) {
    Object.keys(h.fatti || {}).forEach(function (k) { if (h.fatti[k]) (fatteIl[k] = fatteIl[k] || []).push(h.testo); });
    Object.keys(h.salti || {}).forEach(function (k) { if (h.salti[k]) (saltateIl[k] = saltateIl[k] || []).push(h.testo); });
  };
  s.abitudini.forEach(function (h) { vive['i' + h.id] = 1; contaAb(h); });
  s.archivio.forEach(function (v) { if (v.da === 'abitudini' && !v.campo && !vive[v.riga]) { vive[v.riga] = 1; contaAb(v.dato as Abitudine); } });
  Object.keys(fatteIl).forEach(function (k) { cosa(k, alle(giorno(k), null, 20), 'refresh', 'Abitudini', (fatteIl[k] || []).join(', ')); });
  if (tutto) Object.keys(saltateIl).forEach(function (k) { cosa(k, alle(giorno(k), null, 20) - 1, 'salta', 'Abitudini saltate', (saltateIl[k] || []).join(', '), { imp: false }); });
  /* il timer */
  (s.sessioni || []).forEach(function (x) {
    cosa(x.giorno, x.inizio, 'durata', 'Timer', x.testo || 'Concentrazione', { sec: x.daConfermare ? 'minuti da confermare' : x.minuti + ' min', areaId: x.areaId || '' });
  });
  Object.keys(s.minuti).forEach(function (k) {
    var m = s.minuti[k] || {}, l = Object.keys(m).filter(function (a) { return (m[a] || 0) > 0; });
    if (l.length) cosa(k, alle(giorno(k), null, 19), 'durata', 'Timer', l.map(function (a) { return nomeArea(a) + ' ' + Math.round(m[a] || 0) + ' min'; }).join(', '));
  });
  /* com'è andata, area per area */
  Object.keys(s.valutazioni).forEach(function (k) {
    var m = s.valutazioni[k] || {}, l = Object.keys(m).filter(function (a) { return !!m[a]; });
    if (l.length) cosa(k, alle(giorno(k), null, 21) + 1, 'aree', 'Voti', l.map(function (a) { return nomeArea(a) + ' ' + m[a]; }).join(', '));
  });
  /* sonno e pasti: solo quello che hai scritto tu */
  Object.keys(s.ritmoGiorno).forEach(function (k) {
    var q = s.ritmoGiorno[k];
    if (!q) return;
    var sonno = (q.sonno ? 'a letto ' + q.sonno : '') + (q.sonno && q.sveglia ? ', ' : '') + (q.sveglia ? 'sveglia ' + q.sveglia : '');
    if (sonno) cosa(k, alle(giorno(k), q.sveglia, 7), 'moon', 'Sonno', sonno);
    var pasti = (q.pasti || []).filter(function (p) { return p.fatto === true; }).map(function (p) { return p.nome; });
    if (pasti.length) cosa(k, alle(giorno(k), null, 20) - 2, 'utensils', 'Pasti', pasti.join(', '));
  });
  /* le cose non riuscite, e quelle rimaste aperte in un giorno passato */
  var oggiK = todayKey();
  s.azioni.forEach(function (a) {
    if (a.done) return;
    if (a.mancata) {
      var mc = a.mancata, q = QUANTO_FATTO.find(function (x) { return x.id === mc.quanto; }), pq = PERCHE_MANCATA.find(function (x) { return x.id === mc.perche; });
      cosa(a.data, mc.ts && dayKey(new Date(mc.ts)) === a.data ? mc.ts : alle(a.data, a.ora, 20), 'annulla', q ? q.eti : 'Non completata', a.testo, { sec: [pq ? pq.eti.toLowerCase() : '', mc.nota || ''].filter(Boolean).join(': '), areaId: a.areaId });
    } else if (tutto && a.data < oggiK) cosa(a.data, alle(a.data, a.ora, 20), 'daFare', 'Non completata', a.testo, { imp: false, areaId: a.areaId });
  });
  s.lezioni.forEach(function (l) { if (l.creata) cosa(dayKey(new Date(l.creata)), l.creata, l.verso === 'si' ? 'funziona' : 'nonFunziona', 'Scoperta', l.testo); });
  s.esperimenti.forEach(function (e) { if (e.inizioBaseline) cosa(e.inizioBaseline, alle(giorno(e.inizioBaseline), null, 9), 'flask', 'Esperimento, inizio', e.nome); });
  /* l'archivio */
  var PERCHE_ARC: Record<string, string> = { eliminata: 'Eliminata', completata: 'Progetto completato', smistata: 'Nota spostata', scartata: 'Scartata', 'in-oggi': 'Spostata in un giorno', abitudine: 'Trasformata in abitudine',
    calendario: 'Eliminata dal calendario', annullata: 'Annullata', sostituita: 'Sostituita da un backup', altrove: 'Rimossa da un altro dispositivo', copia: 'Ripristinata da un backup' };
  var CAMPI_ARC: Record<string, string> = { testo: 'Si chiamava', nome: 'Si chiamava', data: 'Era il', scadenza: 'Scadeva il', areaId: 'Era in', steps: 'I passi erano', minuti: 'Erano', mancata: 'Non completata', ora: 'Era alle', visione: 'L’obiettivo era' };
  var DA_ARC: Record<string, string> = { reviewSera: 'Fine giornata', pianoMattina: 'Piano del giorno', reviewSettimana: 'Bilancio della settimana', valutazioni: 'Voti', ritmoGiorno: 'Sonno e pasti', minuti: 'Timer', checkins: 'Check-in' };
  var raccontate: Record<string, 1> = {};
  var inParole = function (d: unknown, campo?: string): string {
    if (campo === 'areaId') return nomeArea(String(d));
    if (campo === 'data' || campo === 'scadenza') return fmtShort(giorno(String(d)));
    if (campo === 'minuti') return d + ' min';
    if (Array.isArray(d)) return d.map(function (x) { return eMappa(x) ? String(x['testo'] || x['nome'] || '') : String(x); }).filter(Boolean).join(', ');
    if (!eMappa(d)) return String(d);
    if (d['energia'] !== undefined) return 'energia ' + d['energia'] + ', concentrazione ' + d['focus'] + ', umore ' + d['umore'];
    var t = ['vittoria', 'blocco', 'intenzione', 'vittorie', 'blocchi', 'imparato', 'prossima', 'nota'].map(function (c) { return d[c]; }).filter(Boolean).join(' · ');
    return t || titoloDi(d) || Object.keys(d).map(function (a) { return (nomeArea(a) || a) + ' ' + (typeof d[a] === 'object' ? '' : d[a]); }).join(', ');
  };
  var titoloRiga = function (v: VoceArchivio): string {
    var l = (s as unknown as Record<string, unknown>)[v.da], qui = Array.isArray(l) ? l.find(function (x: unknown) { return chiaveRiga(x) === v.riga; }) : null;
    if (qui) return titoloDi(qui);
    var ar = s.archivio.find(function (x) { return x.da === v.da && x.riga === v.riga && !x.campo; });
    return ar ? titoloDi(ar.dato) : '';
  };
  s.archivio.forEach(function (v) {
    var fine = v.perche === 'completata';
    if (!tutto && !fine) return;
    var k = dayKey(new Date(v.ts)), d = v.dato;
    if (!v.campo) {
      var passi = eMappa(d) && Array.isArray(d['steps']) && d['steps'].length ? (d['steps'] as unknown[]).length + ' passi' : '';
      var giorniAb = v.da === 'abitudini' && eMappa(d) && eMappa(d['fatti']) ? Object.keys(d['fatti']).length : 0;
      cosa(k, v.ts, fine ? 'check' : 'archivio', (DA_ARC[v.da] ? DA_ARC[v.da] + ', ' : '') + (DA_ARC[v.da] ? (PERCHE_ARC[v.perche] || '').toLowerCase() : PERCHE_ARC[v.perche] || 'Rimossa'),
        inParole(d), { imp: fine, arc: v.id, sec: passi || (giorniAb ? 'fatta ' + giorniAb + (giorniAb === 1 ? ' giorno' : ' giorni') : '') });
      raccontate[k + '|' + titoloDi(d)] = 1;
    } else {
      var chi = DA_ARC[v.da] || titoloRiga(v);
      cosa(k, v.ts, 'archivio', chi || 'Riscritta', (CAMPI_ARC[v.campo] || (v.campo === '*' ? 'Prima diceva' : 'Prima era')).toLowerCase() + ': ' + inParole(d, v.campo), { imp: false, arc: v.id, riscritta: true });
    }
  });
  /* la riga di registro che dice la stessa cosa di una voce d'archivio, o di
     una sessione, non si ripete */
  var GESTO = /^(?:Eliminata|Rimossa|Tolta|Scartata|Smistata|Portata in Oggi|Pianificata|Progetto completato|Nota spostata|Spostata in Oggi)[^«]*«(.*?)»/, annullabili: Record<string, 1> = {};
  Object.keys(perGiorno).forEach(function (k) {
    perGiorno[k] = (perGiorno[k] || []).filter(function (e) {
      if (e.tipo !== 'registro' || !e.testo) return true;
      if (e.cat === 'focus' && /^Timer: \d+ min/.test(e.testo)) return !(s.sessioni || []).some(function (x) { return x.giorno === k; });
      var m = GESTO.exec(e.testo);
      if (!m || !raccontate[k + '|' + m[1]]) return true;
      /* finché il gesto si può annullare resta la sua riga, che ha
         «Annulla»; dopo, resta quella dell'archivio, che ha «Rimetti» */
      if (!puntoDiRitorno(e.ts)) return false;
      annullabili[k + '|' + m[1]] = 1;
      return true;
    });
    perGiorno[k] = (perGiorno[k] || []).filter(function (e) { return !(e.arc && !e.riscritta && annullabili[k + '|' + String(e.testo || '').slice(0, 80)]); });
  });

  var giorni = Object.keys(perGiorno).filter(function (k) { return (perGiorno[k] || []).length; }).sort().reverse();
  var cercato = (cerca || '').trim().toLowerCase();
  var out = giorni.map(function (k) {
    var eventi = perGiorno[k] || [];
    if (cercato) eventi = eventi.filter(function (e) { return [e.testo, e.titolo, e.sec, e.intenzione, e.vittoria, e.blocco, e.vittorie, e.blocchi, e.imparato, e.prossima].join(' ').toLowerCase().indexOf(cercato) >= 0; });
    return { data: giorno(k), eventi: eventi.sort(function (a, b) { return b.ts - a.ts; }) };
  }).filter(function (g) { return g.eventi.length; });
  return giorniMax ? out.slice(0, giorniMax) : out;
}
/* quello che le copie hanno e qui non c'è più entra in archivio: progetti
   finiti, abitudini eliminate con i loro giorni, riflessioni riscritte. Non
   rimette niente negli elenchi. Torna quante voci. */
export function recuperaArchivio(altre?: unknown[]): number {
  var s = load(), n = 0, copie: Mappa[] = [];
  mie().forEach(function (b) { var o = leggiOggetto(datiCopia(b)); if (o) copie.push(o); });
  (altre || []).forEach(function (o) { if (eMappa(o)) copie.push(o); });
  copie.sort(function (a, b) { return (Number(a['updatedAt']) || 0) - (Number(b['updatedAt']) || 0); });
  copie.forEach(function (o) { n += archivia(safeParse(JSON.stringify(o)) as unknown as Mappa, s, 'copia', Number(o['updatedAt']) || 0); });
  tagliaArchivio(s);
  if (n) { s.archivio.sort(perOra); save(); }
  return n;
}
