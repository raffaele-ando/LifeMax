/* I DATI E L'ACCOUNT: la prima unione, uscire, quello che si mette da parte. */
import { COME_UNIRE } from '../tipi/stato';
import type { Lapide, ModoFusione, Stato } from '../tipi/stato';
import { scordaPunti } from './annulla';
import { buttaDiario } from './archivio';
import { backup, copiaPrima, leggiBackups, scriviBackups, sistemaCopieSenzaProprietario } from './backup';
import { dayKey } from './date';
import { registra } from './diario';
import { togliEsempioDa } from './esempio';
import { NIENTE, eMappa, momentoRiga, pezzoVia } from './fusione';
import type { Mappa } from './fusione';
import { comprimi, decomprimi, faiSpazio, rientra } from './spazio';
import {
  hydrate, load, mettiSenzaLapidi, mettiState, normalizza, nuovaGenerazione,
  save, senzaLapidi, statoVuoto
} from './stato';

/* quello che va nel cloud: tutto, tranne l'esempio contrassegnato */
export function snapshotPerCloud(): Stato {
  var copia = JSON.parse(JSON.stringify(load())) as Stato;
  if (copia.esempio) togliEsempioDa(copia, false);
  return copia;
}
/* PRIMA DI UNIRSI A UN ACCOUNT per la prima volta, da questo dispositivo:
   · l'esempio contrassegnato resta fuori;
   · un «Azzera tutto» fatto QUI prima di collegarsi non taglia il cloud.
     Quel taglio voleva dire «via quello che avevo qui», e qui non c'era
     niente dell'account: applicato alla fusione, cancellava tutti i dati
     veri dell'altro dispositivo (ed è quello che succedeva). */
export function primaUnione(uid?: string): void {
  var st = load();
  var cambiato = false;
  /* i dati dell'ospite entrano adesso in questo account: con loro le sue
     copie di sicurezza, che contengono le stesse cose (prima di C1 si
     vedevano sempre tutte; adesso sono dell'account in cui sono entrati i
     loro dati, e di nessun altro) */
  if (uid) {
    sistemaCopieSenzaProprietario();
    var copie = leggiBackups(), passate = false;
    copie.forEach(function (b) { if (b && (b.chi || '') === '') { b.chi = uid; passate = true; } });
    if (passate) scriviBackups(copie);
  }
  if (st.esempio) { togliEsempioDa(st, false); cambiato = true; }
  if (st.azzerato) { st.azzerato = 0; cambiato = true; }
  /* le cancellazioni fatte qui da ospite riguardavano righe di qui: nel
     cloud non devono togliere niente */
  if (st.cancellati && st.cancellati.length) { st.cancellati = []; cambiato = true; }
  /* e così gli orologi: «Azzera tutto» fatto qui da ospite lascia un
     orologio su ogni dizionario svuotato, e portato nell'account
     toglierebbe i voti e i diari veri degli altri dispositivi */
  if (st.orologi && Object.keys(st.orologi).length) { st.orologi = {}; cambiato = true; }
  if (cambiato) { mettiSenzaLapidi(senzaLapidi + 1); save(); mettiSenzaLapidi(senzaLapidi - 1); }
}

/* UN DISPOSITIVO PULITO, che non dichiara niente: niente azzeramento,
   niente lapidi, solo l'aspetto scelto e il benvenuto già fatto. È lo
   stato da cui si riparte quando si esce da un account o si lascia
   l'esempio per entrare in uno: quello che c'era prima va nei backup. */
/* `uscente`: l'account che se ne va. Uscendo da un account NON si prende
   una copia di sicurezza dei suoi dati (stanno nel cloud, e quello che non
   c'era ancora va in `mettiDaParte`, che è per account): era proprio quella
   copia, lasciata nel browser, la porta della fuga C1. E le sue copie di
   prima se ne vanno con lui. */
/* `entrante`: l'account in cui stanno entrando i dati di prima (vedi
   `lasciaEsempio`): la copia è sua */
function pulito(perche: string, uscente?: string, entrante?: string): void {
  var prima = load();
  if (uscente === undefined) backup(perche, entrante);
  else {
    if (uscente) sistemaCopieSenzaProprietario(uscente);
    if (uscente) scriviBackups(leggiBackups().filter(function (b) { return b && b.chi !== uscente; }));
  }
  scordaPunti();
  var nuovo = statoVuoto();
  nuovo.onboarded = true;
  nuovo.profilo.skin = prima.profilo.skin;
  nuovo.profilo.modo = prima.profilo.modo;
  nuovo.azzerato = 0;
  mettiState(nuovo);
  buttaDiario();
  /* le altre finestre aperte devono saperlo: quello che hanno in mano non
     è più di questo dispositivo (vedi GEN_KEY) */
  nuovaGenerazione();
  mettiSenzaLapidi(senzaLapidi + 1); save(); mettiSenzaLapidi(senzaLapidi - 1);
  /* il salvataggio qui sopra ha lasciato un «punto a cui tornare» con i
     dati di prima: via anche quello */
  scordaPunti();
  if (uscente !== undefined) {
    /* E QUELLO CHE I CALENDARI TENEVANO PER QUELL'ACCOUNT: la copia del
       calendario della sentinella (titoli e orari fino a un anno avanti) e i
       permessi della strada del browser. Restavano nel browser dopo «Esci»
       (verifica del 25 novembre 2026, C1 e M3). */
    ['lifemax.calendari.specchio', 'lifemax.calendari.google', 'lifemax.calendari.microsoft',
     'lifemax.calendari.microsoft.attesa', 'lifemax.calendari.qui', 'lifemax.calendari.ritorno'].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) { /* niente */ }
    });
  }
}
/* entrando in un account: se qui c'è l'esempio, si mette da parte tutto */
export function lasciaEsempio(giaUnito?: boolean, uid?: string): boolean {
  var st = load();
  /* l'esempio caricato QUI (porta l'impronta), oppure — su un dispositivo
     mai unito a quell'account — uno stato che dice di essere l'esempio */
  if (!st.esempio && !(st.demo && !giaUnito)) return false;
  /* la copia ha l'esempio E quello che l'ospite ci ha scritto sopra: è di
     chi sta entrando, che la deve poter vedere da dentro l'account
     (verifica 3, N5; è lo stesso ragionamento delle copie dell'ospite in
     `primaUnione`). Prima prendeva `chi: ''` e dall'account non si vedeva. */
  pulito('prima-di-entrare-nell-account', undefined, uid);
  return true;
}
export function lasciaAccount(uid?: string): void { pulito('uscita-dall-account', uid || ''); }

/* UNA COPIA DA PARTE PER UN ACCOUNT, quando si esce senza che il cloud
   abbia ancora tutto: «Esci» senza rete, o la sessione chiusa da Firebase
   (account disabilitato, sessione scaduta, dati del browser cancellati).
   Il dispositivo si svuota lo stesso — i dati di un account non restano
   a disposizione di chi entra dopo — ma questa copia resta qui, in un
   contenitore che porta il nome dell'account e che nessun altro legge.
   Quando QUELLO stesso account rientra su questo dispositivo, la copia si
   unisce e se ne va: quello che non era ancora arrivato nel cloud ci
   arriva. Se entra un altro account, la copia non la tocca. */
export var DA_PARTE_PRE = 'lifemax.daparte.';
/* COMPRESSA (dicembre 2026): è una copia intera dello stato, e restava
   così com'era finché quell'account non rientrava — anche per mesi. Adesso
   pesa un decimo; e se non entra si fa posto prima (i punti dell'annulla,
   le copie più vecchie: vedi `faiSpazio`), perché questa può essere
   l'UNICA copia di quello che non è arrivato nel cloud. Le copie da parte
   scritte prima (`stato`, non compresse) si leggono come sempre, e
   all'apertura si comprimono (vedi `sistemaSpazio`). */
export function mettiDaParte(uid: string): boolean {
  if (!uid) return false;
  var testo: string;
  try { testo = JSON.stringify({ ts: Date.now(), z: comprimi(JSON.stringify(snapshotPerCloud())) }); } catch (e) { return false; }
  try { localStorage.setItem(DA_PARTE_PRE + uid, testo); }
  catch (e) {
    faiSpazio();
    try { localStorage.setItem(DA_PARTE_PRE + uid, testo); } catch (e2) { return false; }
  }
  rientra('copia da parte');
  return true;
}
/* lo stato dentro una copia da parte, compressa o no */
export function statoDaParte(raw: string | null): unknown {
  if (!raw) return null;
  var obj: unknown;
  try { obj = JSON.parse(raw); } catch (e) { obj = null; }
  if (!eMappa(obj)) return null;
  if (typeof obj['z'] === 'string') { try { return JSON.parse(decomprimi(obj['z'])); } catch (e) { return null; } }
  return obj['stato'];
}
export function haDaParte(uid: string): boolean {
  try { return !!localStorage.getItem(DA_PARTE_PRE + uid); } catch (e) { return false; }
}
/* la copia messa da parte, senza toccare quello che c'è qui: serve a
   mandarla nel cloud quando si è usciti senza rete (vedi nuvola.ts) */
export function copiaDaParte(uid: string): Stato | null {
  var raw: string | null = null;
  try { raw = localStorage.getItem(DA_PARTE_PRE + uid); } catch (e) { raw = null; }
  var st = statoDaParte(raw);
  return eMappa(st) ? normalizza(st) : null;
}
export function scartaDaParte(uid: string): void {
  try { localStorage.removeItem(DA_PARTE_PRE + uid); } catch (e) { /* niente */ }
}
export function riprendiDaParte(uid: string): boolean {
  var raw: string | null = null;
  try { raw = localStorage.getItem(DA_PARTE_PRE + uid); } catch (e) { raw = null; }
  if (!raw) return false;
  var st = statoDaParte(raw);
  if (!eMappa(st)) return false;   /* illeggibile: resta dov'è, non si butta */
  hydrate(st);
  try { localStorage.removeItem(DA_PARTE_PRE + uid); } catch (e) { /* resta: si riunirà la prossima volta, senza danni */ }
  return true;
}

/* QUELLO CHE È CAMBIATO DOPO UN CERTO ISTANTE, come uno stato piccolo.
   Serve a una cosa sola: la pagina che si chiude subito dopo una modifica
   (vedi `pagehide` in nuvola.ts) ha il tempo di mandare UNA richiesta
   piccola, non di fare un giro intero. Unito con `unisci` a quello che c'è
   nel cloud porta le modifiche e non toglie niente: quello che qui manca
   manca solo da questo pezzetto, e le cancellazioni viaggiano come lapidi e
   orologi. Dentro: tutti i campi piccoli, le righe toccate dopo `da`, i
   giorni delle mappe degli ultimi sette giorni o con un orologio dopo `da`,
   le lapidi e gli orologi dopo `da`. */
export function cambiateDopo(da: number): Stato {
  var st = snapshotPerCloud() as unknown as Record<string, unknown>;
  var out: Record<string, unknown> = {};
  var regoleU = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
  var o = eMappa(st['orologi']) ? st['orologi'] as Record<string, number> : NIENTE;
  var recenti = dayKey(new Date(Date.now() - 7 * 86400000));
  Object.keys(st).forEach(function (k) {
    var v = st[k], modo = regoleU[k];
    if (k === 'cancellati' && Array.isArray(v)) { out[k] = v.filter(function (t: Lapide) { return t && t.ts > da; }); return; }
    if (k === 'orologi' && eMappa(v)) { var oo: Record<string, number> = {}, ov = v; Object.keys(ov).forEach(function (c) { var t = Number(ov[c]) || 0; if (t > da) oo[c] = t; }); out[k] = oo; return; }
    if (modo === 'elenco' && Array.isArray(v) && v.length > 50) { out[k] = v.filter(function (r: unknown) { return momentoRiga(r, 0) > da; }); return; }
    if ((modo === 'mappa' || modo === 'contatore') && eMappa(v) && Object.keys(v).length > 14) {
      var m: Record<string, unknown> = {}, vm = v;
      Object.keys(vm).forEach(function (g) {
        if (g >= recenti || !/^\d{4}-\d\d-\d\d$/.test(g)) { m[g] = vm[g]; return; }
        var p = k + '/' + pezzoVia(g);
        var tocca = Object.keys(o).some(function (c) { return (c === p || c.indexOf(p + '/') === 0) && (o[c] || 0) > da; });
        if (tocca) m[g] = vm[g];
      });
      out[k] = m;
      return;
    }
    out[k] = v;
  });
  return out as unknown as Stato;
}

/* RIPRENDERE SOLO IL PROFILO da una copia (nome, visione, sveglia, tema,
   impostazioni del timer…). È la strada per chi si è visto azzerare il
   profilo da un dispositivo nuovo: le sue cose fatte nel frattempo restano
   come sono, e torna solo quello. Ogni campo della copia va sopra a quello
   di adesso, e quelli che la copia non ha restano. Passa da `save()`, quindi
   ogni campo rimesso prende il suo orologio e vince su tutti i dispositivi. */
export function riprendiProfilo(profilo: unknown): boolean {
  if (!eMappa(profilo)) return false;
  if (!copiaPrima('prima-di-riprendere-il-profilo')) return false;
  var s = load();
  var sopra = function (dove: Mappa, da: Mappa) {
    Object.keys(da).forEach(function (k) {
      var v = da[k];
      if (eMappa(v) && eMappa(dove[k])) sopra(dove[k] as Mappa, v);
      else dove[k] = JSON.parse(JSON.stringify(v === undefined ? null : v));
    });
  };
  sopra(s.profilo as unknown as Mappa, profilo);
  registra('dati', 'Ripristinato il profilo da un backup nel cloud', true);
  save();
  return true;
}
