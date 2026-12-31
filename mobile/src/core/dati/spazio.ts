/* LO SPAZIO NEL BROWSER: comprimere, contare, e fare posto senza toccare i dati veri. */
import { DA_PARTE_PRE, statoDaParte } from './account';
import { leggiIndice, pesoPunto, potaPunti, scriviIndice } from './annulla';
import {
  BACKUP_KEY, SENZA_PROPRIETARIO, leggiBackups, pesoCopia, ricchezza, safeParse,
  scriviBackups, togliPiuVecchia
} from './backup';
import { eventoRegistro } from './cambiamenti';
import { eMappa } from './fusione';
import { RECUPERO_PRE, testoRecupero } from './stato';
import type { CopiaSalvata, PuntoRitorno } from './tipi';

/* ==================================================================
   LO SPAZIO DELLE COPIE (verifica 4, V4-02)
   ==================================================================
   Tutto sta nella memoria del browser, circa cinque milioni di caratteri
   per sito. Prima c'erano lo stato, fino a VENTICINQUE copie intere e
   fino a DODICI copie intere per l'annulla: con qualche mese di dati la
   memoria si riempiva, `scriviBackups` ingoiava l'errore, e «Ripristina»,
   «Importa», «Azzera» andavano avanti senza la copia che promettevano.
   Adesso:
     · l'annulla tiene solo le differenze (vedi `segnaPunto`), che pesano
       una riga e non uno stato;
     · le copie si scrivono COMPRESSE (`comprimi`: un LZW che scrive
       quindici bit per carattere, mai fuori dai caratteri «normali»): uno
       stato di mesi pesa un decimo;
     · le copie stanno dentro un tetto in caratteri (`TETTO_COPIE`, un
       terzo della memoria), e oltre si tolgono le più vecchie — mai la
       nuova, mai quelle senza proprietario, mai sotto le ultime tre;
     · se la copia non si scrive nemmeno così, prima si fa spazio (le copie
       più vecchie, poi i punti dell'annulla) e si riprova; se ancora no,
       `backup` lo dice (torna `false`), e chi stava per sostituire i dati
       si FERMA: `copiaPrima` (qui sotto) e, nell'interfaccia, la proposta
       di scaricare un file prima di continuare. */
/* (era 1 700 000, un terzo della memoria: con il budget di tutto LifeMax
   a metà della memoria — vedi `BUDGET_SPAZIO` — le copie ne hanno poco più
   di un terzo, e con mesi di dati compressi sono ancora una ventina) */
export var TETTO_COPIE = 900000;
export var COPIE_MAX = 25;
function bitsPer(n: number): number { var b = 1; while ((1 << b) <= n) b++; return b; }
export function comprimi(testo: string): string {
  var dict = new Map<string, number>(); var next = 2;
  var out: string[] = []; var buf = 0, nb = 0;
  function emetti(v: number, n: number) {
    for (var i = n - 1; i >= 0; i--) {
      buf = (buf << 1) | ((v >>> i) & 1); nb++;
      if (nb === 15) { out.push(String.fromCharCode(buf + 32)); buf = 0; nb = 0; }
    }
  }
  /* 0 = «segue un carattere nuovo», 1 = «fine» */
  function letterale(c: string) { emetti(0, bitsPer(next)); emetti(c.charCodeAt(0), 16); dict.set(c, next++); }
  var w = '';
  for (var i = 0; i < testo.length; i++) {
    var c = testo.charAt(i);
    if (w === '') { if (dict.has(c)) w = c; else letterale(c); continue; }
    var wc = w + c;
    if (dict.has(wc)) { w = wc; continue; }
    emetti(dict.get(w) || 0, bitsPer(next)); dict.set(wc, next++);
    if (dict.has(c)) w = c; else { letterale(c); w = ''; }
  }
  if (w !== '') { emetti(dict.get(w) || 0, bitsPer(next)); next++; }
  emetti(1, bitsPer(next));
  if (nb > 0) emetti(0, 15 - nb);
  return out.join('');
}
export function decomprimi(z: string): string {
  var pos = 0, buf = 0, nb = 0;
  function leggi(n: number): number {
    var v = 0;
    for (var i = 0; i < n; i++) {
      if (nb === 0) { if (pos >= z.length) throw new Error('copia troncata'); buf = z.charCodeAt(pos++) - 32; nb = 15; }
      nb--; v = (v * 2) + ((buf >>> nb) & 1);
    }
    return v;
  }
  var tab: (string | undefined)[] = ['', '']; var next = 2; var pezzi: string[] = [];
  var prima = '', sospeso = -1;
  for (;;) {
    var cod = leggi(bitsPer(next));
    if (cod === 1) break;
    if (cod === 0) {
      var c = String.fromCharCode(leggi(16));
      if (sospeso >= 0) { tab[sospeso] = prima + c; sospeso = -1; }
      tab[next++] = c; pezzi.push(c); prima = '';
      continue;
    }
    var cur: string;
    var noto = tab[cod];
    if (cod === sospeso) cur = prima + prima.charAt(0);
    else if (noto !== undefined && cod < next) cur = noto;
    else throw new Error('copia rovinata');
    if (sospeso >= 0) tab[sospeso] = prima + cur.charAt(0);
    pezzi.push(cur);
    sospeso = next++; tab[sospeso] = undefined;
    prima = cur;
  }
  return pezzi.join('');
}
/* ==================================================================
   IL BUDGET DI TUTTO LIFEMAX NELLA MEMORIA DEL BROWSER (dicembre 2026)
   ==================================================================
   Un registro tecnico vero: «localStorage: 5015 KB in totale, 5013 KB di
   LifeMax», con un mese scarso di dati. La memoria del sito era PIENA —
   Chrome dà circa 5,2 milioni di caratteri per sito — anche dopo V4-02,
   perché ogni cosa aveva il suo tetto e nessuno guardava la somma: lo
   stato, le copie (fino a 1,7 milioni), dodici punti dell'annulla da
   duecentomila caratteri l'uno, le copie da parte e i salvataggi
   illeggibili interi, lo specchio del calendario, e un registro che
   teneva dentro i corpi delle richieste di Firestore (vedi
   src/registro/registro.ts). A memoria piena non si scrive più nemmeno il
   segno «modifiche non ancora nel cloud» (`lm-sospeso`): due righe di
   testo, e senza di loro la prossima apertura non sa che c'era qualcosa
   da mandare.
   Adesso LifeMax ha UN budget, metà della memoria, e il resto è margine
   per lo stato che cresce. Quando la somma lo supera, si toglie in
   quest'ordine, dal meno prezioso:
     1. i punti dell'annulla, dal più vecchio (hanno anche un tetto loro,
        `TETTO_PUNTI`);
     2. le copie di sicurezza, dalla più vecchia — MAI la più nuova di
        ognuno, MAI una senza proprietario, mai una di cui non si sa ancora
        di chi è (hanno anche un tetto loro, `TETTO_COPIE`).
   Non si tocca MAI: lo stato, i segni della sincronizzazione (`lm-*`), le
   copie da parte e i salvataggi illeggibili (che possono essere l'unica
   copia di qualcosa: si COMPRIMONO, e basta), lo specchio del calendario
   (lo tiene il suo modulo). Il registro ha il suo tetto fisso (24 000
   caratteri, l'uno per cento del budget): toglierlo non servirebbe a
   niente, e proprio quando la memoria è piena è quello che serve per
   capire perché.
   Tutto si misura in caratteri di chiave + valore, come la quota del
   browser. Una memoria già piena — com'era quella del registro — rientra
   da sola alla prima apertura (`sistemaSpazio`). */
var BUDGET_SPAZIO = 2500000;
function nostra(k: string): boolean { return k.indexOf('lifemax') === 0 || k.indexOf('lm-') === 0; }
function misuraSpazio(): { mio: number; tot: number; chiavi: { k: string; n: number }[] } {
  var mio = 0, tot = 0, chiavi: { k: string; n: number }[] = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i) || '';
      var n = k.length + (localStorage.getItem(k) || '').length;
      tot += n;
      if (nostra(k)) { mio += n; chiavi.push({ k: k, n: n }); }
    }
  } catch (e) { /* senza memoria non c'è niente da misurare */ }
  chiavi.sort(function (a, b) { return b.n - a.n; });
  return { mio: mio, tot: tot, chiavi: chiavi };
}
/* le copie che si possono togliere per fare spazio, dalla più vecchia: non
   la più nuova di ognuno, non quelle senza proprietario o non ancora
   guardate */
function togliCopiaPerSpazio(arr: CopiaSalvata[]): number {
  var piuNuova: Record<string, number> = {};
  arr.forEach(function (b, i) { if (b && typeof b.chi === 'string' && piuNuova[b.chi] === undefined) piuNuova[b.chi] = i; });
  for (var i = arr.length - 1; i >= 0; i--) {
    var b = arr[i];
    if (!b || typeof b.chi !== 'string' || b.chi === SENZA_PROPRIETARIO || piuNuova[b.chi] === i) continue;
    arr.splice(i, 1);
    return pesoCopia(b);
  }
  return 0;
}
/* libera almeno `quanto` caratteri (o tutto quello che si può, se non si
   dice), nell'ordine del budget. Torna quanto ha liberato. */
function libera(quanto?: number): { punti: number; copie: number } {
  var serve = quanto === undefined ? Infinity : quanto;
  var fatto = { punti: 0, copie: 0 };
  var arr = leggiIndice();
  if (arr.length) {
    fatto.punti = potaPunti(arr, quanto === undefined ? 0 : Math.max(0, pesiPunti(arr) - serve), 0);
    scriviIndice(arr);
    serve -= fatto.punti;
  }
  if (serve > 0) serve -= comprimiCopie();
  if (serve > 0) {
    var bk = leggiBackups(), via = 0, n: number;
    while (serve - via > 0 && (n = togliCopiaPerSpazio(bk)) > 0) via += n;
    if (via) { scriviBackups(bk); fatto.copie = via; }
  }
  return fatto;
}
/* le copie scritte intere dalle versioni di prima di V4-02: compresse al
   loro posto, prima di toglierne una. Torna quanti caratteri ha liberato. */
function comprimiCopie(): number {
  var rawB: string | null = null;
  try { rawB = localStorage.getItem(BACKUP_KEY); } catch (e) { rawB = null; }
  if (!rawB || rawB.indexOf('"data":') < 0) return 0;
  var arr = leggiBackups(), quante = 0;
  arr.forEach(function (b) {
    if (!b || typeof b.data !== 'string') return;
    if (typeof b.r !== 'number') b.r = ricchezza(safeParse(b.data));
    b.z = comprimi(b.data); delete b.data; quante++;
  });
  if (!quante || !scriviBackups(arr)) return 0;
  var dopo = 0;
  try { dopo = (localStorage.getItem(BACKUP_KEY) || '').length; } catch (e) { dopo = rawB.length; }
  return Math.max(0, rawB.length - dopo);
}
function pesiPunti(arr: PuntoRitorno[]): number { var t = 0; arr.forEach(function (p) { t += pesoPunto(p); }); return t; }
/* una scrittura che conta non è entrata: si fa posto come per il budget,
   tutto quello che si può */
export function faiSpazio(): void {
  var f = libera();
  eventoRegistro('storage.quota', { annullaKB: Math.round(f.punti / 1024), copieKB: Math.round(f.copie / 1024) }, 'memoria del browser piena: fatto posto', 'avviso');
}
/* dentro il budget: se si è fuori, si toglie nell'ordine detto sopra */
export function rientra(perche: string): void {
  var m = misuraSpazio();
  if (m.mio <= BUDGET_SPAZIO) return;
  var f = libera(m.mio - BUDGET_SPAZIO);
  var dopo = misuraSpazio().mio;
  if (window.LMLog) {
    window.LMLog.add(dopo > BUDGET_SPAZIO ? 'avviso' : 'info', 'dati', 'memoria del browser oltre il budget di LifeMax (' + perche + '): ' +
      Math.round(m.mio / 1024) + ' KB → ' + Math.round(dopo / 1024) + ' KB',
      'tolti: annulla ' + Math.round(f.punti / 1024) + ' KB, copie più vecchie ' + Math.round(f.copie / 1024) + ' KB' +
      (dopo > BUDGET_SPAZIO ? '; resta fuori: lo stato e quello che non si toglie mai' : ''));
  }
}
/* ALLA PRIMA APERTURA (e a ogni apertura, ma di solito non c'è niente da
   fare): quello che le versioni di prima scrivevano intero si comprime, i
   tetti si applicano, e poi il budget. Mai niente si butta per comprimerlo:
   si riscrive compresso al suo posto (e il posto che occupa si libera). */
export function sistemaSpazio(): void {
  var prima = misuraSpazio();
  var compresse = 0;
  try {
    /* le copie di sicurezza di prima di V4-02, intere: si comprimono se
       pesano più del loro tetto o se si è fuori budget (se no restano come
       sono: si leggono lo stesso, e la prossima copia le mette in fila) */
    var rawB = localStorage.getItem(BACKUP_KEY) || '';
    if ((rawB.length > TETTO_COPIE || prima.mio > BUDGET_SPAZIO) && comprimiCopie() > 0) compresse++;
    /* il tetto delle copie, come in `backup` */
    var bk = leggiBackups(), peso = 0, tolte = 0;
    bk.forEach(function (b) { peso += pesoCopia(b); });
    while (peso > TETTO_COPIE && bk.length > 3 && togliPiuVecchia(bk, 3)) { tolte++; peso = 0; bk.forEach(function (b) { peso += pesoCopia(b); }); }
    if (tolte) scriviBackups(bk);
    /* le copie da parte e i salvataggi illeggibili, interi */
    var chiavi: string[] = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i) || ''; if (k.indexOf(DA_PARTE_PRE) === 0 || k.indexOf(RECUPERO_PRE) === 0) chiavi.push(k); }
    chiavi.forEach(function (k) {
      var v = localStorage.getItem(k);
      if (!v) return;
      var nuovo = '';
      if (k.indexOf(RECUPERO_PRE) === 0) {
        if (v.indexOf('{"recuperoCompresso":1,') === 0) return;
        nuovo = JSON.stringify({ recuperoCompresso: 1, z: comprimi(v) });
      } else {
        var o: unknown; try { o = JSON.parse(v); } catch (e) { return; }
        if (!eMappa(o) || typeof o['z'] === 'string' || !eMappa(o['stato'])) return;
        nuovo = JSON.stringify({ ts: o['ts'], z: comprimi(JSON.stringify(o['stato'])) });
      }
      /* la compressa si rilegge prima di prendere il posto dell'intera */
      var rilettura = k.indexOf(RECUPERO_PRE) === 0 ? testoRecupero(nuovo) : JSON.stringify(statoDaParte(nuovo));
      var atteso = k.indexOf(RECUPERO_PRE) === 0 ? v : JSON.stringify(statoDaParte(v));
      if (rilettura !== atteso) return;
      try { localStorage.setItem(k, nuovo); compresse++; } catch (e) { /* resta intera */ }
    });
  } catch (e) { /* si riprova alla prossima apertura */ }
  rientra('apertura');
  var dopo = misuraSpazio();
  if ((compresse || dopo.mio < prima.mio - 1024) && window.LMLog) {
    window.LMLog.add('info', 'dati', 'memoria del browser sistemata all’apertura: ' + Math.round(prima.mio / 1024) + ' KB → ' + Math.round(dopo.mio / 1024) + ' KB', compresse + ' copie compresse');
  }
}
export function spazio() {
  var m = misuraSpazio();
  return { budget: BUDGET_SPAZIO, mio: m.mio, tot: m.tot, chiavi: m.chiavi.slice(0, 12) };
}
