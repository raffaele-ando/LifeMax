/* LA FUSIONE: unire due copie dei dati senza perdere niente, con orologi e lapidi.
   Le regole campo per campo sono in COME_UNIRE (tipi/stato.ts). */
import { COME_UNIRE } from '../tipi/stato';
import type { ModoFusione, Stato } from '../tipi/stato';
import { AREE_DEFAULT } from './aree';
import { dayKey } from './date';
import { firma } from './esempio';
import { adesso, scadenzaSicura } from './orologio';
import { statoVuoto } from './stato';

/* ==================================================================
   FONDERE DUE COPIE SENZA PERDERE NIENTE
   ==================================================================
   PERCHÉ ESISTE. Fino a ieri due dispositivi si scambiavano il documento
   INTERO e vinceva il più recente. C'era una sola protezione: non adottare
   mai un documento VUOTO. Non bastava, e si è visto: basta che una copia sia
   più povera in UN punto — un iPad con otto scoperte e un telefono con zero,
   perché quelle scoperte sono nate quando il telefono era offline — e alla
   prima cosa fatta sul telefono il suo documento diventa il più recente,
   sale, e le otto scoperte spariscono da tutte le parti. Il conto totale
   degli elementi era alto (il telefono aveva un mucchio di azioni), quindi
   la protezione contro il vuoto non scattava. Il registro delle Scoperte si
   è svuotato così.
   La cura non è un'altra soglia: è smettere di scegliere un vincitore.
   Due copie si UNISCONO, riga per riga, e quello che c'è da una parte sola
   resta. Vince il più recente solo dove le due dicono davvero cose diverse
   sulla STESSA riga.

   COME SI FA A NON DIMENTICARSENE DOMANI. La tabella qui sotto deve nominare
   OGNI campo dello stato. Se domani se ne aggiunge uno e non lo si nomina,
   `unisci` alza le mani e `prove/dati/niente-va-perso.js` diventa rosso con scritto quale
   campo manca. Non è una convenzione da ricordare: è una prova che non passa.
   ------------------------------------------------------------------ */

/* LE REGOLE DI FUSIONE STANNO IN UN POSTO SOLO, e non è più questo.
   Qui c'era la loro copia: la stessa tabella scritta due volte, una in
   `src/tipi/stato.ts` e una qui — e questa, essendo locale, oscurava
   quella. Cioè la garanzia del compilatore («una regola per ogni campo di
   Stato, o non compila») in questo file non proteggeva niente.
   È esattamente il difetto che quella garanzia esiste per impedire, e ce
   l'aveva in casa. Adesso la tabella è una, arriva da `../tipi/stato`, e
   il suo tipo dice che se aggiungi un campo senza regola non si compila.
   I modi — elenco, insieme, mappa, ramo, recente, massimo, oppure — sono
   spiegati uno per uno là, accanto al tipo `ModoFusione`. */

/* IL TIPO ONESTO DELLA MACCHINA DELLA FUSIONE.
   Da qui alla fine di `unisci` il codice cammina su chiavi qualunque di
   oggetti qualunque: non sa — e non deve sapere — se sta guardando
   un'azione o un'abitudine. Il tipo giusto non è `Stato`: è «un dizionario
   di cui non conosco il contenuto», e ogni volta che si scende dentro si
   controlla invece di fidarsi. Dare `Stato` a queste funzioni vorrebbe dire
   mentire, e mentire al compilatore costa più che tacergli qualcosa. */
export type Mappa = Record<string, unknown>;

export function eMappa(v: unknown): v is Mappa {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/* L'IDENTITÀ DI UNA RIGA. Quasi tutte hanno un `id`. Quelle che non ce
   l'hanno — il registro, i check-in — hanno un istante e un testo, e due
   righe con lo stesso istante e lo stesso testo sono la stessa riga. Senza
   questo, ogni fusione raddoppierebbe il diario. */
export function chiaveRiga(r: unknown): string {
  if (!eMappa(r)) return 'v' + JSON.stringify(r);
  /* UNA LAPIDE SI RICONOSCE DA COSA SEPPELLISCE, non dall'ora. Prima cadeva
     nel caso «ts»: tutte le lapidi nate nello stesso gesto (togliere
     l'esempio, svuotare un elenco) avevano la stessa chiave, alla prima
     fusione ne restava UNA, e tutto il resto tornava in vita. */
  if (typeof r['k'] === 'string' && r['chiave'] !== undefined) return 'L' + r['k'] + '|' + String(r['chiave']);
  if (r['id'] !== undefined && r['id'] !== null && r['id'] !== '') return 'i' + String(r['id']);
  if (r['ts'] !== undefined && r['ts'] !== null) {
    return 't' + String(r['ts']) + '|' + String(r['testo'] || r['cat'] || r['data'] || '');
  }
  if (r['data'] !== undefined && r['data'] !== null) return 'd' + String(r['data']);
  return 'v' + JSON.stringify(r);
}

/* QUANDO QUESTA RIGA È STATA TOCCATA L'ULTIMA VOLTA.
   Se la riga porta `aggiornata`, decide quella e basta: la scrive
   `segnaOrologi` a ogni salvataggio che cambia la riga, con l'orologio
   corretto (vedi `adesso`), anche quando il cambiamento è TOGLIERE
   qualcosa. Prima si prendeva il più grande fra tutti i campi con un'ora,
   e togliere una spunta azzerava `doneAt`: la versione «fatta» sembrava
   sempre la più recente, e la spunta tolta tornava indietro alla prima
   fusione. E un `creata` scritto da un dispositivo con l'orologio avanti
   di tre ore batteva tutte le modifiche fatte dopo.
   Le righe scritte prima di questo cambiamento non hanno `aggiornata`, e
   per loro vale la regola di prima: il più grande dei campi con un'ora,
   o l'orologio del documento da cui vengono. */
var CAMPI_MOMENTO = ['aggiornata', 'doneAt', 'ts', 'completatoAt', 'chiusoAt', 'creata'] as const;
export function momentoRiga(r: unknown, quandoDoc: number): number {
  var v = 0;
  if (eMappa(r)) {
    var agg = r['aggiornata'];
    if (typeof agg === 'number' && agg > 0) return agg;
    for (var i = 0; i < CAMPI_MOMENTO.length; i++) {
      var nome = CAMPI_MOMENTO[i];
      var x = nome === undefined ? undefined : r[nome];
      if (typeof x === 'number' && x > v) v = x;
    }
  }
  return v || quandoDoc || 0;
}

/* ==================================================================
   LA FUSIONE CON GLI OROLOGI
   ==================================================================
   Due copie si uniscono chiave per chiave, e dove dicono cose diverse
   decide chi ha toccato quella chiave per ultimo. Chi l'ha toccata lo
   dicono gli `orologi` di ognuna delle due copie (vedi `segnaOrologi`):
   un orologio su una chiave vuol dire «questa chiave l'ho cambiata, o
   TOLTA, a quest'ora». Un orologio su un ramo intero (`valutazioni`, o un
   giorno) vale per tutto quello che ci sta sotto, a meno che sotto ci sia
   un orologio più recente.
   Così, per la prima volta, togliere qualcosa da una mappa arriva agli
   altri dispositivi: una spunta tolta, un orario rimesso come prima, un
   voto cancellato. Prima la fusione univa le chiavi e basta, e quello
   che era stato tolto da una parte tornava dall'altra.
   Dove nessuna delle due ha un orologio — i dati scritti prima di questo
   cambiamento, o due dispositivi che scrivono la stessa chiave per la
   prima volta — vale la regola di sempre: vince il documento più recente,
   e quello che c'è da una parte sola resta. */
interface Fusione { oa: Record<string, number>; ob: Record<string, number>; qa: number; qb: number }
type Foglia = (x: unknown, y: unknown, qx: number, qy: number) => unknown;
export var NIENTE: Record<string, number> = {};

/* un pezzo della strada: la «/» separa i pezzi, quindi dentro un pezzo non ci può stare */
export function pezzoVia(k: string): string { return String(k).replace(/%/g, '%25').replace(/\//g, '%2F'); }
function orologioDi(o: Record<string, number>, via: string, eredita: number): number {
  var v = o[via];
  return (typeof v === 'number' && v > eredita) ? v : eredita;
}
export function stessoValore(x: unknown, y: unknown): boolean {
  if (x === y) return true;
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false;
  try { return JSON.stringify(x) === JSON.stringify(y); } catch (e) { return false; }
}
function vinceRecente(x: unknown, y: unknown, qx: number, qy: number): unknown { return (qy >= qx) ? y : x; }
/* due conti di punti dello stesso dispositivo: [dati, tolti] crescono e
   basta, quindi il più grande è sempre il più aggiornato */
function massimoConto(x: unknown, y: unknown, qx: number, qy: number): unknown {
  if (!Array.isArray(x) || !Array.isArray(y)) return vinceRecente(x, y, qx, qy);
  return [Math.max(Number(x[0]) || 0, Number(y[0]) || 0), Math.max(Number(x[1]) || 0, Number(y[1]) || 0)];
}

/* due dizionari, con la strada fino a loro e l'orologio ereditato da sopra */
function unisciNodo(x: Mappa, y: Mappa, via: string, ea: number, eb: number, f: Fusione, foglia: Foglia): Mappa {
  var out: Mappa = {};
  var chiavi = Object.keys(x);
  Object.keys(y).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(x, k)) chiavi.push(k); });
  chiavi.forEach(function (k) {
    var p = via + '/' + pezzoVia(k);
    var pa = orologioDi(f.oa, p, ea), pb = orologioDi(f.ob, p, eb);
    var inX = Object.prototype.hasOwnProperty.call(x, k), inY = Object.prototype.hasOwnProperty.call(y, k);
    var vx = x[k], vy = y[k];
    if (inX && inY) {
      if (eMappa(vx) && eMappa(vy)) { out[k] = unisciNodo(vx, vy, p, pa, pb, f, foglia); return; }
      if (stessoValore(vx, vy)) { out[k] = vx; return; }
      if (pa > pb) out[k] = vx;
      else if (pb > pa) out[k] = vy;
      else out[k] = foglia(vx, vy, f.qa, f.qb);
      return;
    }
    /* C'È DA UNA PARTE SOLA. Resta, a meno che l'altra parte l'abbia tolta
       DOPO l'ultima volta che questa l'ha toccata. Se è un ramo, si guarda
       dentro: quello che sotto è stato toccato dopo la cancellazione resta. */
    var solo = inX ? vx : vy, mio = inX ? pa : pb, suo = inX ? pb : pa;
    if (!(suo > mio)) { out[k] = solo; return; }
    if (eMappa(solo)) {
      var resto = inX ? unisciNodo(solo, {}, p, pa, pb, f, foglia) : unisciNodo({}, solo, p, pa, pb, f, foglia);
      if (Object.keys(resto).length) out[k] = resto;
    }
  });
  return out;
}
/* la radice di un campo che è un dizionario (una mappa, il profilo) */
function unisciRadice(va: unknown, vb: unknown, via: string, f: Fusione, foglia: Foglia): unknown {
  if (!eMappa(va) || !eMappa(vb)) return foglia(va, vb, f.qa, f.qb);
  return unisciNodo(va, vb, via, orologioDi(f.oa, via, 0), orologioDi(f.ob, via, 0), f, foglia);
}

/* due versioni della STESSA riga. Vince la più recente campo per campo, ma
   i dizionari dentro la riga si uniscono chiave per chiave, con gli
   orologi: le spunte di un'abitudine (`fatti`, `salti`) sono un giorno per
   chiave, e prendere in blocco quelle di una copia sola vuol dire buttare
   via le spunte messe sull'altro dispositivo — mentre unirle e basta
   faceva tornare quelle tolte. */
function diPartenza(k: 'nome' | 'sistema', v: unknown): boolean { return AREE_DEFAULT.some(function (a) { return a[k] === v; }); }
function unisciRiga(x: unknown, y: unknown, qx: number, qy: number, via?: string, f?: Fusione): unknown {
  if (!eMappa(x) || !eMappa(y)) return (qy >= qx) ? y : x;
  var dx = x, dy = y;
  var fr: Fusione = { oa: f ? f.oa : NIENTE, ob: f ? f.ob : NIENTE, qa: qx, qb: qy };
  var base = (via || '?') + '/';
  var out: Mappa = {};
  var chiavi = Object.keys(dx);
  Object.keys(dy).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(dx, k)) chiavi.push(k); });
  /* CAMPO PER CAMPO (verifica del 25 novembre 2026, G1). Prima vinceva la
     riga più recente INTERA: rinominare un'azione sul telefono senza rete e
     spuntarla poco dopo dal computer faceva sparire la rinomina, ovunque —
     e lo stesso col titolo cambiato in Google e la spunta data in LifeMax.
     Adesso ogni campo cambiato ha il suo orologio (`azioni/<id>/testo`,
     `…/done`: li scrive `segnaOrologi`), e per ogni campo vince chi l'ha
     toccato per ultimo. Dove nessuna delle due ha un orologio per quel
     campo (le righe scritte prima), vale la regola di prima: la riga più
     recente. */
  chiavi.forEach(function (k) {
    var inX = Object.prototype.hasOwnProperty.call(dx, k), inY = Object.prototype.hasOwnProperty.call(dy, k);
    var vx = dx[k], vy = dy[k];
    if (k === 'aggiornata') { out[k] = Math.max(Number(vx) || 0, Number(vy) || 0) || (inX ? vx : vy); return; }
    if (eMappa(vx) && eMappa(vy)) { out[k] = unisciRadice(vx, vy, base + pezzoVia(k), fr, vinceRecente); return; }
    if (inX && inY && stessoValore(vx, vy)) { out[k] = vx; return; }
    var p = base + pezzoVia(k);
    var ca = f ? orologioDi(f.oa, p, 0) : 0, cb = f ? orologioDi(f.ob, p, 0) : 0;
    var daY = ca !== cb ? cb > ca : qy >= qx;
    /* un nome di partenza, che nessuno ha scelto, non rinomina un'area: i
       nomi delle aree sono cambiati a dicembre 2026 solo per chi comincia */
    if (ca === cb && (k === 'nome' || k === 'sistema') && base.indexOf('aree/') === 0 && inX && inY) {
      var px = diPartenza(k, vx), py = diPartenza(k, vy);
      if (px !== py) daY = px;
    }
    var da = daY ? dy : dx, altra = daY ? dx : dy;
    if (Object.prototype.hasOwnProperty.call(da, k)) out[k] = da[k];
    /* il campo manca nella versione scelta: se lo decide un orologio vuol
       dire «tolto», se no (righe di prima) resta quello che c'è */
    else if (ca === cb && Object.prototype.hasOwnProperty.call(altra, k)) out[k] = altra[k];
  });
  return out;
}

function unisciElenco(x: unknown, y: unknown, qx: number, qy: number, campo?: string, f?: Fusione): unknown[] {
  var out: { r: unknown; q: number; c: string }[] = [];
  var indice: Record<string, number> = {};
  var metti = function (arr: unknown, q: number) {
    if (!Array.isArray(arr)) return;
    for (var i = 0; i < arr.length; i++) {
      var r: unknown = arr[i], k = chiaveRiga(r);
      var dove = indice[k];
      if (dove === undefined) { indice[k] = out.length; out.push({ r: r, q: momentoRiga(r, q), c: k }); continue; }
      var g = out[dove];
      if (!g) continue;
      var qr = momentoRiga(r, q);
      g.r = unisciRiga(g.r, r, g.q, qr, (campo || '?') + '/' + pezzoVia(k), f);
      g.q = Math.max(g.q, qr);
    }
  };
  metti(x, qx); metti(y, qy);
  return out.map(function (g) { return g.r; });
}

/* LE AREE ATTIVE, CON L'ORA. Prima erano un insieme che si univa e basta:
   un'area spenta su un dispositivo tornava accesa alla prima fusione con
   un altro, che l'aveva ancora. Adesso spegnere e accendere lascia un
   orologio (`areeAttive/<id>`), e un'area che c'è da una parte sola resta
   solo se l'altra non l'ha spenta dopo. */
function unisciInsieme(x: unknown, y: unknown, campo?: string, f?: Fusione): unknown[] {
  var out: unknown[] = [];
  var visti: Record<string, boolean> = {};
  var inX: Record<string, boolean> = {}, inY: Record<string, boolean> = {};
  if (Array.isArray(x)) x.forEach(function (v: unknown) { inX[String(v)] = true; });
  if (Array.isArray(y)) y.forEach(function (v: unknown) { inY[String(v)] = true; });
  [x, y].forEach(function (arr) {
    if (!Array.isArray(arr)) return;
    arr.forEach(function (v: unknown) {
      var k = String(v);
      if (visti[k]) return;
      visti[k] = true;
      if (f && campo && !(inX[k] && inY[k])) {
        var p = campo + '/' + pezzoVia(k);
        var pa = orologioDi(f.oa, p, 0), pb = orologioDi(f.ob, p, 0);
        if (inX[k] ? pb > pa : pa > pb) return;   /* spenta dall'altra parte, dopo */
      }
      out.push(v);
    });
  });
  return out;
}

/* LE LAPIDI. Senza, una riga cancellata su un telefono tornerebbe viva alla
   prima fusione con un dispositivo che non lo sapeva ancora. Non le scrive
   nessuna delle venti funzioni che cancellano: le scrive `save()` da sé
   confrontando com'era e com'è (vedi `segnaLapidi`), così una funzione che
   cancella e che verrà scritta domani è già coperta. */
/* QUANTO DURA UNA LAPIDE (e un orologio). Erano sei mesi, e un iPad
   lasciato in un cassetto più a lungo poteva far risorgere quello che era
   stato cancellato nel frattempo. Adesso sono due anni; e per chi torna
   dopo ancora più tempo c'è la regola dell'assenza lunga (vedi `unisci`). */
var DURATA_LAPIDI = 730 * 24 * 3600 * 1000;
function applicaLapidi(s: Stato): Stato {
  if (!Array.isArray(s.cancellati) || !s.cancellati.length) return s;
  var perCampo: Record<string, Record<string, number>> = {};
  /* la stessa cosa vista per chiave: questo giro passa su campi che non
     sa quali sono, e li tratta tutti allo stesso modo */
  var perChiave = s as unknown as Record<string, unknown>;
  var ultima: Record<string, { ts: number; vivo: boolean; firma: number | undefined }> = {};
  s.cancellati.forEach(function (t) {
    if (!t || !t.k || !t.chiave) return;
    var id = t.k + '\u0000' + t.chiave;
    var pre = ultima[id];
    if (!pre || t.ts >= pre.ts) ultima[id] = { ts: t.ts, vivo: !!t.vivo, firma: t.firma };
  });
  var firme: Record<string, Record<string, number>> = {};
  Object.keys(ultima).forEach(function (id) {
    var u = ultima[id]; if (!u || u.vivo) return;   /* tornata: niente da togliere */
    var pz = id.split('\u0000'), k = pz[0] || '', chiave = pz.slice(1).join('\u0000');
    var p = perCampo[k] || (perCampo[k] = {});
    p[chiave] = u.ts;
    if (u.firma !== undefined) (firme[k] || (firme[k] = {}))[chiave] = u.firma;
  });
  Object.keys(perCampo).forEach(function (k) {
    var lista = perChiave[k];
    var p = perCampo[k];
    /* anche i giorni di una mappa (il diario, i voti): la chiave è il giorno */
    if (p && eMappa(lista)) {
      var m = lista as Record<string, unknown>, lp = p;
      Object.keys(lp).forEach(function (g) {
        if (!(g in m)) return;
        var v = m[g];
        var fk = firme[k] && firme[k][g];
        if (fk !== undefined) { if (firma(v) === fk) delete m[g]; return; }
        var quando = eMappa(v) ? momentoRiga(v, 0) : 0;
        if ((lp[g] as number) >= quando) delete m[g];
      });
      return;
    }
    if (!Array.isArray(lista) || !p) return;
    var lapidi = p;
    perChiave[k] = lista.filter(function (r: unknown) {
      var t = lapidi[chiaveRiga(r)];
      /* «maggiore O UGUALE», e non è un dettaglio: creare e cancellare la
         stessa riga possono capitare nello stesso millesimo di secondo — la
         prova lo fa, e un utente veloce pure — e con il confronto stretto la
         lapide non contava niente e la riga tornava viva. Nel dubbio, fra
         una cancellazione e una modifica dello stesso istante, vince la
         cancellazione: è la sola delle due che qualcuno ha chiesto due
         volte (togliere, e confermare). */
      return !(t && t >= momentoRiga(r, 0));
    });
  });
  /* NIENTE PIÙ TETTO DI TREMILA. «Azzera tutto» su chi ha più di tremila
     righe ne lasciava senza lapide le più vecchie, che alla prima fusione
     tornavano. Le lapidi adesso viaggiano nel cloud divise per mese (vedi
     src/nuvola/documenti.ts), quindi il loro numero non pesa più su un
     documento solo; resta solo la scadenza. */
  var soglia = scadenzaSicura(DURATA_LAPIDI);
  s.cancellati = s.cancellati.filter(function (t) { return t && (soglia === null || t.ts > soglia); });
  return s;
}

/* COME SI UNISCE, OLTRE AI DUE STATI.
   `nuovo`: quale delle due copie viene da un dispositivo che con questo
   account NON si è mai unito (un telefono nuovo, l'app reinstallata, un
   browser che ha cancellato i dati, l'altro indirizzo del sito). Quella
   copia non vince MAI dove le due dicono cose diverse senza un orologio a
   decidere, e i suoi orologi del profilo non contano: è il caso in cui un
   telefono appena aperto, coi valori di partenza e l'ora di adesso,
   azzerava nome, visione e sveglia su tutti i dispositivi.
   `assenzaLunga`: la copia `a` viene da un dispositivo che non si è
   sincronizzato da più tempo di quanto durano le lapidi. Quello che quella
   copia ha e l'altra no, ed era già lì all'ultima sincronizzazione (`da`),
   era nel cloud allora: se adesso nel cloud non c'è, è stato tolto — anche
   se la lapide, nel frattempo, è scaduta. */
export interface OpzUnisci { nuovo?: 'a' | 'b'; assenzaLunga?: { da: number } }

/* IL PUNTO DI ENTRATA. `a` e `b` sono due stati interi; torna un terzo che
   contiene tutto quello che c'era nei due. Non tocca né `a` né `b`. */
export function unisci(a: unknown, b: unknown, opz?: OpzUnisci): Stato | null {
  if (!eMappa(a)) return b ? JSON.parse(JSON.stringify(b)) : null;
  if (!eMappa(b)) return JSON.parse(JSON.stringify(a));
  var qa = Number(a.updatedAt) || 0, qb = Number(b.updatedAt) || 0;
  var oa = eMappa(a['orologi']) ? a['orologi'] as Record<string, number> : NIENTE;
  var ob = eMappa(b['orologi']) ? b['orologi'] as Record<string, number> : NIENTE;
  /* la copia mai unita: perde i pareggi, e il suo profilo non ha orologi */
  var senzaProfilo = function (o: Record<string, number>) {
    var r: Record<string, number> = {};
    Object.keys(o).forEach(function (k) { if (k.indexOf('profilo/') !== 0 && k !== 'profilo') { var v = o[k]; if (typeof v === 'number') r[k] = v; } });
    return r;
  };
  if (opz && opz.nuovo === 'a') { qa = 0; oa = senzaProfilo(oa); }
  if (opz && opz.nuovo === 'b') { qb = 0; ob = senzaProfilo(ob); }
  var f: Fusione = { oa: oa, ob: ob, qa: qa, qb: qb };
  var out: Mappa = {};
  var chiavi: Record<string, 1> = {};
  Object.keys(a).forEach(function (k) { chiavi[k] = 1; });
  Object.keys(b).forEach(function (k) { chiavi[k] = 1; });
  Object.keys(statoVuoto()).forEach(function (k) { chiavi[k] = 1; });
  var scoperti: string[] = [];
  /* la tabella delle regole vista per chiave: `Object.keys` dà stringhe
     qualunque, e qui si passa su tutte — comprese quelle che nella tabella
     non ci sono, che è tutto il punto di `scoperti` */
  var regole = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  Object.keys(chiavi).forEach(function (k) {
    var modo = regole[k];
    var va = a[k], vb = b[k];
    if (va === undefined) { out[k] = vb; if (!modo) scoperti.push(k); return; }
    if (vb === undefined) { out[k] = va; if (!modo) scoperti.push(k); return; }
    if (!modo) {
      /* UN CAMPO CHE NESSUNO HA DICHIARATO. Non si tira a indovinare: si
         tiene quello del documento più recente e si grida, perché è
         esattamente il modo in cui un campo nuovo comincia a perdere dati in
         silenzio. prove/dati/niente-va-perso.js fallisce su questo. */
      scoperti.push(k);
      out[k] = (qb >= qa) ? vb : va;
      return;
    }
    switch (modo) {
      case 'elenco':  out[k] = unisciElenco(va, vb, qa, qb, k, f); break;
      case 'insieme': out[k] = unisciInsieme(va, vb, k, f); break;
      case 'mappa':   out[k] = unisciRadice(va, vb, k, f, vinceRecente); break;
      case 'ramo':    out[k] = unisciRadice(va, vb, k, f, vinceRecente); break;
      case 'contatore': out[k] = unisciRadice(va, vb, k, f, massimoConto); break;
      case 'orologi': {
        var o: Record<string, number> = {};
        [va, vb].forEach(function (m) {
          if (!eMappa(m)) return;
          Object.keys(m).forEach(function (c) { var t = Number(m[c]) || 0; if (t > (o[c] || 0)) o[c] = t; });
        });
        /* un orologio vale quanto una lapide, e scade come lei */
        var limite = scadenzaSicura(DURATA_LAPIDI);
        if (limite !== null) { var lim = limite; Object.keys(o).forEach(function (c) { if ((o[c] || 0) < lim) delete o[c]; }); }
        out[k] = o;
        break;
      }
      case 'massimo': out[k] = Math.max(Number(va as number) || 0, Number(vb as number) || 0); break;
      case 'oppure':  out[k] = !!(va || vb); break;
      case 'recente': {
        /* con un orologio (V4-07) decide lui; senza, il documento più recente */
        var ra = Number(oa[k]) || 0, rb = Number(ob[k]) || 0;
        out[k] = ra !== rb ? (rb > ra ? vb : va) : ((qb >= qa) ? vb : va);
        break;
      }
      default:        out[k] = (qb >= qa) ? vb : va;
    }
  });
  out['updatedAt'] = Math.max(Number(a.updatedAt) || 0, Number(b.updatedAt) || 0);
  /* L'ASSENZA LUNGA (vedi `OpzUnisci`): quello che `a` aveva già all'ultima
     sincronizzazione e `b` non ha più, se ne va. Le righe guardano la loro
     ora; i giorni delle mappe guardano il giorno. */
  if (opz && opz.assenzaLunga) {
    var da = opz.assenzaLunga.da, giornoDa = dayKey(new Date(da));
    Object.keys(regole).forEach(function (k) {
      var modo = regole[k], lb = b[k], lo = out[k];
      if (modo === 'elenco' && Array.isArray(lo) && k !== 'cancellati' && k !== 'registro' && k !== 'archivio' && k !== 'log') {
        var inB: Record<string, 1> = {};
        if (Array.isArray(lb)) lb.forEach(function (r: unknown) { inB[chiaveRiga(r)] = 1; });
        out[k] = lo.filter(function (r: unknown) { return inB[chiaveRiga(r)] || momentoRiga(r, 0) > da; });
      } else if (modo === 'mappa' && eMappa(lo)) {
        var mo = lo;
        Object.keys(mo).forEach(function (g) {
          if (/^\d{4}-\d\d-\d\d$/.test(g) && g <= giornoDa && !(eMappa(lb) && g in lb)) delete mo[g];
        });
      }
    });
  }
  var fuso = out as unknown as Stato;
  applicaLapidi(fuso);
  if (scoperti.length) {
    var rec = eMappa(out['recuperati']) ? out['recuperati'] as Record<string, unknown> : {};
    rec['campiSenzaRegola'] = scoperti.join(',');
    out['recuperati'] = rec;
    if (window.LMLog) window.LMLog.errore('dati', 'campi senza regola di fusione: ' + scoperti.join(', '));
  }
  return fuso;
}

/* LE LAPIDI SE LE SCRIVE `save()`, NON CHI CANCELLA.
   Ci sono una ventina di funzioni che tolgono qualcosa, e ne arriveranno
   altre: chiedere a ognuna di ricordarsi anche di segnare la lapide è il
   modo sicuro per averne una che se ne dimentica, e quel giorno la riga
   cancellata tornerebbe viva al primo scambio con l'altro dispositivo.
   Qui si guarda invece il risultato: cos'era salvato prima, cos'è salvato
   adesso, e quello che non c'è più prende la sua lapide. Una funzione che
   cancella e che verrà scritta l'anno prossimo è già coperta. */
export function leggiOggetto(raw: string | Mappa | null): Mappa | null {
  if (!raw) return null;
  if (typeof raw !== 'string') return raw;
  var grezzo: unknown;
  try { grezzo = JSON.parse(raw); } catch (e) { return null; }
  return eMappa(grezzo) ? grezzo : null;
}
export function segnaLapidi(primaRaw: string | Mappa | null, s: Stato) {
  var prima = leggiOggetto(primaRaw);
  if (!prima) return;
  var adesso2 = s as unknown as Record<string, unknown>;
  var regole = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  var ora = adesso();
  var nate = s.cancellati || (s.cancellati = []);
  Object.keys(regole).forEach(function (k) {
    if (regole[k] !== 'elenco' || k === 'cancellati' || k === 'registro' || k === 'archivio' || k === 'log') return;
    var era = prima ? prima[k] : undefined, ce = adesso2[k];
    if (!Array.isArray(era) || !Array.isArray(ce)) return;
    var restano: Record<string, 1> = {};
    ce.forEach(function (r: unknown) { restano[chiaveRiga(r)] = 1; });
    era.forEach(function (r: unknown) {
      var c = chiaveRiga(r);
      if (restano[c]) return;
      /* una riga con un'ora «del futuro» (V4-04) si cancella lo stesso */
      var mr = momentoRiga(r, 0);
      nate.push({ k: k, chiave: c, ts: mr >= ora ? mr + 1 : ora, vivo: false });
    });
  });
  /* una sola voce per chiave: la più recente (una lapide nuova prende il
     posto di un «tornata» di prima, e viceversa) */
  var ultimaDi: Record<string, number> = {};
  nate.forEach(function (t, i) { if (t) ultimaDi[t.k + '|' + t.chiave] = i; });
  s.cancellati = nate.filter(function (t, i) { return !t || ultimaDi[t.k + '|' + t.chiave] === i; });
}

/* GLI OROLOGI SE LI SCRIVE `save()`, come le lapidi.
   Si confronta com'era con com'è, e:
     · una RIGA cambiata (o nata) prende `aggiornata` = adesso: è l'ora che
       decide fra due versioni della stessa riga (vedi `momentoRiga`);
     · in un DIZIONARIO (una mappa per giorno, il profilo, le spunte di
       un'abitudine dentro la sua riga) ogni chiave cambiata o tolta prende
       il suo orologio; una chiave nuova lo prende solo se lì c'era già
       stato un orologio (cioè se torna dopo essere stata tolta), così le
       aggiunte normali — che sono la quasi totalità — non pesano niente;
     · un dizionario svuotato di molte chiavi in un colpo («Azzera tutto»)
       prende un orologio solo, sul ramo intero;
     · un'area accesa o spenta prende `areeAttive/<id>`.
   `xpPerGiorno` non ne ha bisogno: si ricava da `xpConti`. */
var SENZA_OROLOGI: Record<string, 1> = { cancellati: 1, registro: 1, archivio: 1, log: 1, xpPerGiorno: 1, orologi: 1, updatedAt: 1 };
export function haOrologio(o: Record<string, number>, via: string): boolean {
  if (o[via]) return true;
  var i = via.lastIndexOf('/');
  while (i > 0) { if (o[via.slice(0, i)]) return true; i = via.lastIndexOf('/', i - 1); }
  return false;
}
/* UNA MODIFICA FATTA DOPO AVER VISTO UN VALORE VINCE SU QUEL VALORE
   (verifica 4, V4-04). Un dispositivo con l'orologio avanti di giorni,
   anche una volta sola e senza rete, lasciava nei dati orologi «del
   futuro»: rimesso giusto l'orologio (N4), le modifiche fatte DOPO su
   quella chiave — dagli altri e, da N4, anche da lui — avevano un'ora più
   piccola e perdevano, per tutto lo scarto. Adesso, se la chiave (o un
   ramo sopra di lei) ha già un orologio più avanti dell'ora di adesso, la
   modifica nuova prende quello più uno: chi cambia una cosa dopo averla
   vista ha sempre l'ultima parola, qualunque cosa dica l'orologio di chi
   l'aveva scritta. Vale solo per quella chiave: l'orologio del
   dispositivo non si sposta (N4 resta com'è). */
function dopoDi(o: Record<string, number>, via: string, t: number): number {
  var max = Number(o[via]) || 0;
  var i = via.lastIndexOf('/');
  while (i > 0) { var v = Number(o[via.slice(0, i)]) || 0; if (v > max) max = v; i = via.lastIndexOf('/', i - 1); }
  return max >= t ? max + 1 : t;
}
function segnaNodo(a: unknown, b: unknown, via: string, o: Record<string, number>, t: number, soloStruttura: boolean): void {
  if (!eMappa(a) || !eMappa(b)) { if (!stessoValore(a, b) && !soloStruttura) o[via] = dopoDi(o, via, t); return; }
  var ka = Object.keys(a), kb = Object.keys(b);
  var tolte = ka.filter(function (k) { return !Object.prototype.hasOwnProperty.call(b, k); });
  if (tolte.length > 20 && tolte.length === ka.length) { o[via] = dopoDi(o, via, t); return; }
  tolte.forEach(function (k) { var p0 = via + '/' + pezzoVia(k); o[p0] = dopoDi(o, p0, t); });
  kb.forEach(function (k) {
    var p = via + '/' + pezzoVia(k);
    if (!Object.prototype.hasOwnProperty.call(a, k)) { if (haOrologio(o, p)) o[p] = dopoDi(o, p, t); return; }
    var va = a[k], vb = b[k];
    if (stessoValore(va, vb)) return;
    if (eMappa(va) && eMappa(vb)) segnaNodo(va, vb, p, o, t, soloStruttura);
    else if (!soloStruttura) o[p] = dopoDi(o, p, t);
  });
}
export function segnaOrologi(primaRaw: string | Mappa | null, s: Stato): void {
  var prima = leggiOggetto(primaRaw);
  if (!prima) return;
  if (!eMappa(s.orologi)) s.orologi = {};
  var o = s.orologi;
  var t = adesso();
  var ora2 = s as unknown as Record<string, unknown>;
  var regole = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  Object.keys(regole).forEach(function (k) {
    if (SENZA_OROLOGI[k]) return;
    var modo = regole[k], era = prima ? prima[k] : undefined, ce = ora2[k];
    if (modo === 'elenco') {
      if (!Array.isArray(ce)) return;
      var prime: Record<string, unknown> = {};
      if (Array.isArray(era)) era.forEach(function (r: unknown) { prime[chiaveRiga(r)] = r; });
      ce.forEach(function (r: unknown) {
        if (!eMappa(r)) return;
        var c = chiaveRiga(r), pr = prime[c];
        /* una riga nuova che porta già la sua ora (le scoperte, le sessioni
           del timer: la usano anche per metterle in fila) la tiene */
        if (pr === undefined) { if (typeof r['aggiornata'] !== 'number') r['aggiornata'] = t; return; }
        if (stessoValore(pr, r)) return;
        var agPrima = eMappa(pr) ? Number(pr['aggiornata']) || 0 : 0;
        r['aggiornata'] = agPrima >= t ? agPrima + 1 : t;   /* vedi `dopoDi` */
        if (!eMappa(pr)) return;
        var vr = k + '/' + pezzoVia(c), riga = r, primaRiga = pr;
        var campi = Object.keys(riga);
        Object.keys(primaRiga).forEach(function (cc) { if (!Object.prototype.hasOwnProperty.call(riga, cc)) campi.push(cc); });
        campi.forEach(function (cc) {
          if (cc === 'aggiornata') return;
          var nv = riga[cc], vv = primaRiga[cc];
          if (stessoValore(nv, vv)) return;
          if (eMappa(nv) || eMappa(vv)) {
            segnaNodo(eMappa(vv) ? vv : {}, eMappa(nv) ? nv : {}, vr + '/' + pezzoVia(cc), o, t, false);
          } else {
            /* un orologio per CAMPO: vedi `unisciRiga` */
            var pc = vr + '/' + pezzoVia(cc);
            o[pc] = dopoDi(o, pc, t);
          }
        });
      });
    } else if (modo === 'mappa' || modo === 'ramo' || modo === 'contatore') {
      if (stessoValore(era, ce)) return;
      segnaNodo(eMappa(era) ? era : {}, eMappa(ce) ? ce : {}, k, o, t, modo === 'contatore');
    } else if (modo === 'insieme') {
      var x: Record<string, 1> = {}, y: Record<string, 1> = {};
      if (Array.isArray(era)) era.forEach(function (v: unknown) { x[String(v)] = 1; });
      if (Array.isArray(ce)) ce.forEach(function (v: unknown) { y[String(v)] = 1; });
      Object.keys(x).forEach(function (v) { if (!y[v]) { var p1 = k + '/' + pezzoVia(v); o[p1] = dopoDi(o, p1, t); } });
      Object.keys(y).forEach(function (v) { if (!x[v]) { var p2 = k + '/' + pezzoVia(v); o[p2] = dopoDi(o, p2, t); } });
    } else if (modo === 'recente') {
      /* UN OROLOGIO ANCHE PER I CAMPI «RECENTE» (verifica 4, V4-07): il
         timer vinceva col documento salvato per ultimo, e un timer avviato
         senza rete lo spegneva una spunta qualunque fatta dopo su un altro
         dispositivo. Adesso vince chi ha toccato il TIMER per ultimo. */
      if (!stessoValore(era, ce)) o[k] = dopoDi(o, k, t);
    }
  });
}
