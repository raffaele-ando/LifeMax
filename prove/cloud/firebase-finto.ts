/* LA SINCRONIZZAZIONE, PROVATA SUL SERIO — CON UN FIREBASE FINTO.

   Nei registri dell'utente comparivano righe come:
     WebChannelConnection RPC 'Listen' stream 0x... transport errored
   Quel messaggio da solo è quasi sempre rumore — è Firestore che dice «il
   canale si è rotto» e se lo ripara da sé, cosa che succede a ogni cambio di
   cella e a ogni galleria. Ma guardando come l'app lo trattava è saltato fuori
   un guasto vero: la funzione degli errori di `onSnapshot` non è la notifica
   di un intoppo passeggero, è il certificato di morte dell'ascolto. Firestore
   non lo riattacca. Qui dentro faceva `console.warn` e basta, quindi al primo
   errore che arrivava fin lì il dispositivo diventava SORDO per tutta la
   sessione, in silenzio — e un dispositivo sordo si allontana dagli altri, che
   è la condizione da cui è nata la sparizione delle Scoperte.

   Come si prova una cosa così. Firebase qui non c'è e non deve esserci: una
   prova che dipende dalla rete non è una prova. Si mette in mezzo un Firebase
   FINTO — le tre librerie vengono intercettate e servite da noi — che sa fare
   tre cose: dire che c'è un utente, consegnare un documento, e ROMPERSI a
   comando. Da lì si guarda cosa fa l'app.

   E siccome il finto passa dalla stessa porta di quello vero, questa prova
   copre anche la cosa più importante: che un documento remoto più POVERO non
   cancelli quello che c'è qui. È il caso dell'utente, riprodotto per intero.

   LE COSE CHE CERCA
   1. all'accesso l'ascolto si attacca
   2. quando cade, l'app lo dice invece di tacere
   3. e si riattacca da sé, senza ricaricare la pagina
   4. l'attesa fra un tentativo e l'altro raddoppia (2, 4, 8) e riparte da
      capo solo quando arriva un dato davvero
   5. tornando sull'app (o tornando la rete) riprova subito
   6. un documento remoto più povero NON cancella niente
   7. e quello che arriva dall'altro dispositivo si aggiunge

   node prove/cloud/firebase-finto.ts        (CHROMIUM=/percorso/di/chrome se serve)  */
/* ALTRO DA SAPERE

   Da lì si guarda cosa fa l'app: che l'ascolto si attacchi, che quando cade lo DICA
   invece di tacere, che si riattacchi da sé senza ricaricare la pagina, che le attese
   raddoppino (2, 4, 8) e ripartano da capo solo quando arriva un dato davvero, e che un
   ritorno sull'app riprovi subito.

   Gli ultimi due controlli sono il caso dell'utente per intero, per la strada vera: un
   documento remoto più povero che NON cancella le scoperte, e le trenta azioni
   dell'altro dispositivo che arrivano lo stesso. Da oggi guarda anche la parte che
   l'utente vede: che un aggiornamento arrivato dall'altro dispositivo **compaia sullo
   schermo** senza ricaricare (uno che entra nei dati e non si vede non è arrivato: chi
   guarda ricarica la pagina, che è proprio la cosa che non deve servire), che MENTRE
   SCRIVI lo schermo non si rifaccia sotto le dita ma che quello arrivato compaia appena
   lasci il campo, e che un gesto isolato parta subito mentre otto gesti di fila restano
   una scrittura sola.

   Le due controprove: rimettendo l'ascolto che non si riattacca diventano rosse quattro
   righe; rimettendo il documento che sostituisce invece di unire, una riga sola e dice
   tutto — «le scoperte che stavano solo qui: 9 → 0». */
import { guai, ok } from '../comune/conto.ts';
import { servi } from '../comune/servi.ts';
import lancia from '../comune/lancia.ts';
const PORTA = 8831;

/* ---------- il Firebase finto ----------
   Tre moduli, gli stessi nomi di quelli veri, e una plancia di comando su
   `window.__fb` da cui la prova decide cosa succede. */
const FINTO_APP = `export function initializeApp() { return { finto: true }; }`;

const FINTO_AUTH = `
const B = (window.__fb = window.__fb || {});
B.utente = null; B.avvisa = null;
export function getAuth() { return { finto: true }; }
export function onAuthStateChanged(a, cb) { B.avvisa = cb; setTimeout(() => cb(B.utente), 0); return () => {}; }
export function GoogleAuthProvider() { this.setCustomParameters = () => {}; }
export const browserLocalPersistence = 'locale';
export function setPersistence() { return Promise.resolve(); }
export function signInWithPopup() { return Promise.resolve(); }
export function signInWithRedirect() { return Promise.resolve(); }
export function getRedirectResult() { return Promise.resolve(null); }
export function signOut() { B.utente = null; if (B.avvisa) B.avvisa(null); return Promise.resolve(); }
/* la prova usa questo per «accedere» */
B.entra = function (uid) { B.utente = { uid: uid || 'prova-uid', email: 'prova@esempio.it', displayName: 'Prova' }; if (B.avvisa) B.avvisa(B.utente); };
`;

/* IL FIRESTORE FINTO SA FARE QUELLO CHE FA QUELLO VERO, IN PICCOLO.
   La sincronizzazione adesso divide i dati in pezzi (src/nuvola/documenti.ts) e
   ogni salvataggio è una transazione: qui dentro c'è un piccolo archivio in
   memoria (`B.tutto`, un documento per strada) con le transazioni, i lotti,
   l'ora del server e l'elenco di una collezione. Il documento principale
   resta `B.doc`, come prima, così la prova può ancora mettere lì un
   documento «di un altro dispositivo» — scritto nella forma vecchia, un JSON
   solo in `data`, che è anche quello che scrive una scheda con la versione
   vecchia dell'app. `B.testo()` ricompone quello che c'è nel cloud. */
const FINTO_FS = `
const B = (window.__fb = window.__fb || {});
B.doc = null;              /* il documento principale (users/uid) */
B.tutto = {};              /* tutti gli altri documenti, per strada */
B.copie = {};              /* le copie di sicurezza (backups/ e copie/) */
B.scritture = [];          /* tutto quello che l'app ha mandato sul documento principale */
B.attacchi = [];           /* quando l'ascolto è stato attaccato */
B.rompi = null;            /* chiamandola, l'ascolto cade */
B.consegna = null;         /* chiamandola, arriva un documento */
B.vivo = false;            /* c'è un ascolto attaccato in questo momento? */
const principale = (via) => via.split('/').length === 2 && via.indexOf('users/') === 0;
function ora(d) {
  if (!d || typeof d !== 'object') return d;
  const o = {};
  Object.keys(d).forEach((k) => { const v = d[k]; o[k] = (v && v.__oraServer) ? { toMillis: () => Date.now() } : v; });
  return o;
}
function scrivi(via, dati) {
  if (principale(via)) { B.doc = dati; B.scritture.push(dati); return; }
  B.tutto[via] = dati;
  const pz = via.split('/');
  if (pz.length === 4 && (pz[2] === 'backups' || pz[2] === 'copie')) B.copie[via] = dati;
}
function togli(via) { if (principale(via)) B.doc = null; else { delete B.tutto[via]; delete B.copie[via]; } }
function leggi(via) { return principale(via) ? B.doc : (B.tutto[via] || null); }
function foto(via) { const d = leggi(via); return { id: via.split('/').pop(), exists: () => !!d, data: () => d || undefined, metadata: { hasPendingWrites: false, fromCache: false } }; }
B.testo = function () {
  const d = B.doc || {};
  let t = typeof d.data === 'string' ? d.data : '';
  const p = d.pezzi || {};
  Object.keys(p).forEach((n) => {
    const v = p[n];
    for (let i = 0; i < v.n; i++) {
      const k = Object.keys(B.tutto).find((x) => x.endsWith('/pezzi/' + n + '~' + v.h + '~' + i));
      if (k) t += B.tutto[k].data;
    }
  });
  return t;
};
export function getFirestore() { return { finto: true }; }
export function initializeFirestore(a, opz) { B.opzioni = opz; return { finto: true }; }
export function doc(db) { return { via: [].slice.call(arguments, 1).join('/') }; }
export function collection(db) { return { via: [].slice.call(arguments, 1).join('/') }; }
export function serverTimestamp() { return { __oraServer: true }; }
export function getDoc(ref) { return Promise.resolve(foto(ref.via)); }
export function getDocs(coll) {
  const figli = Object.keys(B.tutto).filter((v) => v.startsWith(coll.via + '/') && v.slice(coll.via.length + 1).indexOf('/') < 0);
  return Promise.resolve({ size: figli.length, forEach: (f) => figli.forEach((v) => f(foto(v))) });
}
export function setDoc(ref, dati) { scrivi(ref.via, ora(dati)); return Promise.resolve(); }
export function deleteDoc(ref) { togli(ref.via); return Promise.resolve(); }
export function writeBatch() {
  const w = [];
  const b = { set: (r, d) => { w.push(() => scrivi(r.via, ora(d))); return b; }, delete: (r) => { w.push(() => togli(r.via)); return b; }, commit: () => { w.forEach((f) => f()); return Promise.resolve(); } };
  return b;
}
export async function runTransaction(db, f) {
  const w = [];
  const tx = { get: (r) => Promise.resolve(foto(r.via)), set: (r, d) => { w.push(() => scrivi(r.via, ora(d))); return tx; }, delete: (r) => { w.push(() => togli(r.via)); return tx; } };
  const esito = await f(tx);
  w.forEach((x) => x());
  return esito;
}
export function onSnapshot(ref, suDati, suErrore) {
  B.attacchi.push(Date.now());
  B.vivo = true;
  B.rompi = function (codice) { if (!B.vivo) return false; B.vivo = false; suErrore({ code: codice || 'unavailable', message: 'canale rotto apposta' }); return true; };
  B.consegna = function (d) { if (!B.vivo) return false; B.doc = d; suDati({ exists: () => true, data: () => d, metadata: { hasPendingWrites: false } }); return true; };
  return function () { B.vivo = false; };
}
`;

(async () => {
  const srv = await servi(PORTA);
  const b = await lancia();
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 } });
  /* le tre librerie di Firebase non arrivano dalla rete: le serviamo noi */
  await ctx.route('https://www.gstatic.com/firebasejs/**', (route) => {
    const u = route.request().url();
    const corpo = /firebase-app/.test(u) ? FINTO_APP : /firebase-auth/.test(u) ? FINTO_AUTH : FINTO_FS;
    route.fulfill({ status: 200, contentType: 'text/javascript', body: corpo });
  });
  const p = await ctx.newPage();
  const errori = [];
  p.on('pageerror', (e) => errori.push(String(e).split('\n')[0]));
  await p.goto('http://localhost:' + PORTA + '/index.html');
  await p.bringToFront();
  await p.waitForTimeout(900);

  const vivo = await p.evaluate(() => !!(window.LMCloud && window.LMCloud.available));
  ok('il cloud finto è entrato al posto di quello vero', vivo,
    vivo ? 'LMCloud.available' : 'l’app non ha caricato nemmeno il finto');

  /* ============ 0. col cloud disponibile e senza accesso, il Menu c’è ============
     È il solo momento in cui in pagina compare il tasto «Accedi con Google»,
     e quel tasto porta il marchio di Google, che è l'unico SVG dell'app con
     un attributo `style`. React lo vuole come oggetto: ricevendolo come
     stringa lanciava l'errore #62 e il foglio «Menu» si apriva VUOTO. In
     produzione succedeva a chiunque non avesse fatto l'accesso; nelle prove
     mai, perché il cloud non c'era. Questa è la prima cosa che si guarda,
     prima di entrare: dopo l'accesso il tasto non c'è più. */
  console.log('\nSENZA ACCESSO, IL MENU SI APRE E DICE COME ENTRARE');
  {
    await p.evaluate(() => { LM.seedDemo(); const s = LM.load(); s.profilo.nav = 'tutte'; LM.save(); location.hash = '#/oggi'; });
    await p.reload(); await p.waitForTimeout(900);
    await p.evaluate(() => { const x = document.querySelector('#nav-tab [data-menu]'); if (x) x.click(); });
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({
      voci: document.querySelectorAll('#sheet-corpo .menu-voce').length,
      accedi: !!document.querySelector('#sheet-corpo #menu-accedi'),
      marchio: !!document.querySelector('#sheet-corpo #menu-accedi svg')
    }));
    ok('il foglio ha dentro le sue voci', r.voci > 0, r.voci + ' voci');
    ok('e il tasto «Accedi con Google»', r.accedi);
    ok('col suo marchio disegnato', r.marchio);
    ok('senza un solo errore in pagina', errori.length === 0, errori.slice(0, 2).join(' | '));
    await p.evaluate(() => {
      const x = document.getElementById('sheet-chiudi') || document.getElementById('sheet-maniglia'); if (x) x.click();
      const s = LM.load(); s.profilo.nav = 'tre'; LM.save();
    });
    await p.waitForTimeout(500);
  }

  /* ============ 1. all’accesso l’ascolto si attacca ============ */
  console.log('\nALL’ACCESSO L’ASCOLTO SI ATTACCA');
  await p.evaluate(() => {
    LM.seedDemo();
    /* qualcosa che sta SOLO qui: è la roba che non deve sparire */
    LM.aggiungiLezione('scoperta che sta solo su questo dispositivo', 'si', {});
    window.__fb.entra('uid-prova');
  });
  await p.waitForTimeout(1200);
  {
    const r = await p.evaluate(() => ({
      attacchi: window.__fb.attacchi.length,
      ascolto: (window.LM_AUTH || {}).ascolto,
      opzioni: JSON.stringify(window.__fb.opzioni || null)
    }));
    ok('l’ascolto è attaccato una volta sola', r.attacchi === 1, r.attacchi + ' attacchi');
    ok('e l’app lo sa di essere in ascolto', r.ascolto === true, 'LM_AUTH.ascolto = ' + r.ascolto);
    ok('e Firestore è avviato col canale lungo dichiarato',
      /experimentalAutoDetectLongPolling/.test(r.opzioni), r.opzioni);
  }

  /* ============ 2-3. quando cade, lo dice e si riattacca ============ */
  console.log('\nQUANDO L’ASCOLTO CADE, LO DICE E SI RIATTACCA');
  await p.evaluate(() => { window.__fb.rompi('unavailable'); });
  await p.waitForTimeout(200);
  {
    const r = await p.evaluate(() => ({
      ascolto: (window.LM_AUTH || {}).ascolto,
      righe: (window.LMLog ? window.LMLog.righe() : []).filter((x) => /ascolto/.test(x.msg || '')).map((x) => x.liv + ': ' + x.msg)
    }));
    ok('l’app sa di essere diventata sorda', r.ascolto === false, 'LM_AUTH.ascolto = ' + r.ascolto);
    ok('e lo scrive nel Registro tecnico, non solo in una console',
      r.righe.some((x) => /^errore/.test(x)), r.righe.slice(-2).join(' | ') || 'niente nel registro');
  }
  /* la prima attesa è di due secondi */
  await p.waitForTimeout(2600);
  {
    const r = await p.evaluate(() => ({ attacchi: window.__fb.attacchi.length, ascolto: (window.LM_AUTH || {}).ascolto }));
    ok('si è riattaccato da sé, senza ricaricare la pagina', r.attacchi === 2,
      r.attacchi + ' attacchi in tutto');
    ok('e l’app lo sa di essere tornata a sentire', r.ascolto === true, 'LM_AUTH.ascolto = ' + r.ascolto);
  }

  /* ============ 4. l’attesa raddoppia ============ */
  console.log('\nL’ATTESA FRA UN TENTATIVO E L’ALTRO RADDOPPIA');
  {
    /* SI ROMPE TRE VOLTE DI FILA senza lasciargli ricevere niente in mezzo.
       È il punto: l'attesa deve ripartire da zero solo quando arriva un dato
       DAVVERO, non quando `onSnapshot` torna senza lamentarsi — quello vuol
       dire soltanto «ho registrato l'ascolto». Con la versione debole di
       questo controllo (che guardava solo la prima attesa) il difetto era
       verde: il giro restava attacco-errore-due-secondi per sempre, senza mai
       rallentare, che su dati mobili è un ottimo modo di finire la batteria.
       E si aspettano i FATTI, non l'orologio: la prima versione dormiva 2600
       millesimi sperando che in mezzo fosse successo qualcosa, e siccome le
       attese nel frattempo erano diventate più lunghe rompeva un ascolto già
       morto. Un no-op che sembrava un difetto dell'app. */
    const attese = await p.evaluate(() => {
      const B = window.__fb;
      const aspettaVivo = () => new Promise((fine) => {
        const t = setInterval(() => { if (B.vivo) { clearInterval(t); fine(true); } }, 80);
        setTimeout(() => { clearInterval(t); fine(false); }, 30000);
      });
      const leggiDa = (n) => (window.LMLog.righe() || []).slice(n)
        .map((x) => /riprovo a mettermi in ascolto fra (\d+)/.exec(x.msg || ''))
        .filter(Boolean).map((m) => +m[1]);
      return (async () => {
        await aspettaVivo();
        /* un dato ricevuto azzera il conto: si parte da una situazione pulita */
        B.consegna({ data: JSON.stringify(LM.snapshot()), updatedAt: Date.now() });
        await new Promise((r) => setTimeout(r, 100));
        const dalla = (window.LMLog.righe() || []).length;
        for (let i = 0; i < 3; i++) {
          await aspettaVivo();
          B.rompi('unavailable');
          await new Promise((r) => setTimeout(r, 120));
        }
        return leggiDa(dalla);
      })();
    });
    ok('le attese raddoppiano: 2, 4, 8 secondi',
      attese.length >= 3 && attese[0] === 2 && attese[1] === 4 && attese[2] === 8,
      JSON.stringify(attese));

    /* e appena arriva un dato vero, il conto riparte da capo */
    const dopoUnDato = await p.evaluate(() => {
      const B = window.__fb;
      const aspettaVivo = () => new Promise((fine) => {
        const t = setInterval(() => { if (B.vivo) { clearInterval(t); fine(true); } }, 80);
        setTimeout(() => { clearInterval(t); fine(false); }, 30000);
      });
      return (async () => {
        await aspettaVivo();
        B.consegna({ data: JSON.stringify(LM.snapshot()), updatedAt: Date.now() });
        await new Promise((r) => setTimeout(r, 100));
        const dalla = (window.LMLog.righe() || []).length;
        B.rompi('unavailable');
        await new Promise((r) => setTimeout(r, 200));
        return (window.LMLog.righe() || []).slice(dalla)
          .map((x) => /riprovo a mettermi in ascolto fra (\d+)/.exec(x.msg || ''))
          .filter(Boolean).map((m) => +m[1]);
      })();
    });
    ok('e dopo un dato ricevuto il conto riparte da due secondi',
      dopoUnDato.length === 1 && dopoUnDato[0] === 2, JSON.stringify(dopoUnDato));
  }

  /* ============ 5. tornando sull’app riprova subito ============ */
  console.log('\nTORNANDO SULL’APP RIPROVA SUBITO');
  {
    const r = await p.evaluate(() => {
      const B = window.__fb;
      const aspettaVivo = () => new Promise((fine) => {
        const t = setInterval(() => { if (B.vivo) { clearInterval(t); fine(true); } }, 80);
        setTimeout(() => { clearInterval(t); fine(false); }, 30000);
      });
      return (async () => {
        await aspettaVivo();
        B.rompi('unavailable');
        const quanti = B.attacchi.length;
        await new Promise((r2) => setTimeout(r2, 120));
        /* il ritorno sull'app: l'evento che il browser manda quando torni */
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise((r2) => setTimeout(r2, 250));
        return { prima: quanti, dopo: B.attacchi.length };
      })();
    });
    ok('un ritorno sull’app riattacca subito, senza aspettare il timer',
      r.dopo === r.prima + 1, 'attacchi ' + r.prima + ' → ' + r.dopo);
  }

  /* ============ 6-7. IL CASO VERO, per la strada vera ============ */
  console.log('\nUN DOCUMENTO REMOTO PIÙ POVERO NON CANCELLA NIENTE');
  {
    const r = await p.evaluate(async () => {
      /* scoperte vere, scritte qui (l'esempio entrando nell'account se ne va) */
      const st = LM.load();
      st.lezioni.push({ id: 'solo-qui-1', testo: 'SCOPERTA SOLO QUI', verso: 'si', forza: 'noto', creata: Date.now() });
      LM.save();
      const prima = LM.snapshot();
      const quante = prima.lezioni.length;
      /* l'altro dispositivo: nessuna scoperta, ma tante azioni e un
         salvataggio più recente. È la forma esatta del documento che ha
         cancellato le Scoperte dell'utente. */
      const altro = LM.statoVuoto();
      altro.updatedAt = Date.now() + 60000;
      altro.azioni = [];
      for (let i = 0; i < 30; i++) altro.azioni.push({ id: 'altro' + i, testo: 'azione dall’altro telefono ' + i, data: LM.todayKey(), creata: Date.now() });
      altro.lezioni = [];
      await new Promise((r2: any) => { const t = setInterval(() => { if (window.__fb.vivo) { clearInterval(t); r2(); } }, 80); setTimeout(() => { clearInterval(t); r2(); }, 30000); });
      window.__fb.consegna({ data: JSON.stringify(altro), updatedAt: altro.updatedAt });
      await new Promise((r2) => setTimeout(r2, 400));
      const dopo = LM.snapshot();
      return {
        lezioniPrima: quante,
        lezioniDopo: dopo.lezioni.length,
        arrivate: dopo.azioni.filter((a) => /altro telefono/.test(a.testo)).length
      };
    });
    ok('le scoperte che stavano solo qui ci sono ancora',
      r.lezioniDopo === r.lezioniPrima && r.lezioniPrima > 0,
      r.lezioniPrima + ' → ' + r.lezioniDopo);
    ok('e le trenta azioni dell’altro dispositivo sono arrivate', r.arrivate === 30,
      r.arrivate + ' azioni arrivate');
  }

  /* ============================================================
     IN TEMPO REALE VUOL DIRE SULLO SCHERMO, NON NEI DATI
     Un aggiornamento che arriva, entra nello stato e non compare non è
     arrivato: chi guarda vede la schermata di prima e ricarica la pagina,
     che è proprio la cosa che non deve servire.
     ============================================================ */
  console.log('\nQUELLO CHE ARRIVA SI VEDE, SENZA RICARICARE');
  {
    /* «Da fare» è un elenco vero, che mostra tutte le righe: «Da sistemare»
       ne fa vedere una per volta, e provarci misurava la schermata sbagliata */
    await p.evaluate(() => { location.hash = '#/inbox'; });
    await p.waitForTimeout(800);
    await p.evaluate(() => {
      const b = [...document.querySelectorAll('.segmenti button')].find((x) => /da fare/i.test(x.textContent));
      if (b) b.click();
    });
    await p.waitForTimeout(600);
    const prima = await p.evaluate(() => document.body.innerText.indexOf('venuta da un altro telefono') >= 0);
    const r = await p.evaluate(async () => {
      const mio = LM.snapshot();
      const altro = JSON.parse(JSON.stringify(mio));
      altro.updatedAt = Date.now() + 5000;
      altro.backlog = (altro.backlog || []).concat([{ id: 'remota-1', testo: 'venuta da un altro telefono', areaId: 'altro', creata: Date.now() }]);
      window.__fb.consegna({ data: JSON.stringify(altro), updatedAt: altro.updatedAt });
      await new Promise((r2) => setTimeout(r2, 700));
      return {
        neiDati: LM.snapshot().backlog.some((x) => x.id === 'remota-1'),
        sulloSchermo: document.body.innerText.indexOf('venuta da un altro telefono') >= 0
      };
    });
    ok('prima non c\u2019era (se no la prova \u00e8 muta)', prima === false, '');
    ok('la riga arrivata entra nei dati', r.neiDati);
    ok('e si vede sullo schermo senza ricaricare niente', r.sulloSchermo);
  }

  console.log('\nMENTRE SCRIVI NON SI RIDISEGNA, MA NON SI DIMENTICA');
  {
    const r = await p.evaluate(async () => {
      const campo = [...document.querySelectorAll('#vista input, #vista textarea')]
        .find((x) => !x.hidden && x.type !== 'checkbox' && x.type !== 'radio' && x.offsetWidth > 40);
      if (!campo) return { saltata: true };
      campo.focus();
      const mio = LM.snapshot();
      const altro = JSON.parse(JSON.stringify(mio));
      altro.updatedAt = Date.now() + 9000;
      altro.backlog = (altro.backlog || []).concat([{ id: 'remota-2', testo: 'arrivata mentre scrivevo', areaId: 'altro', creata: Date.now() }]);
      window.__fb.consegna({ data: JSON.stringify(altro), updatedAt: altro.updatedAt });
      await new Promise((r2) => setTimeout(r2, 500));
      const durante = document.body.innerText.indexOf('arrivata mentre scrivevo') >= 0;
      campo.blur();
      await new Promise((r2) => setTimeout(r2, 700));
      const dopo = document.body.innerText.indexOf('arrivata mentre scrivevo') >= 0;
      return { durante: durante, dopo: dopo, neiDati: LM.snapshot().backlog.some((x) => x.id === 'remota-2') };
    });
    if (r.saltata) ok('c\u2019\u00e8 un campo su cui provare', false, 'nessun campo in pagina');
    else {
      ok('l\u2019aggiornamento \u00e8 comunque entrato nei dati', r.neiDati);
      ok('mentre il campo ha il fuoco lo schermo non si rif\u00e0 sotto le dita', r.durante === false);
      ok('ma appena lo lasci, quello che era arrivato compare', r.dopo === true);
    }
  }

  console.log('\nUN GESTO ISOLATO PARTE SUBITO');
  {
    const r = await p.evaluate(async () => {
      const quante = () => window.__fb.scritture.length;
      await new Promise((r2) => setTimeout(r2, 2500));   /* niente scritture da un po' */
      const a = quante();
      LM.cattura('una cosa sola');
      await new Promise((r2) => setTimeout(r2, 250));    /* meno del vecchio ritardo di 700ms */
      const b2 = quante();
      /* e adesso una raffica: deve raccoglierla in poche scritture */
      const c = quante();
      for (let i = 0; i < 8; i++) { LM.cattura('raffica ' + i); await new Promise((r3) => setTimeout(r3, 40)); }
      await new Promise((r2) => setTimeout(r2, 1400));
      return { subito: b2 - a, raffica: quante() - c };
    });
    ok('un gesto solo è già partito dopo 250ms', r.subito >= 1, r.subito + ' scritture');
    ok('e otto gesti di fila non fanno otto scritture', r.raffica <= 4, r.raffica + ' scritture per 8 gesti');
  }

  /* ============================================================
     I DATI DI ESEMPIO FINITI NELL'ACCOUNT, E LA VIA PER TOGLIERLI

     È successo davvero. Uno guarda l'app con i dati di esempio, poi fa
     l'accesso: la prima sincronizzazione UNISCE — apposta, per non perdere
     niente — e otto settimane di roba inventata entrano nell'account vero.
     Da lì non si tornava indietro in nessun modo: la fusione aggiunge,
     l'importazione da un file aggiunge, «riprendi una copia dal cloud»
     aggiunge, e l'unica cosa che sostituisce vale per le copie di questo
     dispositivo — che l'esempio ce l'avevano già dentro.
     Le due cose che questa prova pretende:
       · prima di unire, il documento vero viene messo da parte nel cloud;
       · e da quella copia si può tornare SOSTITUENDO, non unendo.
     ============================================================ */
  console.log('\nCON L’ESEMPIO, ENTRANDO CONTA SOLO L’ACCOUNT; «AZZERA TUTTO» NON CANCELLA IL CLOUD; USCENDO SI RESTA PULITI');
  /* Due guai veri, successi in fila. L'esempio entrava nell'account alla
     prima sincronizzazione e da lì su tutti i dispositivi; e per toglierlo si
     usava «Azzera tutto», il cui taglio — alla prima unione con l'account —
     cancellava anche tutti i dati veri del telefono. Adesso l'esempio porta la
     sua impronta e resta su questo dispositivo, e un azzeramento fatto PRIMA
     di collegarsi non taglia niente nel cloud. */
  {
    const r = await p.evaluate(async () => {
      window.__fb.utente = null; if (window.__fb.avvisa) window.__fb.avvisa(null);
      await new Promise((r2) => setTimeout(r2, 300));
      /* una sessione chiusa così, da sotto, l'app la DICE (è il problema 1
         della verifica del cloud): qui si chiude l'avviso e si va avanti */
      document.querySelectorAll('.avviso-ovl .avv-no').forEach((x) => x.click());
      await new Promise((r2) => setTimeout(r2, 300));
      localStorage.clear();
      /* il caso peggiore: questo dispositivo era GIÀ stato collegato a
         quell'account, e prima di rientrare si è caricato l'esempio */
      localStorage.setItem('lm-account-unito', 'uid-esempio');
      LM.seedDemo();
      const conImpronta = !!LM.load().esempio && LM.load().demo;
      LM.aggiungiAzione('SCRITTA DA ME SUL COMPUTER', 'altro', {});
      const vero = LM.statoVuoto();
      vero.updatedAt = Date.now() - 60000;
      vero.lezioni = [{ id: 'vera-1', testo: 'UNA COSA MIA DAVVERO', verso: 'si', forza: 'noto', creata: Date.now() - 90000 }];
      vero.azioni = [{ id: 'vera-2', testo: 'AZIONE MIA DAVVERO', data: LM.todayKey(), creata: Date.now() - 90000 }];
      window.__fb.copie = {};
      window.__fb.doc = { data: JSON.stringify(vero), updatedAt: vero.updatedAt };
      let domanda = false;
      window.__fb.entra('uid-esempio');
      for (let i = 0; i < 30; i++) {
        await new Promise((r2) => setTimeout(r2, 100));
        const t = document.querySelector('.avviso-ovl #avv-tit');
        if (t && /dati di esempio/i.test(t.textContent)) { domanda = true; document.querySelector('.avviso-ovl .avv-no').click(); break; }
      }
      await new Promise((r2) => setTimeout(r2, 1200));
      const qui = JSON.stringify(LM.snapshot());
      const nube = window.__fb.testo();
      const vie = Object.keys(window.__fb.copie);
      return {
        conImpronta: conImpronta, domanda: domanda,
        esempioQui: /Capitolo di Analisi II/.test(qui), esempioNube: /Capitolo di Analisi II/.test(nube),
        veroQui: /UNA COSA MIA DAVVERO/.test(qui) && /AZIONE MIA DAVVERO/.test(qui),
        veroNube: /UNA COSA MIA DAVVERO/.test(nube) && /AZIONE MIA DAVVERO/.test(nube),
        sopraEsempioNube: /SCRITTA DA ME SUL COMPUTER/.test(nube) || /SCRITTA DA ME SUL COMPUTER/.test(qui),
        inBackup: LM.listBackups().some((x) => x.motivo === 'prima-di-entrare-nell-account'),
        nome: LM.load().profilo.nome,
        copie: vie.length
      };
    });
    ok('i dati di esempio portano la loro impronta', r.conImpronta);
    ok('collegandosi non serve chiedere niente', !r.domanda);
    ok('l’esempio non va nel cloud', !r.esempioNube);
    ok('e qui sparisce, al posto dei dati veri dell’account', !r.esempioQui && r.veroQui);
    ok('i dati dell’account restano tutti, qui e nel cloud', r.veroNube);
    ok('niente di quello fatto dentro l’esempio entra nell’account', !r.sopraEsempioNube);
    ok('il profilo dell’esempio non prende il posto del tuo', r.nome !== 'Raffaele', r.nome);
    ok('l’esempio resta in un backup di questo dispositivo', r.inBackup);
    ok('prima di unire, il documento del cloud è messo da parte', r.copie === 1, r.copie + ' copie');

    const z = await p.evaluate(async () => {
      window.__fb.utente = null; if (window.__fb.avvisa) window.__fb.avvisa(null);
      await new Promise((r2) => setTimeout(r2, 300));
      /* una sessione chiusa così, da sotto, l'app la DICE (è il problema 1
         della verifica del cloud): qui si chiude l'avviso e si va avanti */
      document.querySelectorAll('.avviso-ovl .avv-no').forEach((x) => x.click());
      await new Promise((r2) => setTimeout(r2, 300));
      localStorage.clear();
      LM.seedDemo(); LM.reset(false);     /* «Azzera tutto» da soli, per togliere l'esempio */
      const azzerato = LM.load().cancellati.length === 0 && !LM.load().azzerato;
      const vero = LM.statoVuoto();
      vero.updatedAt = Date.now() - 86400000;
      vero.azioni = [{ id: 'tel-1', testo: 'DAL TELEFONO, DI IERI', data: LM.todayKey(), creata: Date.now() - 86400000 }];
      window.__fb.copie = {};
      window.__fb.doc = { data: JSON.stringify(vero), updatedAt: vero.updatedAt };
      window.__fb.entra('uid-azzera');
      await new Promise((r2) => setTimeout(r2, 1500));
      return { azzerato: azzerato, qui: /DAL TELEFONO, DI IERI/.test(JSON.stringify(LM.snapshot())), nube: /DAL TELEFONO, DI IERI/.test(window.__fb.testo()) };
    });
    ok('«Azzera tutto» fatto da soli non porta niente verso il cloud', z.azzerato);
    ok('ma collegandosi i dati del telefono arrivano qui', z.qui);
    ok('e restano nel cloud', z.nube);

    const t = await p.evaluate(async () => {
      window.__fb.utente = null; if (window.__fb.avvisa) window.__fb.avvisa(null);
      await new Promise((r2) => setTimeout(r2, 300));
      /* una sessione chiusa così, da sotto, l'app la DICE (è il problema 1
         della verifica del cloud): qui si chiude l'avviso e si va avanti */
      document.querySelectorAll('.avviso-ovl .avv-no').forEach((x) => x.click());
      await new Promise((r2) => setTimeout(r2, 300));
      localStorage.clear();
      LM.seedDemo(); LM.aggiungiAzione('MIA', 'altro', {});
      const n = LM.togliEsempio();
      const ora = JSON.stringify(LM.snapshot());
      /* si lascia l'account collegato: la prova dopo ha bisogno dell'ascolto */
      window.__fb.doc = { data: JSON.stringify(LM.snapshot()), updatedAt: Date.now() };
      window.__fb.entra('uid-dopo');
      await new Promise((r2) => setTimeout(r2, 1200));
      return { n: n, mia: /"MIA"/.test(ora), esempio: /Capitolo di Analisi II/.test(ora), backup: LM.listBackups().some((x) => x.motivo === 'prima-di-togliere-i-dati-di-esempio') };
    });
    ok('«Togli i dati di esempio» toglie l’esempio', t.n > 0 && !t.esempio, t.n + ' tolti');
    ok('e lascia quello che hai scritto tu', t.mia);
    ok('dopo un backup', t.backup);

    const u: any = await p.evaluate(async () => {
      LM.aggiungiAzione('DELL’ACCOUNT', 'altro', {});
      await new Promise((r2) => setTimeout(r2, 600));
      await window.LMCloud.signOut();
      await new Promise((r2) => setTimeout(r2, 300));
      const qui = JSON.stringify(LM.snapshot());
      const fuori: any = { pulito: !/DELL’ACCOUNT/.test(qui), legame: localStorage.getItem('lm-account-unito'), nube: /DELL’ACCOUNT/.test(window.__fb.testo()) };
      window.__fb.entra('uid-dopo');
      await new Promise((r2) => setTimeout(r2, 1200));
      fuori.torna = /DELL’ACCOUNT/.test(JSON.stringify(LM.snapshot()));
      return fuori;
    });
    ok('uscendo, sul dispositivo non restano i dati dell’account', u.pulito && !u.legame);
    ok('che restano nel cloud', u.nube);
    ok('e rientrando tornano', u.torna);

    const v = await p.evaluate(async () => {
      /* un account in cui l'esempio era già entrato, con le versioni di prima */
      await window.LMCloud.signOut();
      await new Promise((r2) => setTimeout(r2, 300));
      LM.seedDemo();
      const sporco = JSON.parse(JSON.stringify(LM.load()));
      sporco.updatedAt = Date.now(); sporco.esempio = null; sporco.demo = false; sporco.registro = [];
      sporco.azioni.push({ id: 'mia-x', testo: 'LA MIA', data: LM.todayKey(), creata: Date.now() },
        /* scritta da me, con lo stesso testo dell'esempio: è mia */
        { id: 'es-x', testo: 'Chiamare i nonni', data: '2026-01-02', creata: Date.now() });
      /* e in mezzo al diario inventato, una sera vera */
      sporco.reviewSera['2026-01-28'] = { vittoria: 'Ho fatto 1 ora di ofa!', blocco: 'Sono stato sul divano', ts: 1 };
      window.__sporco = sporco;
      window.__fb.doc = { data: JSON.stringify(sporco), updatedAt: sporco.updatedAt };
      window.__fb.entra('uid-sporco');
      let chiesto = false;
      for (let i = 0; i < 30; i++) {
        await new Promise((r2) => setTimeout(r2, 100));
        const t = document.querySelector('.avviso-ovl #avv-tit');
        if (t && /dati di esempio/i.test(t.textContent)) { chiesto = true; document.querySelector('.avviso-ovl .avv-si').click(); await new Promise((r2) => setTimeout(r2, 500)); document.querySelector('#es-rimuovi').click(); break; }
      }
      await new Promise((r2) => setTimeout(r2, 800));
      /* e poi un altro dispositivo rimanda la copia sporca */
      window.__fb.consegna({ data: JSON.stringify(Object.assign({}, window.__sporco, { updatedAt: Date.now() + 5000 })), updatedAt: Date.now() + 5000 });
      await new Promise((r2) => setTimeout(r2, 600));
      const qui = JSON.stringify(LM.snapshot());
      return { chiesto: chiesto, mia: /LA MIA/.test(qui) && /1 ora di ofa/.test(qui) && /"es-x"/.test(qui), esempio: /Capitolo di Analisi II|paralisi da scelta|appena mi siedo alla scrivania/.test(qui) };
    });
    ok('se nell’account c’è già l’esempio, all’accesso propone di toglierlo', v.chiesto);
    ok('toglie solo quello (anche il diario inventato), e un altro dispositivo non lo rimette', v.mia && !v.esempio, JSON.stringify(v));
  }

  /* ============================================================
     LA VIA D'USCITA NON SI FA SPEGNERE DA UN ALTRO DISPOSITIVO
     L'interruttore delle schermate nuove è la leva che si tira quando
     qualcosa si è rotto. Stava in `profilo`, che si sincronizza — e `profilo`
     si fonde prendendo quello del documento più recente: bastava che
     dall'altra parte arrivasse un `react: true` più nuovo e lo «spento» che
     avevi appena messo si riaccendeva da solo.
     ============================================================ */
  console.log('\nLO «SPENTO» DELLE SCHERMATE NUOVE RESTA SPENTO');
  {
    const r = await p.evaluate(async () => {
      /* lo si spegne come lo spegne un dito: scrivendo la chiave locale */
      localStorage.setItem('lifemax.schermate-nuove', 'no');
      const s = LM.load(); s.profilo.react = false; LM.save();
      const primaDi = !!(window.LM_APP && window.LM_APP.foglioReact('filtri'));

      /* e adesso arriva un altro dispositivo che ce l'ha acceso, più recente */
      const altro = JSON.parse(JSON.stringify(LM.snapshot()));
      altro.updatedAt = Date.now() + 120000;
      altro.profilo = Object.assign({}, altro.profilo, { react: true });
      await new Promise((r2: any) => { const t = setInterval(() => { if (window.__fb.vivo) { clearInterval(t); r2(); } }, 80); setTimeout(() => { clearInterval(t); r2(); }, 20000); });
      window.__fb.consegna({ data: JSON.stringify(altro), updatedAt: altro.updatedAt });
      await new Promise((r2) => setTimeout(r2, 700));

      return {
        primaDi: primaDi,
        profiloDice: LM.load().profilo.react,
        dopo: !!(window.LM_APP && window.LM_APP.foglioReact('filtri'))
      };
    });
    ok('spegnendolo, l’app usa davvero il codice di prima', r.primaDi === false);
    ok('l’altro dispositivo porta il suo «acceso» nel profilo', r.profiloDice === true,
      'ed è giusto: il profilo si sincronizza');
    ok('ma su QUESTO dispositivo resta spento', r.dopo === false,
      r.dopo ? 'si è riacceso da solo' : 'spento come l’avevi lasciato');
  }

  ok('nessun errore in pagina', errori.length === 0, errori.slice(0, 3).join(' | '));
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  await b.close(); srv.close(); process.exit(guai ? 1 : 0);
})();
