/* I BACKUP su questo dispositivo, l'esportazione e l'importazione. */
import { COME_UNIRE } from '../tipi/stato';
import type { ModoFusione, Stato } from '../tipi/stato';
import { marcaRitorno, scordaPunti } from './annulla';
import { chiaviMagazzino, completaDiario } from './archivio';
import { eventoRegistro } from './cambiamenti';
import { registra } from './diario';
import { eMappa, leggiOggetto, momentoRiga } from './fusione';
import type { Mappa } from './fusione';
import { COPIE_MAX, TETTO_COPIE, comprimi, decomprimi, rientra } from './spazio';
import {
  STORAGE_KEY, hydrate, load, mettiSenzaLapidi, normalizza, save, senzaLapidi,
  state, statoVuoto
} from './stato';
import type { CopiaSalvata } from './tipi';

/* ---------- backup, ricchezza, export/import ----------
   Ogni sostituzione potenzialmente distruttiva dei dati salva prima una
   copia in un contenitore dedicato (localStorage), così nulla va perso
   davvero: si può sempre ripristinare da Impostazioni. */

export var BACKUP_KEY = 'lifemax.backups.v1';

export function leggiBackups(): CopiaSalvata[] {
  try { return (JSON.parse(String(localStorage.getItem(BACKUP_KEY))) || []) as CopiaSalvata[]; } catch (e) { return []; }
}
/* DI CHI SONO I DATI ADESSO: l'account a cui il dispositivo è unito (lo
   scrive la nuvola in `lm-account-unito`), o '' per l'ospite. */
var CHI_KEY = 'lm-account-unito';
function proprietario(): string {
  try { return localStorage.getItem(CHI_KEY) || ''; } catch (e) { return ''; }
}
/* LE COPIE DI SICUREZZA HANNO UN PROPRIETARIO (verifica del 25 novembre
   2026, problema C1). Prima le vedeva e le ripristinava chiunque usasse
   quel browser: Mario esce, Luigi apre «Backup e ripristino», trova la copia
   «all'uscita dall'account», la ripristina, e i dati di Mario finiscono
   nell'account di Luigi. Adesso ognuno vede soltanto le sue.

   LE COPIE DI PRIMA, SENZA PROPRIETARIO (verifica 3, N1 e N5). La prima
   regola le dava all'account unito al dispositivo ADESSO: ma «adesso» non
   dice chi c'era quando la copia è stata presa, e su un PC condiviso la
   copia di Mario finiva a Luigi. Adesso una copia si dà a qualcuno solo con
   una prova: le cose che contiene sono le sue. Le righe hanno un id a caso
   (`uid`), e una copia della stessa vita ne ha in comune con lo stato di
   adesso — o con le sue lapidi, se nel frattempo sono state tolte — almeno
   metà (`stessaVita`). Senza prova:
     · quelle prese uscendo da un account («uscita-dall-account») hanno i
       dati di quell'account, che stanno nel suo cloud: si buttano;
     · tutte le altre — anche «prima-di-entrare-nell-account», che ha i dati
       dell'OSPITE che entrava, non di chi usciva — restano «senza
       proprietario» (`chi: '?'`): non le vede né le ripristina nessuno, ma
       si trovano in «Backup e ripristino» → «Copie senza proprietario»,
       con l'avviso, e si possono solo scaricare in un file o eliminare.
       Mai buttate in silenzio: per un ospite possono essere l'unica copia.
   Le copie «senza proprietario» si riguardano ogni volta: se un giorno lo
   stato di chi c'è è la stessa vita, diventano sue.
   E le copie che la versione del 25 novembre aveva già dato all'account di
   adesso con la regola vecchia si riguardano una volta con la regola nuova
   (`RIESAME_KEY`). */
var COPIE_DI_USCITA: Record<string, 1> = { 'uscita-dall-account': 1 };
export var SENZA_PROPRIETARIO = '?';
var RIESAME_KEY = 'lm-copie-riesaminate';
var LISTE_CON_ID = ['azioni', 'inbox', 'backlog', 'abitudini', 'esperimenti', 'lezioni', 'checkins'];
function chiaviDi(st: unknown, conLapidi: boolean): string[] {
  var out: string[] = [];
  if (!eMappa(st)) return out;
  LISTE_CON_ID.forEach(function (k) {
    var l = (st as Mappa)[k];
    if (!Array.isArray(l)) return;
    l.forEach(function (r: unknown) { if (eMappa(r) && r['id'] !== undefined && r['id'] !== null && r['id'] !== '') out.push('i' + String(r['id'])); });
  });
  if (conLapidi) {
    var c = (st as Mappa)['cancellati'];
    if (Array.isArray(c)) c.forEach(function (x: unknown) { if (eMappa(x) && x['chiave'] !== undefined) out.push(String(x['chiave'])); });
  }
  return out;
}
/* la copia è della stessa vita dello stato di adesso? */
function stessaVita(copia: unknown, adesso: unknown): boolean {
  var sue = chiaviDi(copia, false);
  if (!sue.length) {
    /* niente righe: si dà solo se non c'è niente di personale */
    var p = eMappa(copia) ? (copia as Mappa)['profilo'] : null;
    var nome = eMappa(p) ? String(p['nome'] || '') : '';
    return ricchezza(copia) === 0 && !nome;
  }
  var qui: Record<string, 1> = {};
  chiaviDi(adesso, true).forEach(function (k) { qui[k] = 1; });
  var comuni = 0;
  sue.forEach(function (k) { if (qui[k]) comuni++; });
  return comuni * 2 >= sue.length;
}
/* `diChi`: di chi è lo stato che c'è adesso sul dispositivo, se non è
   ancora (o non è più) scritto in `lm-account-unito` — all'uscita, lo stato
   è ancora quello dell'account che esce */
export function sistemaCopieSenzaProprietario(diChi?: string): void {
  var arr = leggiBackups();
  var riesame = false;
  try { riesame = !localStorage.getItem(RIESAME_KEY); } catch (e) { riesame = false; }
  var chi = diChi !== undefined ? diChi : proprietario();
  var daGuardare = arr.some(function (b) {
    return b && (typeof b.chi !== 'string' || b.chi === SENZA_PROPRIETARIO || (riesame && !!b.chi && b.chi === chi));
  });
  if (!daGuardare) {
    if (riesame) { try { localStorage.setItem(RIESAME_KEY, String(Date.now())); } catch (e) { /* si riguarda la prossima volta */ } }
    return;
  }
  var adesso: unknown = null;
  try { adesso = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { adesso = null; }
  if (!adesso) adesso = state;
  var resta: CopiaSalvata[] = [], date = 0, tolte = 0, sospese = 0;
  arr.forEach(function (b) {
    if (!b) return;
    var senza = typeof b.chi !== 'string' || b.chi === SENZA_PROPRIETARIO;
    var vecchiaDiAdesso = riesame && !!b.chi && b.chi === chi;
    if (!senza && !vecchiaDiAdesso) { resta.push(b); return; }
    if (stessaVita(safeParse(datiCopia(b)), adesso)) {
      if (b.chi !== chi) date++;
      b.chi = chi; resta.push(b); return;
    }
    if (typeof b.chi !== 'string' && COPIE_DI_USCITA[b.motivo]) { tolte++; return; }
    if (b.chi !== SENZA_PROPRIETARIO) sospese++;
    b.chi = SENZA_PROPRIETARIO; resta.push(b);
  });
  scriviBackups(resta);
  if (riesame) { try { localStorage.setItem(RIESAME_KEY, String(Date.now())); } catch (e) { /* niente */ } }
  if ((date || tolte || sospese) && window.LMLog) {
    window.LMLog.add('info', 'dati', 'copie di sicurezza senza proprietario riguardate', date + ' date a chi c’è, ' + tolte + ' tolte, ' + sospese + ' messe da parte senza proprietario');
  }
}
export function mie(): CopiaSalvata[] {
  sistemaCopieSenzaProprietario();
  var chi = proprietario();
  return leggiBackups().filter(function (b) { return b && (b.chi || '') === chi; });
}
/* le copie che non sono di nessuno: solo per scaricarle o eliminarle */
export function copieSenzaProprietario() {
  sistemaCopieSenzaProprietario();
  return leggiBackups().filter(function (b) { return b && b.chi === SENZA_PROPRIETARIO; }).map(function (b) {
    return { ts: b.ts, motivo: b.motivo, ricchezza: typeof b.r === 'number' ? b.r : ricchezza(safeParse(datiCopia(b))) };
  });
}
export function fileCopiaSenzaProprietario(ts: number): string | null {
  var b = leggiBackups().find(function (x) { return x && x.chi === SENZA_PROPRIETARIO && x.ts === ts; });
  if (!b) return null;
  return JSON.stringify({ app: 'LifeMax', versione: 2, esportato: Date.now(), copiaSenzaProprietario: true, stato: safeParse(datiCopia(b)) }, null, 2);
}
export function eliminaCopiaSenzaProprietario(ts: number): boolean {
  var arr = leggiBackups();
  var resta = arr.filter(function (x) { return !(x && x.chi === SENZA_PROPRIETARIO && x.ts === ts); });
  if (resta.length === arr.length) return false;
  scriviBackups(resta);
  return true;
}
export function scriviBackups(arr: CopiaSalvata[]): boolean {
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; }
}
/* il testo dello stato di una copia, compressa o no */
export function datiCopia(b: CopiaSalvata | undefined | null): string | null {
  if (!b) return null;
  if (typeof b.data === 'string') return b.data;
  if (typeof b.z === 'string') { try { return decomprimi(b.z); } catch (e) { return null; } }
  return null;
}
export function pesoCopia(b: CopiaSalvata | undefined | null): number {
  return b ? (b.data ? b.data.length : 0) + (b.z ? b.z.length : 0) + 120 : 0;
}
/* toglie la copia più vecchia che si può togliere: mai le prime `tieni`
   (le più nuove), mai una senza proprietario. Torna se ne ha tolta una. */
export function togliPiuVecchia(arr: CopiaSalvata[], tieni: number): boolean {
  for (var i = arr.length - 1; i >= tieni; i--) {
    var b = arr[i];
    /* (né una di cui non si sa ancora di chi è: le guarda prima
       `sistemaCopieSenzaProprietario`, e può essere l'unica copia di un ospite) */
    if (b && (b.chi === SENZA_PROPRIETARIO || typeof b.chi !== 'string')) continue;
    arr.splice(i, 1);
    return true;
  }
  return false;
}

/* PERCHÉ L'ULTIMA OPERAZIONE CHE SOSTITUISCE I DATI SI È FERMATA */
export var motivoFermo = '';
export function mettiMotivoFermo(v: typeof motivoFermo): void { motivoFermo = v; }
/* l'ultima volta che si è scaricato un file con tutti i dati, apposta per
   andare avanti senza la copia sul dispositivo (vedi `copiaScaricata`) */
var scaricataAlle = 0;
export function backup(motivo?: string, perChi?: string): boolean {
  var raw;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
  if (!raw) { try { raw = JSON.stringify(load()); } catch (e) { return false; } }
  /* la copia è intera: anche le righe del diario che stanno nell'archivio */
  else if (chiaviMagazzino().length) { var o = leggiOggetto(raw); if (o && Array.isArray(o['registro']) && Array.isArray(o['archivio'])) raw = JSON.stringify(completaDiario(o as unknown as Stato)); }
  sistemaCopieSenzaProprietario();
  var arr = leggiBackups();
  var chi = perChi !== undefined ? perChi : proprietario();
  var ultima = arr[0];
  if (ultima && (ultima.chi || '') === chi && datiCopia(ultima) === raw) return true; // niente duplicati consecutivi
  var nuova: CopiaSalvata = { ts: Date.now(), motivo: motivo || '', z: comprimi(raw), r: ricchezza(safeParse(raw)), chi: chi };
  arr.unshift(nuova);
  /* il tetto: in numero e in caratteri */
  while (arr.length > COPIE_MAX && togliPiuVecchia(arr, 1)) { /* via la più vecchia */ }
  var peso = 0;
  arr.forEach(function (b) { peso += pesoCopia(b); });
  while (peso > TETTO_COPIE && arr.length > 3) {
    var prima = arr.length;
    if (!togliPiuVecchia(arr, 3)) break;
    if (arr.length === prima) break;
    peso = 0; arr.forEach(function (b) { peso += pesoCopia(b); });
  }
  if (scriviBackups(arr)) { rientra('backup'); return true; }
  /* NON C'È POSTO: si fa spazio, nell'ordine — i punti dell'annulla, poi
     le copie più vecchie, una alla volta — e si riprova ogni volta (prima
     erano al contrario: ma le copie valgono più dell'annulla, vedi
     `BUDGET_SPAZIO`) */
  scordaPunti();
  if (scriviBackups(arr)) { rientra('backup'); return true; }
  while (togliPiuVecchia(arr, 1)) { if (scriviBackups(arr)) { rientra('backup'); return true; } }
  motivoFermo = 'spazio';
  if (window.LMLog) window.LMLog.errore('dati', 'copia di sicurezza «' + (motivo || '') + '» non scritta: la memoria del browser è piena (' + raw.length + ' caratteri di stato)');
  try { document.dispatchEvent(new CustomEvent('lm:copia-non-scritta', { detail: motivo || '' })); } catch (e) { /* niente */ }
  return false;
}
/* PRIMA DI SOSTITUIRE I DATI, LA COPIA. Se non si scrive, si va avanti
   solo se un istante fa si è scaricato un file con tutto (l'interfaccia
   lo propone: «Scarica e continua»), e quel permesso vale una volta. */
export function copiaPrima(motivo: string): boolean {
  motivoFermo = '';
  if (backup(motivo)) return true;
  if (scaricataAlle && Date.now() - scaricataAlle < 120000) {
    scaricataAlle = 0;
    if (window.LMLog) window.LMLog.add('avviso', 'dati', 'vado avanti senza la copia sul dispositivo: è stato appena scaricato un file con tutti i dati', motivo);
    motivoFermo = '';
    return true;
  }
  motivoFermo = 'spazio';
  return false;
}
export function copiaScaricata(): void { scaricataAlle = Date.now(); }
export function listBackups() {
  return mie().map(function (b) {
    return { ts: b.ts, motivo: b.motivo, ricchezza: typeof b.r === 'number' ? b.r : ricchezza(safeParse(datiCopia(b))) };
  });
}
export function restoreBackup(ts: number) {
  /* solo una copia di chi c'è adesso: una copia di un altro non si rimette */
  var b = mie().find(function (x) { return x.ts === ts; });
  if (!b) return false;
  var testoB = datiCopia(b);
  if (!testoB) return false;
  if (!copiaPrima('prima-del-ripristino')) return false;
  scordaPunti();
  /* RIPRISTINARE SOSTITUISCE, e qui è giusto: chi torna a una copia di
     sicurezza sta dicendo «rivoglio esattamente com'era», non «aggiungi
     quella roba a questa». È l'unico posto dell'app dove si sostituisce. La
     copia di un istante fa l'abbiamo appena presa, due righe più su. */
  /* e chi torna, torna per tutti: senza `marcaRitorno` le righe del backup
     restavano sotto le lapidi degli altri dispositivi, e il telefono
     restava vuoto mentre il computer era a posto */
  ripristinaStato(safeParse(testoB));
  registra('dati', 'Ripristinato un backup', true);
  eventoRegistro('restore', { copia: ts, motivo: b.motivo }, 'ripristinata la copia di sicurezza del ' + new Date(ts).toLocaleString('it-IT'));
  save();
  return true;
}
export function safeParse(t: string | null): Stato { try { return normalizza(JSON.parse(String(t))); } catch (e) { return statoVuoto(); } }

/* Quanto è "pieno" uno stato: serve a non far mai sovrascrivere dati
   reali da uno stato vuoto (la causa del bug di perdita dati). */
/* QUANTA ROBA C'È DENTRO. Si chiama su documenti che possono essere
   incompleti — uno che arriva dalla nuvola, uno letto da una copia di
   sicurezza — quindi la firma dice `Partial<Stato>` e non `Stato`: mentire
   qui vorrebbe dire leggere campi che possono non esserci.
   Serve a una cosa sola e importante: confrontare due copie prima di
   toccarle, e gridare se dopo una fusione ce n'è MENO di prima. */
export function ricchezza(grezzo: unknown): number {
  if (!eMappa(grezzo)) return 0;
  var s = grezzo as Partial<Stato>;
  var quanti = function (v: unknown) { return Array.isArray(v) ? v.length : 0; };
  var chiavi = function (v: unknown) { return eMappa(v) ? Object.keys(v).length : 0; };
  return quanti(s.azioni) + quanti(s.checkins) + quanti(s.inbox) +
    chiavi(s.valutazioni) + chiavi(s.reviewSera) + chiavi(s.reviewSettimana) +
    quanti(s.esperimenti) + quanti(s.lezioni) +
    quanti(s.backlog) + quanti(s.abitudini) + quanti(s.sessioni);
}

export function exportJson() {
  return JSON.stringify({ app: 'LifeMax', versione: 2, esportato: Date.now(), stato: load() }, null, 2);
}
/* Ripristino leggero, per l'annulla subito dopo un'azione: rimette lo
   stato com'era un attimo prima, senza backup e senza riga di diario —
   quello che è stato annullato non è mai successo. */
/* TORNARE INDIETRO SOSTITUISCE, non unisce.
   `hydrate` adesso UNISCE — è la cura alla perdita di dati fra dispositivi —
   e per un attimo l'ha usata anche l'annulla, che così non annullava
   niente: la riga tolta rientrava, ma quella aggiunta restava, perché unire
   due copie tiene tutto di tutte e due. Le prove `annulla` e `lezioni`
   l'hanno detto subito.
   Le due cose sono opposte per natura. Unire vuol dire «queste sono due
   mezze verità della stessa storia»; tornare indietro vuol dire «questa
   storia non è mai successa». */
export function ripristinaStato(obj: unknown) {
  if (!obj || typeof obj !== 'object') return false;
  var primaRaw: string | null = null;
  try { primaRaw = localStorage.getItem(STORAGE_KEY); } catch (e) { primaRaw = null; }
  hydrate(obj, true);
  /* come il ritorno a un punto: quello che torna vince sulla sua lapide,
     quello che se ne va ne prende una (le segna `marcaRitorno`) */
  marcaRitorno(primaRaw, load());
  mettiSenzaLapidi(senzaLapidi + 1);
  save();
  mettiSenzaLapidi(senzaLapidi - 1);
  return true;
}

export function importJson(text: string) {
  var obj;
  try { obj = JSON.parse(text); } catch (e) { return { ok: false, err: 'File non riconosciuto. Scegli un file .json esportato da LifeMax.' }; }
  var st = (obj && obj.stato) ? obj.stato : obj; // accetta il file esportato o lo stato nudo
  if (!st || typeof st !== 'object' || !Array.isArray(st.azioni)) {
    return { ok: false, err: 'Il file non contiene dati di LifeMax. Scegli un file .json esportato da LifeMax.' };
  }
  if (!copiaPrima('prima-import')) return { ok: false, spazio: true, err: 'Spazio esaurito per il backup. Scarica prima i tuoi dati in un file.' };
  scordaPunti();
  st.updatedAt = Date.now();
  /* IMPORTARE AGGIUNGE, NON SOSTITUISCE. Un file portato da un altro
     dispositivo è una copia parziale della stessa vita, non una vita
     diversa: sostituire vorrebbe dire buttare via tutto quello che c'è qui
     e che nel file non c'è. La copia di sicurezza qui sopra resta comunque,
     per chi voleva davvero ripartire da quel file: da Impostazioni →
     Backup si torna a com'era un istante fa. */
  var quanti = ricchezza(st);
  /* QUANTO DI QUESTO FILE NON ENTRERÀ, e perché va detto PRIMA di dire
     «fatto». «Azzera tutto» scrive l'istante in cui è stato chiesto, e la
     fusione taglia tutto quello che è più vecchio: serve, se no il cloud
     si rimangerebbe l'azzeramento alla prima sincronizzazione (vedi il
     commento lungo in `unisci`). Ma vuol dire che chi azzera e POI
     ripesca il suo backup si ritrova quasi niente — e finora l'app gli
     diceva «Dati importati (322 elementi)», che era il conto di quello
     che stava NEL FILE, non di quello che era entrato. Misurato: 322
     dichiarati, 91 arrivati, e nessuno lo diceva.
     Si contano le righe che il taglio prenderà, una per una. Non si guarda
     invece «quanto è cresciuto lo stato», che sarebbe zero anche
     reimportando un file che hai già — e gridare al lupo lì sarebbe il
     modo di non farsi più credere il giorno che il lupo c'è. */
  var taglio = Number((load() as unknown as Mappa)['azzerato']) || 0;
  var tagliati = 0;
  if (taglio && eMappa(st)) {
    var regoleImp = COME_UNIRE as unknown as Record<string, ModoFusione | undefined>;
    Object.keys(st).forEach(function (k) {
      if (regoleImp[k] !== 'elenco' || k === 'cancellati') return;
      var lista = (st as Mappa)[k];
      if (!Array.isArray(lista)) return;
      lista.forEach(function (r: unknown) { if (momentoRiga(r, 0) < taglio) tagliati++; });
    });
  }
  hydrate(st, false, undefined, undefined, 'file importato');
  eventoRegistro('import', { quanti: quanti, tagliati: tagliati });
  registra('dati', tagliati
    ? 'Dati importati da file (' + quanti + (quanti === 1 ? ' elemento; ' : ' elementi; ') + tagliati +
      ' precedenti all\u2019eliminazione dei dati non importati)'
    : 'Dati importati da file (' + (quanti === 1 ? '1 elemento, aggiunto' : quanti + ' elementi, aggiunti') + ' a quelli presenti)', true);
  mettiSenzaLapidi(senzaLapidi + 1);
  save();
  mettiSenzaLapidi(senzaLapidi - 1);
  return { ok: true, ricchezza: quanti, tagliati: tagliati };
}
