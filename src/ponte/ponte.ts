/* ============================================================
   IL PONTE COL SECOND BRAIN, NEI DUE SENSI.

   LifeMax è dove si agisce, il second brain dove si ricorda. Di qua vanno le
   attività (aperte e fatte) e l'archivio di tutto quello che hai fatto e
   scritto, perché di là l'AI lo analizzi (src/ponte/archivio.ts); di là arrivano le cose che hai chiesto all'AI,
   i progetti, e qualche proposta.

   SI DICE LA SITUAZIONE INTERA, NON «È SUCCESSO QUESTO». Un messaggio perso
   si rimette a posto col successivo, e ripeterlo non cambia niente. Il
   contratto e gli esempi stanno nella repo del second brain
   (app/cloudflare/ponte/); gli stessi esempi li prova prove/cloud/ponte.ts.

   CHI HA RAGIONE. Le attività si modificano qui. Una cosa chiesta all'AI
   entra da sola una volta; se poi di là cambia (un altro giorno, un altro
   testo) la riga si aggiorna SOLO se qui non l'hai più toccata. In ogni
   altro caso vince LifeMax, e il Diario lo dice. Cancellarla qui vuol dire
   non volerla: non ritorna. Per saperlo si tiene, per ogni richiesta, com'era
   quando è stata accolta (`profilo.ponte.accolte`).

   LE PROPOSTE non entrano mai da sole: stanno in un elenco a parte, fuori
   dai dati, finché non dici sì.

   COSA NON ESCE: impostazioni, registro, permessi dei calendari, e mai i dati
   di esempio.

   CHI NON È COLLEGATO non vede e non manda niente.
   ============================================================ */
import { LM } from '../dati/dati';
import { blocchi, compleanni, impronta, inPari } from './archivio';
import type { Blocco } from './archivio';
import { giorno, ora } from '../tipi/stato';
import type { Azione, Attivita, Accolta, Giorno, Ora, Stato } from '../tipi/stato';

export interface Progetto { slug: string; titolo: string; stato: string; passo: string; punto: string }
interface Chiesta { id: string; testo: string; giorno: string | null; ora: string | null; progetto: string | null }
export interface Proposta { id: string; testo: string; progetto: string | null }
/* `archiviati`: i blocchi dell'archivio che di là sono salvi. Un second brain
   che non sa cosa sono non lo manda, e si riproverà */
interface Risposta { versione: number; progetti: Progetto[]; chieste: Chiesta[]; proposte: Proposta[]; archiviati?: string[] }
interface Situazione {
  versione: 1; da: Giorno;
  aperte: { id: string; testo: string; area: string; progetto: string | null; giorno: Giorno | null; ora: Ora | null; scadenza: Giorno | null }[];
  fatte: { id: string; testo: string; area: string; progetto: string | null; giorno: Giorno }[];
  /* i blocchi cambiati, e i nomi di tutti: uno che manca dall'elenco non c'è più */
  archivio?: { tutti: string[]; blocchi: Blocco[] };
}

const GIORNI = 60;              /* quanto indietro si raccontano le cose fatte */
const OGNI_MS = 30000;          /* con l'app davanti */
const DOPO_MS = 3000;           /* dopo una modifica */
const CHIAVE = 'lifemax.ponte'; /* la copia di qui: progetti, proposte, a che punto si è */
const DOVE = 'lifemax.ponte.dove';
const MAX_INVIO = 700000;       /* la prima volta è tutta la storia: a pezzi */

/* ------------------------------------------------------- quello che si sa qui */
/* `per` è l'account a cui il server ha detto che può collegarlo */
interface Qui { uid: string; per: string; ultimo: number; inviata: string; progetti: Progetto[]; proposte: Proposta[]; archiviati: Record<string, string>; errore: string; ricollega: boolean }
const VUOTO: Qui = { uid: '', per: '', ultimo: 0, inviata: '', progetti: [], proposte: [], archiviati: {}, errore: '', ricollega: false };
let qui: Qui = (function () {
  try { return Object.assign({}, VUOTO, JSON.parse(localStorage.getItem(CHIAVE) || '{}') as Partial<Qui>); } catch { return Object.assign({}, VUOTO); }
})();
function ricorda(p: Partial<Qui>): void {
  qui = Object.assign({}, qui, p);
  try { localStorage.setItem(CHIAVE, JSON.stringify(qui)); } catch { /* vale per questa visita */ }
  window.dispatchEvent(new CustomEvent('lm:ponte'));
}
function utente(): string { const a = window.LM_AUTH; return a && a.user ? a.user.uid : ''; }
/* le cose di un altro account non si mostrano: si riparte da zero */
function mio(): boolean { const u = utente(); return !!u && qui.uid === u; }

export function collegato(): boolean { const p = LM.load().profilo.ponte; return !!p && p.collegato; }
export function disponibile(): boolean { const u = utente(); return (!!u && qui.per === u) || collegato(); }
export function situazioneQui(): { ultimo: number; errore: string; ricollega: boolean; accesso: boolean } {
  return { ultimo: mio() ? qui.ultimo : 0, errore: qui.errore, ricollega: qui.ricollega, accesso: !!utente() };
}
export function progetti(): Progetto[] { return collegato() && mio() ? qui.progetti : []; }
export function progetto(slug: string | null | undefined): Progetto | undefined { return slug ? progetti().find(function (p) { return p.slug === slug; }) : undefined; }
export function proposte(): Proposta[] {
  if (!collegato() || !mio()) return [];
  const a = accolte(LM.load());
  return qui.proposte.filter(function (p) { return !a[p.id]; });
}

/* ------------------------------------------------------------------ la rete */
class ErrorePonte extends Error { constructor(public tipo: string, m: string) { super(m); } }
async function chiama<T>(via: string, corpo: Record<string, unknown>): Promise<T> {
  const cloud = window.LMCloud;
  for (let giro = 0; ; giro++) {
    const t = cloud && cloud.gettone ? await cloud.gettone(giro > 0) : '';
    if (!t) throw new ErrorePonte('accesso', 'Accedi a LifeMax con Google.');
    let r: Response;
    try {
      r = await fetch('/api/calendari/project/' + via, { method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(Object.assign({}, corpo, { gettone: t })) });
    } catch { throw new ErrorePonte('rete', 'Connessione assente o servizio non disponibile. Riprova più tardi.'); }
    const j = await r.json().catch(function () { return {}; }) as T & { errore?: string };
    if (r.ok && !j.errore) return j;
    if (r.status === 401 && giro === 0) continue;
    const e = j.errore || '';
    if (e === 'revocato' || e === 'token') throw new ErrorePonte('revocato', 'Collegamento scaduto. Tocca «Ricollega».');
    if (e === 'permesso') throw new ErrorePonte('permesso', 'Il Project ID non è quello di questo second brain. Controllalo e riprova.');
    throw new ErrorePonte(e || 'altro', e === 'rete' || r.status >= 500 ? 'Il second brain non risponde. L’app riprova in automatico.' : 'Sincronizzazione non riuscita. Riprova.');
  }
}

/* ---------------------------------------------------------- LA SITUAZIONE DI QUI */
function vera(s: Stato): boolean { return !s.demo && !s.esempio; }
export function situazione(s: Stato, oggi: Giorno): Situazione {
  const da = LM.addDays(oggi, -GIORNI);
  const nome = function (id: string) { const a = s.aree.find(function (x) { return x.id === id; }); return (a ? a.nome : 'Altro').slice(0, 60); };
  /* un passo messo in agenda serve al progetto della sua attività */
  const prog = function (x: Azione): string | null {
    if (x.progetto) return x.progetto;
    const pd = x.passoDi, b = pd ? s.backlog.find(function (y) { return y.id === pd.b; }) : undefined;
    return (b && b.progetto) || null;
  };
  const pulito = function (t: string) { return t.replace(/\s+/g, ' ').trim().slice(0, 500) || 'Senza nome'; };
  const recente = LM.addDays(oggi, -14);
  return {
    versione: 1, da: da,
    aperte: s.azioni.filter(function (x) { return !x.done && !x.mancata && x.data >= recente; }).map(function (x) {
      return { id: x.id, testo: pulito(x.testo), area: nome(x.areaId), progetto: prog(x), giorno: x.data as Giorno | null, ora: x.ora || null, scadenza: null as Giorno | null };
    }).concat(s.backlog.filter(function (b) { return !b.done && !b.mancata; }).map(function (b) {
      return { id: b.id, testo: pulito(b.testo), area: nome(b.areaId), progetto: b.progetto || null, giorno: null, ora: null, scadenza: b.scadenza || null };
    })).slice(0, 2000),
    fatte: s.azioni.filter(function (x) { return x.done && x.data >= da && x.data <= oggi; }).map(function (x) {
      return { id: x.id, testo: pulito(x.testo), area: nome(x.areaId), progetto: prog(x), giorno: x.data };
    }).slice(0, 5000)
  };
}

/* ------------------------------------------------------- LE COSE CHIESTE DI LÀ */
/* la stessa richiesta dà la stessa riga su ogni dispositivo: due telefoni che
   la ricevono insieme non ne fanno due */
export function idRiga(id: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < id.length; i++) { const c = id.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'sb' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const firmaDi = function (c: Chiesta): string { return JSON.stringify([c.testo, c.giorno, c.ora, c.progetto]); };
const firmaRiga = function (x: Azione | Attivita): string {
  const a = x as Partial<Azione & Attivita>;
  return JSON.stringify([a.testo, a.data || null, a.ora || null, a.scadenza || null, a.progetto || null]);
};
function accolte(s: Stato): Record<string, Accolta> { return (s.profilo.ponte && s.profilo.ponte.accolte) || {}; }
function segna(s: Stato, id: string, a: Accolta): void {
  const p = s.profilo.ponte || (s.profilo.ponte = { collegato: true });
  (p.accolte || (p.accolte = {}))[id] = a;
}
function areaPer(s: Stato, slug: string | null): string {
  /* l'area dell'ultima attività dello stesso progetto; se no quella scelta per le cose nuove */
  const c = slug ? s.azioni.slice().reverse().find(function (x) { return x.progetto === slug; }) || s.backlog.find(function (x) { return x.progetto === slug; }) : undefined;
  const id = c ? c.areaId : (s.profilo.areaNuova || '');
  return s.aree.some(function (x) { return x.id === id; }) ? id : 'altro';
}

/* Torna quante cose sono cambiate qui. */
export function accogli(chieste: Chiesta[], oggi: Giorno): number {
  const s = LM.load();
  let n = 0;
  chieste.forEach(function (c) {
    const gia = accolte(s)[c.id], f = firmaDi(c), id = idRiga(c.id);
    if (gia && gia.f === f) return;
    const az = s.azioni.find(function (x) { return x.id === id; }), bk = s.backlog.find(function (x) { return x.id === id; });
    const riga = az || bk;
    if (!gia && riga) { segna(s, c.id, { f: f, l: firmaRiga(riga) }); n++; return; } /* arrivata da un altro dispositivo */
    /* cancellata da un altro dispositivo, che non ha ancora raccontato a questo di averla accolta */
    if (!gia && s.cancellati.some(function (l) { return l && !l.vivo && l.chiave === 'i' + id; })) { segna(s, c.id, { f: f, no: true }); n++; return; }
    /* una cosa per un giorno già passato si fa oggi: ieri non si può più */
    const quando = c.giorno ? giorno(c.giorno < oggi ? oggi : c.giorno) : null;
    if (!gia) {
      const base = { id: id, areaId: areaPer(s, c.progetto), testo: c.testo, creata: Date.now(), progetto: c.progetto };
      const nuova: Azione | Attivita = quando
        ? Object.assign({ ifThen: '', mit: false, done: false, data: quando, doneAt: null, ora: c.ora ? ora(c.ora) : null, durata: null, passoDi: null, aggiornata: Date.now() }, base)
        : Object.assign({ scadenza: null, steps: [] }, base);
      if (quando) s.azioni.push(nuova as Azione); else s.backlog.unshift(nuova as Attivita);
      segna(s, c.id, { f: f, l: firmaRiga(nuova) });
      LM.registra('ponte', 'Dal second brain: «' + c.testo + '»' + (quando ? ' per ' + (quando === oggi ? 'oggi' : 'il ' + LM.fmtShort(quando)) : ''), true);
      n++;
      return;
    }
    /* cambiata di là: si segue solo se qui è rimasta com'era arrivata */
    if (riga && !(az && az.done) && firmaRiga(riga) === gia.l) {
      if (az) { az.testo = c.testo; az.data = quando || az.data; az.ora = c.ora ? ora(c.ora) : null; az.progetto = c.progetto; az.aggiornata = Date.now(); }
      else if (bk) { bk.testo = c.testo; bk.scadenza = quando; bk.progetto = c.progetto; }
      segna(s, c.id, { f: f, l: firmaRiga(riga) });
      LM.registra('ponte', 'Il second brain ha aggiornato «' + c.testo + '»', false);
    } else {
      segna(s, c.id, gia.l ? { f: f, l: gia.l } : { f: f });
      if (riga && !(az && az.done)) LM.registra('ponte', '«' + riga.testo + '» è cambiata sia in LifeMax sia nel second brain. Resta la versione di LifeMax.', true);
    }
    n++;
  });
  if (n) { LM.save(); }
  return n;
}

export function rispondi(p: Proposta, si: boolean): void {
  const s = LM.load();
  if (si) {
    const id = idRiga(p.id);
    if (!s.backlog.some(function (x) { return x.id === id; })) s.backlog.unshift({ id: id, testo: p.testo, areaId: areaPer(s, p.progetto), creata: Date.now(), progetto: p.progetto });
    LM.registra('ponte', 'Accettata una proposta del second brain: «' + p.testo + '»', false);
  }
  segna(s, p.id, si ? { f: '' } : { f: '', no: true });
  LM.save();
}

/* ------------------------------------------------------------------- IL GIRO */
let inCorso: Promise<void> | null = null, ancora = false, applicando = false;
export function scambia(): Promise<void> {
  if (inCorso) { ancora = true; return inCorso; }
  inCorso = unGiro().finally(function () { inCorso = null; if (ancora) { ancora = false; void scambia(); } });
  return inCorso;
}
async function unGiro(): Promise<void> {
  const uid = utente();
  if (!collegato() || !uid || !vera(LM.load())) return;
  if (qui.uid !== uid) ricorda({ uid: uid, inviata: '', progetti: [], proposte: [], archiviati: {}, ultimo: 0, errore: '', ricollega: false });
  const oggi = LM.todayKey();
  const sit = situazione(LM.load(), oggi), testo = JSON.stringify(sit);
  /* l'archivio: solo i blocchi cambiati dall'ultima volta, e solo se questo
     dispositivo è in pari col cloud */
  const tutti = inPari() ? blocchi(LM.load()) : [], impronte: Record<string, string> = {}, feste = tutti.length ? compleanni() : null;
  if (feste) tutti.push(feste);
  else if (qui.archiviati['compleanni']) impronte['compleanni'] = qui.archiviati['compleanni'];
  let peso = 0, resto = false;
  const daMandare = tutti.filter(function (b) {
    impronte[b.blocco] = impronta(b);
    if (qui.archiviati[b.blocco] === impronte[b.blocco]) return false;
    const p = JSON.stringify(b).length;
    if (peso && peso + p > MAX_INVIO) { resto = true; return false; }
    peso += p; return true;
  });
  const tolti = tutti.length > 0 && Object.keys(qui.archiviati).some(function (b) { return !(b in impronte); });
  if (daMandare.length || tolti) sit.archivio = { tutti: tutti.map(function (b) { return b.blocco; }), blocchi: daMandare };
  try {
    const r = await chiama<Risposta>('ponte', { situazione: testo === qui.inviata && !sit.archivio ? null : sit });
    if (r.versione !== 1) throw new ErrorePonte('versione', 'Il second brain richiede una versione più recente di LifeMax. Ricarica la pagina.');
    if (utente() !== uid || !collegato()) return;
    applicando = true;
    const n = accogli(r.chieste, oggi);
    applicando = false;
    const salvi: Record<string, string> = {};
    Object.keys(qui.archiviati).forEach(function (b) { if (!tutti.length || b in impronte) salvi[b] = qui.archiviati[b] as string; });
    if (sit.archivio) (r.archiviati || []).forEach(function (b) { if (impronte[b]) salvi[b] = impronte[b] as string; });
    if (resto && r.archiviati && r.archiviati.length) ancora = true;
    ricorda({ archiviati: salvi, inviata: testo, progetti: r.progetti, proposte: r.proposte, ultimo: Date.now(), errore: '', ricollega: false });
    if (n) ancora = true; /* le righe nuove si raccontano subito di là */
  } catch (e) {
    applicando = false;
    const p = e instanceof ErrorePonte ? e : new ErrorePonte('altro', 'Sincronizzazione non riuscita. Riprova.');
    ricorda({ errore: p.message, ricollega: p.tipo === 'revocato' });
  }
}

/* --------------------------------------------------------------- COLLEGARSI */
export async function collega(): Promise<void> {
  ricorda({ errore: '' });
  try {
    const j = await chiama<{ url?: string }>('inizia', { ritorno: location.origin + location.pathname.replace(/index\.html$/, '') });
    if (!j.url) throw new ErrorePonte('altro', 'Collegamento non riuscito. Riprova.');
    try { localStorage.setItem(DOVE, location.hash || '#/profilo'); } catch { /* si torna al profilo */ }
    location.assign(j.url);
  } catch (e) { ricorda({ errore: e instanceof Error ? e.message : 'Collegamento non riuscito. Riprova.' }); }
}
export async function scollega(): Promise<void> {
  const s = LM.load();
  if (s.profilo.ponte) { s.profilo.ponte.collegato = false; LM.save(); }
  ricorda({ progetti: [], proposte: [], archiviati: {}, inviata: '', ultimo: 0, errore: '', ricollega: false });
  try { await chiama('scollega', {}); } catch { /* di qua è già spento */ }
}
const ESITI: Record<string, string> = {
  negato: 'Permesso non concesso. Riprova e consenti l’accesso.', scaduto: 'Collegamento scaduto. Riprova.',
  'altro-browser': 'Collegamento bloccato per sicurezza. La richiesta viene da un altro dispositivo o account.'
};

let avviato = false;
export function avviaPonte(apri: () => void): void {
  if (avviato || /\.github\.io$/.test(location.hostname)) return;
  avviato = true;
  const q = new URLSearchParams(location.search), esito = q.get('lmcal') === 'project' ? q.get('esito') || 'errore' : '';
  if (esito) {
    let h = '#/profilo';
    try { h = localStorage.getItem(DOVE) || h; localStorage.removeItem(DOVE); } catch { /* il profilo */ }
    try { history.replaceState(null, '', location.pathname + h); } catch { /* resta: non fa danni */ }
  }
  void fetch('/api/calendari/stato', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j: { servizio?: Record<string, boolean> }) {
    if (!j.servizio || !j.servizio['project']) { if (qui.per) ricorda({ per: '' }); return; }
    let chiesto = '';
    const chiedi = function () {
      const u = utente();
      if (!u || u === chiesto) return;
      chiesto = u;
      chiama<{ posso?: boolean }>('posso', {}).then(function (r) { ricorda({ per: r.posso ? u : '' }); }).catch(function () { chiesto = ''; });
    };
    window.addEventListener('lm:auth', chiedi);
    chiedi();
  }).catch(function () { /* resta quello che si sapeva */ });

  const conAccesso = function (fai: () => void) {
    if (utente()) { fai(); return; }
    const su = function () { if (utente()) { window.removeEventListener('lm:auth', su); fai(); } };
    window.addEventListener('lm:auth', su);
  };
  if (esito) conAccesso(function () {
    void (async function () {
      let ok = false, perche = ESITI[esito] || 'Collegamento al second brain non completato. Riprova.';
      if (esito === 'da-confermare') {
        try { ok = !!(await chiama<{ ok?: boolean }>('conferma', {})).ok; }
        catch (e) { if (e instanceof ErrorePonte) perche = ESITI[e.tipo] || e.message; }
      }
      if (ok) { const s = LM.load(); s.profilo.ponte = Object.assign({}, s.profilo.ponte, { collegato: true }); LM.save(); ricorda({ errore: '', ricollega: false, inviata: '' }); await scambia(); }
      else ricorda({ errore: perche });
      apri();
    })();
  });

  let attesa: ReturnType<typeof setTimeout> | null = null;
  document.addEventListener('lm:change', function () {
    if (applicando || !collegato()) return;
    if (attesa) clearTimeout(attesa);
    attesa = setTimeout(function () { attesa = null; void scambia(); }, DOPO_MS);
  });
  const davanti = function () { if (document.visibilityState === 'visible') void scambia(); };
  document.addEventListener('visibilitychange', davanti);
  window.addEventListener('online', davanti);
  setInterval(davanti, OGNI_MS);
  setTimeout(function () { conAccesso(function () { void scambia(); }); }, 1500);
}
