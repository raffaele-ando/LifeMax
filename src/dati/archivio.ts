/* L'ARCHIVIO: niente si cancella. Diario a blocchi, quello che è sparito, e come torna. */
import { COME_UNIRE } from '../tipi/stato';
import type { Area, ImprontaEsempio, ModoFusione, Stato, VoceArchivio, VoceRegistro } from '../tipi/stato';
import { copiaDi, rivivi, senzaAggiornata } from './annulla';
import { datiCopia, mie } from './backup';
import { titoloDi } from './cambiamenti';
import { registra } from './diario';
import { firma, togliEsempioDa } from './esempio';
import { chiaveRiga, eMappa, leggiOggetto, stessoValore } from './fusione';
import type { Mappa } from './fusione';
import { adesso } from './orologio';
import { comprimi, decomprimi } from './spazio';
import { leggiGenerazione, load, normalizza, save } from './stato';

/* ==================================================================
   IL DIARIO NON PERDE MAI UNA RIGA (23 dicembre 2026)
   ==================================================================
   «Non devo perdere mai niente, tutto deve essere salvato». Il registro
   teneva ottocento righe e buttava le più vecchie, e con la memoria piena
   le tagliava a quattrocento: era l'unico dato dell'utente con un tetto.
   Il tetto c'era perché la memoria del browser è piccola. Adesso le righe
   vecchie si COMPRIMONO in un archivio a parte (`lifemax.diario.*`), e non
   se ne toglie nessuna:
     · in memoria `registro` ha sempre tutte le righe, quindi backup, file,
       cloud e fusione le hanno tutte;
     · solo il testo dello stato sul dispositivo porta le più nuove; le
       altre le rimette `completaDiario` alla lettura;
     · un blocco si scrive, si rilegge e si confronta PRIMA di togliere le
       sue righe dal testo dello stato: se non torna uguale, restano lì;
     · ogni blocco porta la generazione del dispositivo: uscendo da un
       account il suo diario se ne va con lui (vedi `pulito`). */
type Magazzino = 'registro' | 'archivio';
export var MAGAZZINI: { c: Magazzino; pre: string }[] = [{ c: 'registro', pre: 'lifemax.diario.' }, { c: 'archivio', pre: 'lifemax.archivio.' }];
/* quante righe restano in chiaro nello stato prima di comprimere le vecchie.
   L'archivio ne tiene poche: le sue voci sono cose intere, e un calendario
   che rinomina centinaia di eventi ne scrive altrettante in un colpo */
var VIVE: Record<Magazzino, [number, number]> = { registro: [800, 400], archivio: [100, 40] }, DIARIO_BLOCCHI = 10;
export type RigaTs = { ts: number };
var archiviate: Record<Magazzino, Record<string, 1>> = { registro: {}, archivio: {} };
var blocchi: Record<string, number> = {};     /* chiave del blocco → quante righe */
export function chiaviMagazzino(pre?: string): string[] {
  var out: string[] = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && MAGAZZINI.some(function (m) { return (!pre || m.pre === pre) && (k as string).indexOf(m.pre) === 0; })) out.push(k);
    }
  } catch (e) { /* senza memoria */ }
  return out.sort();
}
export function leggiBlocco(k: string): RigaTs[] | null {
  try {
    var b = JSON.parse(localStorage.getItem(k) || 'null');
    if (!b || (b.g || '') !== leggiGenerazione()) return null;
    var righe = JSON.parse(decomprimi(b.z));
    return Array.isArray(righe) ? righe as RigaTs[] : null;
  } catch (e) {
    if (window.LMLog) window.LMLog.errore('dati', 'un blocco del diario non si legge: lasciato dov’è', k);
    return null;
  }
}
function scriviBlocco(pre: string, righe: RigaTs[]): string | null {
  var k = pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), testo = JSON.stringify(righe);
  try {
    localStorage.setItem(k, JSON.stringify({ v: 1, g: leggiGenerazione(), n: righe.length, z: comprimi(testo) }));
    if (JSON.stringify(leggiBlocco(k)) === testo) return k;
  } catch (e) { /* non c'è posto: le righe restano nello stato */ }
  try { localStorage.removeItem(k); } catch (e) { /* niente */ }
  return null;
}
export function segnaBlocco(c: Magazzino, k: string, righe: RigaTs[]): void {
  blocchi[k] = righe.length;
  righe.forEach(function (r) { archiviate[c][chiaveRiga(r)] = 1; });
}
export function perOra(a: RigaTs, b: RigaTs): number { return a.ts - b.ts; }
/* rimette nello stato le righe dei magazzini che non ha */
export function completaDiario(s: Stato): Stato {
  MAGAZZINI.forEach(function (m) {
    var ks = chiaviMagazzino(m.pre);
    if (!ks.length) return;
    var ci: Record<string, 1> = {}, nuove: RigaTs[] = [], qui = s[m.c] as RigaTs[];
    qui.forEach(function (r) { ci[chiaveRiga(r)] = 1; });
    (s.cancellati || []).forEach(function (x) { if (x.k === m.c && !x.vivo) ci[x.chiave] = 1; });
    ks.forEach(function (k) {
      var righe = leggiBlocco(k);
      if (!righe) return;
      segnaBlocco(m.c, k, righe);
      righe.forEach(function (r) { var c = chiaveRiga(r); if (!ci[c]) { ci[c] = 1; nuove.push(r); } });
    });
    if (nuove.length) (s as unknown as Record<string, RigaTs[]>)[m.c] = nuove.concat(qui).sort(perOra);
  });
  tagliaArchivio(s);
  return s;
}
export function buttaDiario(): void {
  chiaviMagazzino().forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* niente */ } });
  archiviate = { registro: {}, archivio: {} }; blocchi = {};
}
/* il testo dello stato da scrivere sul dispositivo. `tutte`: non c'è posto,
   e allora si comprime tutto invece di tagliare. */
export function testoStato(tutte?: boolean): string {
  var s = load();
  /* un blocco sparito da sotto (memoria svuotata): le sue righe tornano nello stato */
  try { if (Object.keys(blocchi).some(function (k) { return localStorage.getItem(k) === null; })) { archiviate = { registro: {}, archivio: {} }; blocchi = {}; } } catch (e) { /* niente */ }
  var magro: Record<string, unknown> | null = null;
  MAGAZZINI.forEach(function (m) {
    var righe = s[m.c] as RigaTs[], gia = archiviate[m.c];
    var libere = righe.filter(function (r) { return !gia[chiaveRiga(r)]; });
    if (libere.length > (tutte ? 0 : VIVE[m.c][0])) {
      var n = tutte ? libere.length : libere.length - VIVE[m.c][1];
      var vecchie = libere.slice().sort(perOra).slice(0, n);
      var k = scriviBlocco(m.pre, vecchie);
      if (k) { segnaBlocco(m.c, k, vecchie); libere = libere.filter(function (r) { return !gia[chiaveRiga(r)]; }); unisciBlocchi(m.c, m.pre); }
    }
    if (libere.length !== righe.length) { magro = magro || Object.assign({}, s) as unknown as Record<string, unknown>; magro[m.c] = libere; }
  });
  return JSON.stringify(magro || s);
}
/* tanti blocchi piccoli si comprimono male: ogni dieci se ne fa uno */
function unisciBlocchi(c: Magazzino, pre: string): void {
  var piccoli = Object.keys(blocchi).filter(function (k) { return k.indexOf(pre) === 0 && (blocchi[k] || 0) < 400 * DIARIO_BLOCCHI; });
  if (piccoli.length < DIARIO_BLOCCHI) return;
  var viste: Record<string, 1> = {}, righe: RigaTs[] = [], letti: string[] = [];
  piccoli.forEach(function (k) {
    var l = leggiBlocco(k);
    if (!l) return;
    letti.push(k);
    l.forEach(function (r) { var c2 = chiaveRiga(r); if (!viste[c2]) { viste[c2] = 1; righe.push(r); } });
  });
  var nuovo = letti.length > 1 ? scriviBlocco(pre, righe) : null;
  if (!nuovo) return;
  segnaBlocco(c, nuovo, righe);
  letti.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* niente */ } delete blocchi[k]; });
}

/* ==================================================================
   L'ARCHIVIO: NIENTE SI CANCELLA (23 dicembre 2026)
   ==================================================================
   «Posso andare indietro fino al primo giorno e vedere sempre tutto ciò che
   ho fatto. Un diario mica lo bruci.» Un progetto finito spariva con i suoi
   passi; un'abitudine eliminata si portava via mesi di giorni fatti; una
   riflessione riscritta cancellava quella di prima.
   UN PUNTO SOLO. Non lo fanno le funzioni che tolgono — la prossima se ne
   dimenticherebbe — ma chi salva: `save()`, il ritorno indietro e la
   fusione confrontano com'era con com'è, e quello che manca o che è stato
   riscritto passa di qui da sé. Chi toglie può solo dire il PERCHÉ
   (`perche(...)`); se non lo dice, è «eliminata».
   Si aggiunge soltanto. L'id nasce dal contenuto: due dispositivi che
   archiviano la stessa cosa scrivono la stessa riga, e la fusione ne tiene
   una. Svuota l'archivio solo «Azzera tutto». */
var motivi: Record<string, VoceArchivio['perche']> = {};
export function perche2(k: string, id: string, p: VoceArchivio['perche']): void { motivi[k + '|i' + id] = p; }
/* i campi che cambiano di continuo e non raccontano niente, o che hanno già
   la loro storia altrove (la spunta sta nel registro, i giorni fatti
   dell'abitudine restano nell'abitudine) */
var SENZA_STORIA: Record<string, 1> = { aggiornata: 1, mit: 1, pin: 1, done: 1, doneAt: 1, spuntata: 1, fatti: 1, salti: 1, esterno: 1, dopo: 1, passoDi: 1, creata: 1, ordine: 1, daConfermare: 1 };
var MAPPE_ARCHIVIO = ['reviewSera', 'pianoMattina', 'reviewSettimana', 'valutazioni', 'ritmoGiorno', 'minuti'];
function vuotoDato(v: unknown): boolean { return v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length) || (eMappa(v) && !Object.keys(v).length); }
/* dei passi interessa quello che c'era scritto, non la spunta */
function perConfronto(campo: string, v: unknown): unknown { return campo === 'steps' && Array.isArray(v) ? v.map(function (x) { return eMappa(x) ? x['testo'] : x; }) : v; }
function inFila(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(inFila);
  if (!eMappa(v)) return v;
  var o: Mappa = {}, m = v;
  Object.keys(m).sort().forEach(function (k) { if (m[k] !== undefined) o[k] = inFila(m[k]); });
  return o;
}
function firmaDato(v: unknown): string { return firma(inFila(senzaAggiornata(v))).toString(36); }
function senzaTs(v: unknown): unknown { if (!eMappa(v)) return v; var o = Object.assign({}, v); delete o['ts']; return o; }
export var senzaArchivio = 0;
export function mettiSenzaArchivio(v: typeof senzaArchivio): void { senzaArchivio = v; }
/* L'ESEMPIO TOLTO NON È STORIA. Chi preme «Togli i dati di esempio» non li
   archivia; ma la rimozione arriva anche sugli altri dispositivi, e nelle
   copie di prima l'esempio c'è ancora: da lì tornava nel Diario come roba
   tua. Si toglie, con la stessa prova del tasto, dalle copie e da una
   fusione che porta quella rimozione. Se lo elimini a mano no: in archivio
   ci va, come tutto quello che elimini tu. */
export var TOLTO_ESEMPIO = 'Rimossi i dati di esempio', TOLTO_PRIMA = 'Tolti i dati di esempio';
function senzaInventati(prima: Mappa, s: Stato, comune?: VoceArchivio['perche']): Mappa {
  if (comune === 'altrove') {
    var gia: Record<string, 1> = {};
    (Array.isArray(prima['registro']) ? prima['registro'] : []).forEach(function (r: unknown) { gia[chiaveRiga(r)] = 1; });
    if (!s.registro.some(function (r) { var t = String(r.testo || ''); return (t.indexOf(TOLTO_ESEMPIO) === 0 || t.indexOf(TOLTO_PRIMA) === 0) && !gia[chiaveRiga(r)]; })) return prima;
  } else if (comune !== 'copia') return prima;
  try {
    var pulito = normalizza(copiaDi(prima) as unknown as Stato);
    togliEsempioDa(pulito, true);
    return pulito as unknown as Mappa;
  } catch (e) { return prima; }
}
export function archivia(primaRaw: string | Mappa | null, s: Stato, comune?: VoceArchivio['perche'], quando?: number): number {
  var detti = motivi; motivi = {};
  if (senzaArchivio) return 0;
  var prima = leggiOggetto(primaRaw);
  if (!prima) return 0;
  var dopo = s as unknown as Record<string, unknown>, era = senzaInventati(prima, s, comune), ora = quando || Date.now(), n = 0;
  /* i dati di esempio non sono storia di nessuno */
  var es = eMappa(era['esempio']) ? (era['esempio'] as unknown as ImprontaEsempio) : null;
  var ci: Record<string, 1> = {};
  s.archivio.forEach(function (x) { ci[x.id] = 1; });
  var metti = function (v: Omit<VoceArchivio, 'id' | 'ts'>) {
    var id = (v.campo ? 'r' : 't') + '|' + v.da + '|' + v.riga + (v.campo ? '|' + v.campo : '') + '|' + firmaDato(v.dato);
    if (ci[id]) return;
    ci[id] = 1; n++;
    s.archivio.push(Object.assign({ id: id, ts: ora }, v, { dato: copiaDi(v.dato) }) as VoceArchivio);
  };
  var regole = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  Object.keys(regole).forEach(function (k) {
    if (regole[k] !== 'elenco' || k === 'cancellati' || k === 'registro' || k === 'archivio' || k === 'log') return;
    var A = era[k], B = dopo[k];
    if (!Array.isArray(A) || !Array.isArray(B)) return;
    var finti: Record<string, 1> = {};
    ((es && es.ids && es.ids[k]) || []).forEach(function (i) { finti['i' + i] = 1; });
    var ib: Record<string, unknown> = {};
    B.forEach(function (r: unknown) { ib[chiaveRiga(r)] = r; });
    A.forEach(function (r: unknown) {
      var c = chiaveRiga(r), q = ib[c];
      if (finti[c]) return;
      if (q === undefined) { metti({ da: k, riga: c, perche: comune || detti[k + '|' + c] || 'eliminata', dato: r }); return; }
      if (!eMappa(r) || !eMappa(q)) return;
      var nuova = q;
      Object.keys(r).forEach(function (cc) {
        if (SENZA_STORIA[cc] || vuotoDato(r[cc]) || stessoValore(perConfronto(cc, r[cc]), perConfronto(cc, nuova[cc]))) return;
        /* un passo in più non è un passo riscritto: conta quello che manca */
        if (cc === 'steps' && Array.isArray(r[cc])) {
          var ce = perConfronto(cc, nuova[cc]);
          if ((perConfronto(cc, r[cc]) as unknown[]).every(function (t) { return Array.isArray(ce) && ce.indexOf(t) >= 0; })) return;
        }
        metti({ da: k, riga: c, campo: cc, perche: 'riscritta', dato: r[cc] });
      });
    });
  });
  MAPPE_ARCHIVIO.forEach(function (k) {
    var A = era[k], B = dopo[k];
    if (!eMappa(A)) return;
    var ora2 = eMappa(B) ? B : {}, finti = (es && es.giorni && es.giorni[k]) || {}, a = A;
    Object.keys(a).forEach(function (g) {
      var v = a[g];
      if (vuotoDato(v) || finti[g] === firma(v)) return;
      var c = Object.prototype.hasOwnProperty.call(ora2, g);
      if (!c) { metti({ da: k, riga: g, perche: comune || 'eliminata', dato: v }); return; }
      if (stessoValore(senzaTs(v), senzaTs(ora2[g]))) return;
      /* voti e minuti aggiunti non sono riscritti: interessa solo quello che c'era e non c'è più uguale */
      if (eMappa(v) && eMappa(ora2[g])) {
        var w = ora2[g] as Mappa, persi = Object.keys(v).some(function (x) { return x !== 'ts' && !vuotoDato((v as Mappa)[x]) && !stessoValore((v as Mappa)[x], w[x]); });
        if (!persi) return;
      }
      metti({ da: k, riga: g, campo: '*', perche: 'riscritta', dato: v });
    });
  });
  var pa = era['profilo'], pb = dopo['profilo'];
  if (eMappa(pa) && eMappa(pb)) {
    var pv = pa, pn = pb;
    ['nome', 'visione'].forEach(function (c) { if (!(es && c === 'visione') && !vuotoDato(pv[c]) && !stessoValore(pv[c], pn[c])) metti({ da: 'profilo', riga: 'profilo', campo: c, perche: 'riscritta', dato: pv[c] }); });
  }
  return n;
}
/* «Azzera tutto» nell'account: una lapide sola che vale per tutto
   l'archivio fino a quell'ora, su ogni dispositivo */
export function tagliaArchivio(s: Stato): void {
  var fino = 0;
  (s.cancellati || []).forEach(function (x) { if (x.k === 'archivio' && x.chiave === '*' && !x.vivo && x.ts > fino) fino = x.ts; });
  if (fino && s.archivio.some(function (x) { return x.ts <= fino; })) s.archivio = s.archivio.filter(function (x) { return x.ts > fino; });
}
export function azzeratoOra(prima: Stato, dopo: Stato): boolean {
  var u = function (s: Stato) { return (s.cancellati || []).reduce(function (m, x) { return x.k === 'archivio' && x.chiave === '*' ? Math.max(m, x.ts) : m; }, 0); };
  return u(dopo) > u(prima);
}
/* RIMETTERE UNA COSA DELL'ARCHIVIO al suo posto, con tutta la sua storia. La
   voce resta anche in archivio: è successo anche quello. */
export function ripristinaArchivio(id: string): boolean {
  var s = load(), v = s.archivio.find(function (x) { return x.id === id; });
  if (!v) return false;
  var dove = (s as unknown as Record<string, unknown>)[v.da], tornate: Record<string, 1> = {};
  if (v.campo && v.campo !== '*') {
    var chi: unknown = v.da === 'profilo' ? s.profilo : (Array.isArray(dove) ? dove.find(function (r: unknown) { return chiaveRiga(r) === (v as VoceArchivio).riga; }) : null);
    if (!eMappa(chi)) return false;
    chi[v.campo] = copiaDi(v.dato);
  } else if (Array.isArray(dove)) {
    if (dove.some(function (r: unknown) { return chiaveRiga(r) === (v as VoceArchivio).riga; })) return false;
    tornate[v.da + '|' + v.riga] = 1;
    rivivi(s, tornate, adesso());
    var r = copiaDi(v.dato);
    if (eMappa(r)) r['aggiornata'] = adesso();
    dove.push(r);
  } else if (eMappa(dove)) {
    tornate[v.da + '|' + v.riga] = 1;
    rivivi(s, tornate, adesso());
    dove[v.riga] = copiaDi(v.dato);
  } else return false;
  registra('dati', 'Ripristinata dal Diario: «' + (titoloDi(v.dato) || v.riga) + '»', true);
  save();
  return true;
}
/* il nome di un'area, anche se non c'è più */
/* i progetti finiti, dal più recente */
export function completate(): VoceArchivio[] {
  var s = load(), vivi: Record<string, 1> = {};
  s.backlog.forEach(function (b) { vivi['i' + b.id] = 1; });
  return s.archivio.filter(function (v) { return v.da === 'backlog' && v.perche === 'completata' && !v.campo && !vivi[v.riga]; }).sort(function (a, b) { return b.ts - a.ts; });
}
export function areaDiAllora(id: string): Area | null {
  var s = load(), a = s.aree.find(function (x) { return x.id === id; });
  if (a) return a;
  var v = s.archivio.find(function (x) { return x.da === 'aree' && !x.campo && x.riga === 'i' + id; });
  return v ? v.dato as Area : null;
}

/* le righe che il tetto di prima aveva già tolto: le copie di sicurezza ne
   hanno ancora. Si aggiungono soltanto. Torna quante. */
export function recuperaDiario(altre?: unknown[]): number {
  var s = load(), ci: Record<string, 1> = {}, n = 0;
  s.registro.forEach(function (r) { ci[chiaveRiga(r)] = 1; });
  (s.cancellati || []).forEach(function (x) { if (x.k === 'registro' && !x.vivo) ci[x.chiave] = 1; });
  var guarda = function (st: unknown) {
    if (!eMappa(st) || !Array.isArray(st['registro'])) return;
    (st['registro'] as VoceRegistro[]).forEach(function (r) {
      if (!eMappa(r) || !r['ts']) return;
      var c = chiaveRiga(r);
      if (!ci[c]) { ci[c] = 1; s.registro.push(r); n++; }
    });
  };
  mie().forEach(function (b) { guarda(leggiOggetto(datiCopia(b))); });
  (altre || []).forEach(guarda);
  if (n) { s.registro.sort(function (a, b) { return a.ts - b.ts; }); save(); }
  return n;
}
