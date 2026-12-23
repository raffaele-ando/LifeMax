/* IL PONTE COL SECOND BRAIN — l'app vera, il Worker vero, un Project ID e un
   second brain finti. Il second brain finto controlla la forma di quello che
   riceve; quello vero prova gli stessi esempi (comune/ponte-esempi.json).

   LE COSE CHE CERCA
    1. chi non è collegato non vede niente e non manda niente
    2. il collegamento passa dal server, e nel browser non resta nessun permesso
    3. le cose chieste entrano nel giorno giusto, una volta sola, su due dispositivi
    4. quello che va di là: attività sì, umore, note ed esempi no
    5. chi ha ragione: di là cambia e qui no → si segue; cambiata qui → vince qui;
       cancellata qui → non torna
    6. le proposte aspettano un sì
    7. il permesso scade e si rinnova; ritirato → «Ricollega»; scollegare lo ritira
    8. un collegamento cominciato da un altro non diventa mio
    9. la giornata, le lezioni, i compleanni, chi non senti, il diario di là
   10. ad app chiusa le cose nuove arrivano come notifica, una volta sola

   node prove/ponte.js     (CHROMIUM=/percorso/di/chrome se serve)  */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const RADICE = require('./comune/dove').SERVITO;
const { mondo } = require('./comune/sentinella-finta');
const ESEMPI = require('./comune/ponte-esempi.json');
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const PORTA = 8873, SITO = 'http://localhost:' + PORTA, UID = 'utente-prova', FOTO = process.env.FOTO || '';
let guai = 0;
const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (!c && d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const copia = (x) => JSON.parse(JSON.stringify(x));

/* il Firebase finto: c'è già un utente, e il suo gettone lo firma la prova */
const FINTO_APP = 'export function initializeApp() { return { finto: true }; }';
const FINTO_AUTH = `
const B = (window.__fb = window.__fb || {});
B.utente = { uid: window.__uid || '${UID}', email: 'prova@esempio.it', displayName: 'Prova', photoURL: null,
  getIdToken: function () { return window.__gettone(); } };
export function getAuth() { return { finto: true }; }
export function onAuthStateChanged(a, cb) { setTimeout(() => cb(B.utente), 0); return () => {}; }
export function GoogleAuthProvider() { this.setCustomParameters = () => {}; }
export const browserLocalPersistence = 'locale';
export function setPersistence() { return Promise.resolve(); }
export function signInWithPopup() { return Promise.resolve(); }
export function signInWithRedirect() { return Promise.resolve(); }
export function getRedirectResult() { return Promise.resolve(null); }
export function signOut() { return Promise.resolve(); }`;
const FINTO_FS = `
const B = (window.__fb = window.__fb || {});
export function getFirestore() { return { finto: true }; }
export function initializeFirestore() { return { finto: true }; }
export function doc() { return { via: [].slice.call(arguments, 1).join('/') }; }
export function collection() { return { via: [].slice.call(arguments, 1).join('/') }; }
export function getDoc() { return Promise.resolve({ exists: () => false, data: () => null, id: 'x' }); }
export function getDocs() { return Promise.resolve({ forEach: () => {} }); }
export function setDoc() { return Promise.resolve(); }
export function onSnapshot() { return function () {}; }
/* quello che serve alla sincronizzazione divisa in pezzi (src/nuvola/):
   qui il cloud non conta, risponde e basta */
export function serverTimestamp() { return {}; }
export function deleteDoc() { return Promise.resolve(); }
export function writeBatch() { const b = { set() { return b; }, delete() { return b; }, commit: () => Promise.resolve() }; return b; }
export async function runTransaction(db, f) { const tx = { get: () => Promise.resolve({ exists: () => false, data: () => undefined, id: 'x' }), set() { return tx; }, delete() { return tx; } }; return f(tx); }`;


const giorno = /^\d{4}-\d{2}-\d{2}$/;
/* le stesse regole di app/cloudflare/ponte/contratto.ts */
function formaGiusta(s) {
  const una = (x, chiavi) => Object.keys(x).sort().join() === chiavi && x.testo && x.testo.length <= 500 && (x.progetto === null || /^[\w.-]{1,120}$/.test(x.progetto));
  const chiavi = (l, c) => Array.isArray(l) && l.every((x) => Object.keys(x).sort().join() === c);
  if (!chiavi(s.giornate, 'bene,giorno,mattina,minuti,ostacolo') || !chiavi(s.settimane, 'blocchi,giorno,imparato,prossima,vittorie') || !chiavi(s.lezioni, 'area,forza,id,testo,verso') || !chiavi(s.esperimenti, 'fine,finito,id,inizio,intervento,nome')) return false;
  return s.versione === 1 && giorno.test(s.da) && s.aperte.every((a) => una(a, 'area,giorno,id,ora,progetto,scadenza,testo') && (a.giorno === null || giorno.test(a.giorno))) &&
    s.fatte.every((f) => una(f, 'area,giorno,id,progetto,testo') && giorno.test(f.giorno));
}

(async () => {
  /* il postino vero, con una memoria finta al posto di KV */
  const { pathToFileURL } = require('url'); const POSTINO = await import(pathToFileURL(path.join(RADICE, 'postino/worker.js')).href), { dovute } = await import(pathToFileURL(path.join(RADICE, 'postino/piano.js')).href);
  const KV = new Map(), POSTA = { VAPID_PUBBLICA: 'BPubblicaFinta', VAPID_PRIVATA: 'x', PROMEMORIA: { get: async (k) => KV.get(k) || null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
  const B = { dice: copia(ESEMPI.per_lifemax), ricevute: [], chiamate: 0, storte: 0, rifiuta: '' };
  const W = await mondo({ indirizzo: SITO, ritorni: SITO + '/', origini: SITO, env: { PROJECT_ID_CLIENT: 'app-finta', PROJECT_ID_SEGRETO: 'segreto-project-finto', PONTE_PER: 'altra@prova.it, Mia@Prova.it', POSTINO_URL: 'https://postino.finto', POSTINO: { fetch: (q) => POSTINO.default.fetch(q, POSTA) },
    SECOND_BRAIN: { async scambia(at, corpo) {
      B.chiamate++;
      if (!W.P.vivi.has(at)) return { errore: 'token' };
      if (B.rifiuta) return { errore: B.rifiuta };
      if (corpo.situazione) { if (!formaGiusta(corpo.situazione)) { B.storte++; return { errore: 'formato' }; } B.ricevute.push(corpo.situazione); }
      return copia(B.dice);
    } } } });
  const { P, worker, gettone, env } = W;
  const srv = http.createServer(async (q, r) => {
    if (q.url.indexOf('/api/') === 0) {
      const pezzi = []; for await (const c of q) pezzi.push(c);
      const h = new Headers(); Object.keys(q.headers).forEach((k) => { const v = q.headers[k]; if (typeof v === 'string') h.set(k, v); });
      const risp = await worker.fetch(new Request(SITO + q.url, { method: q.method, headers: h, body: q.method === 'GET' ? undefined : Buffer.concat(pezzi) }), env, { waitUntil() {} });
      const testa = {}; risp.headers.forEach((v, k) => { if (k !== 'set-cookie') testa[k] = v; });
      const bis = risp.headers.getSetCookie(); if (bis.length) testa['set-cookie'] = bis;
      if (testa.location && testa.location.indexOf('https://id.theproject.world/') === 0) { B.chiesto = new URL(testa.location); testa.location = W.consenso(testa.location, { nega: B.nega }).url; }
      r.writeHead(risp.status, testa); r.end(Buffer.from(await risp.arrayBuffer())); return;
    }
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    fs.readFile(path.join(RADICE, p), (e, d) => { if (e) { r.statusCode = 404; r.end('x'); return; } r.setHeader('Content-Type', T[path.extname(p)] || 'application/octet-stream'); r.end(d); });
  });
  await new Promise((r) => srv.listen(PORTA, r));
  const b = await require('./comune/lancia')();
  const errori = [];
  async function dispositivo(uid, persona) {
    persona = persona || { email: 'mia@prova.it', email_verified: true };
    const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Europe/Rome', locale: 'it-IT', deviceScaleFactor: FOTO ? 2 : 1 });
    await ctx.route('https://www.gstatic.com/firebasejs/**', (route) => { const u = route.request().url(); route.fulfill({ status: 200, contentType: 'text/javascript', body: /firebase-app/.test(u) ? FINTO_APP : /firebase-auth/.test(u) ? FINTO_AUTH : FINTO_FS }); });
    await ctx.exposeFunction('__gettone', () => gettone(uid, { corpo: persona }));
    await ctx.addInitScript((u) => { window.__uid = u; }, uid);
    const p = await ctx.newPage(); p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errori.push(String(e).split('\n')[0]));
    await p.goto(SITO + '/index.html'); await p.waitForTimeout(700);
    await p.evaluate(() => { const s = LM.load(); s.onboarded = true; s.demo = false; s.esempio = null; s.azioni = []; s.backlog = []; s.inbox = [{ id: 'n1', testo: 'CANARINO nota', creata: Date.now() }]; LM.save(); });
    await p.reload(); await p.waitForTimeout(1900);
    return p;
  }
  const pannello = async (p) => { await p.evaluate(() => { const x = document.querySelector('.sheet-chiudi, [data-chiudi]'); if (x) x.click(); location.hash = '#/oggi'; }); await p.waitForTimeout(250); await p.evaluate(() => { location.hash = '#/profilo'; }); await p.waitForTimeout(450); await p.evaluate(() => { const r = document.getElementById('imp-second-brain'); if (r) r.click(); }); await p.waitForTimeout(500); };
  const collega = async (p) => { await pannello(p); await Promise.all([p.waitForNavigation({ url: /lmcal=project/ }).catch(() => null), p.click('#sb-collega').catch(async (e) => { console.log('coperto da:', await p.evaluate(() => (document.querySelector('.avviso-ovl') || {}).textContent)); throw e; })]); await p.waitForTimeout(2300); };
  const giro = (p) => p.evaluate(async () => { document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 700)); });
  const righe = (p) => p.evaluate(() => { const s = LM.load(); return { az: s.azioni.map((a) => ({ id: a.id, testo: a.testo, data: a.data, ora: a.ora, progetto: a.progetto || null })), bk: s.backlog.map((x) => ({ id: x.id, testo: x.testo, progetto: x.progetto || null })) }; });
  const sb = (l) => l.filter((x) => x.id.indexOf('sb') === 0);
  const scatta = async (p, n) => { if (FOTO) await p.screenshot({ path: path.join(FOTO, n + '.png') }); };

  let p = await dispositivo(UID);
  const oggi = await p.evaluate(() => LM.todayKey());
  const piu = (n) => { const d = new Date(oggi + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  B.dice.chieste[0].giorno = piu(3);
  B.dice.compleanni = []; B.dice.contatti = []; B.dice.diario = []; /* arrivano nella parte 9 */

  console.log('\n1. CHI NON È COLLEGATO');
  await giro(p); ok('non manda niente', B.chiamate === 0, B.chiamate);
  await pannello(p); await scatta(p, '1_da_collegare');
  ok('vede solo l’invito, nel Profilo', await p.$eval('#sb-stato', (e) => /Da collegare/.test(e.textContent)));

  for (const [nome, chi] of [['un altro utente di LifeMax', { email: 'altri@prova.it', email_verified: true }], ['chi dice la mia email ma non è verificata', { email: 'mia@prova.it', email_verified: false }]]) {
    const x = await dispositivo('estraneo', chi); await pannello(x);
    ok(nome + ' non vede la voce', !(await x.$('#imp-second-brain')) && !(await x.$('#sb-stato')));
    ok('…e il server gli dice di no', await x.evaluate(async () => (await fetch('/api/calendari/project/inizia', { method: 'POST', body: JSON.stringify({ gettone: await window.__gettone(), ritorno: location.origin + '/' }) })).status) === 409);
    await x.context().close();
  }
  console.log('\n2. IL COLLEGAMENTO');
  B.nega = true; await collega(p); ok('«Annulla» su Project ID lo si dice, e non si collega', await p.evaluate(() => /Non hai dato/.test((document.getElementById('sb-errore') || {}).textContent) && !(LM.load().profilo.ponte || {}).collegato)); B.nega = false;
  await collega(p);
  ok('chiede solo i permessi del ponte, per il second brain', B.chiesto.searchParams.get('resource') === 'https://brain.theproject.world' && /brain:fatti\.scrivi/.test(B.chiesto.searchParams.get('scope')) && !!B.chiesto.searchParams.get('code_challenge'));
  const v = await p.evaluate(() => ({ url: location.href, stato: (document.getElementById('sb-stato') || {}).textContent, mem: JSON.stringify(Object.assign({}, localStorage)) }));
  ok('collegato, indirizzo pulito', /Collegato/.test(v.stato || '') && !/lmcal/.test(v.url), v.stato + v.url);
  ok('nel browser nessun permesso', !/pat-|prt-|segreto-project/.test(v.mem)); await scatta(p, '2_collegato');

  console.log('\n3. LE COSE CHIESTE');
  let r = await righe(p);
  ok('quella con la data è già nel suo giorno, all’ora giusta', r.az.length === 1 && r.az[0].testo === 'Mandare il post a Gabriele' && r.az[0].data === piu(3) && r.az[0].ora === '10:00' && r.az[0].progetto === 'social_prova', r.az);
  ok('quella senza data è in «Da fare»', sb(r.bk).length === 1 && r.bk[0].testo === 'Rifare il portfolio', r.bk);
  await giro(p); await giro(p); r = await righe(p); ok('una volta sola, anche dopo altri giri', r.az.length === 1 && r.bk.length === 1);
  const p2 = await dispositivo(UID); await p2.evaluate(() => { const s = LM.load(); s.profilo.ponte = { collegato: true }; LM.save(); }); await p2.reload(); await p2.waitForTimeout(2600);
  const r2 = await righe(p2); ok('un secondo dispositivo fa la stessa riga, non un doppione', r2.az[0] && r2.az[0].id === r.az[0].id && r2.bk[0].id === r.bk[0].id, r2);
  await p2.context().close();
  const p3 = await dispositivo(UID); await p3.evaluate((k) => { const s = LM.load(); s.profilo.ponte = { collegato: true }; s.cancellati.push({ k: 'azioni', chiave: 'i' + k, ts: Date.now(), vivo: false }); LM.save(); }, r.az[0].id); await p3.reload(); await p3.waitForTimeout(2600);
  ok('un dispositivo nuovo non resuscita quello che hai cancellato', !(await righe(p3)).az.length); await p3.context().close();

  console.log('\n4. QUELLO CHE VA DI LÀ');
  await p.evaluate((k) => { const a = LM.aggiungiAzione('Scegliere le foto', 'associazioni', { data: k }); a.progetto = 'social_prova'; LM.completaAzione(a.id); LM.aggiungiAzione('Di oggi', 'salute', { data: k }); }, oggi);
  await p.waitForTimeout(3900);
  let u = B.ricevute[B.ricevute.length - 1];
  ok('le fatte, col progetto e il giorno', u.fatte.some((f) => f.testo === 'Scegliere le foto' && f.progetto === 'social_prova' && f.giorno === oggi), u.fatte);
  ok('le aperte, comprese quelle di «Da fare»', ['Di oggi', 'Rifare il portfolio', 'Mandare il post a Gabriele'].every((t) => u.aperte.some((a) => a.testo === t)), u.aperte.map((a) => a.testo));
  ok('niente note, umore o energia', !/CANARINO|umore|energia|focus/.test(JSON.stringify(B.ricevute)) && B.storte === 0, B.storte);
  const n0 = B.ricevute.length; await giro(p); ok('se non cambia niente non rimanda tutto', B.ricevute.length === n0);
  await p.evaluate(() => { const s = LM.load(); s.demo = true; LM.save(); }); const c0 = B.chiamate; await p.waitForTimeout(3600); ok('con i dati di esempio si ferma', B.chiamate === c0); await p.evaluate(() => { const s = LM.load(); s.demo = false; LM.save(); });

  console.log('\n5. CHI HA RAGIONE');
  B.dice.chieste[0].giorno = piu(4); B.dice.chieste[0].testo = 'Mandare il post del direttivo'; await giro(p); r = await righe(p);
  ok('cambiata di là, qui intatta: si segue', sb(r.az)[0].data === piu(4) && sb(r.az)[0].testo === 'Mandare il post del direttivo', sb(r.az));
  await p.evaluate((x) => LM.spostaAzione(x[0], x[1]), [sb(r.az)[0].id, piu(1)]); B.dice.chieste[0].giorno = piu(6); await giro(p); r = await righe(p);
  ok('cambiata da tutte e due le parti: vince LifeMax', sb(r.az)[0].data === piu(1), sb(r.az));
  ok('e il Diario lo dice', await p.evaluate(() => LM.load().registro.some((x) => /ho tenuto la tua/.test(x.testo))));
  await p.evaluate((id) => LM.rimuoviAzione(id), sb(r.az)[0].id); await giro(p); B.dice.chieste[0].testo = 'Ancora lui'; await giro(p); r = await righe(p);
  ok('cancellata qui: non torna, nemmeno se di là cambia', !sb(r.az).length, sb(r.az));
  B.dice.chieste.push({ id: 'ieri', testo: 'Per ieri', giorno: piu(-1), ora: null, progetto: null }); await giro(p); r = await righe(p); ok('una data passata diventa oggi', r.az.some((a) => a.testo === 'Per ieri' && a.data === oggi));
  await p.waitForTimeout(3500); u = B.ricevute[B.ricevute.length - 1]; ok('la cancellata sparisce anche dalla situazione', !u.aperte.some((a) => /direttivo|Ancora lui/.test(a.testo)));

  console.log('\n6. LE PROPOSTE');
  B.dice.proposte.push({ id: 'passo:x:1', testo: 'Seconda proposta', progetto: null }); await giro(p);
  await p.evaluate(() => { const x = document.querySelector('.sheet-chiudi, [data-chiudi]'); if (x) x.click(); LM.load().inbox = []; LM.save(); location.hash = '#/inbox'; }); await p.waitForTimeout(500);
  await p.evaluate(() => { const t = document.querySelector('[data-att="dafare"]'); if (t) t.click(); }); await p.waitForTimeout(400);
  const vis = await p.evaluate(() => (document.getElementById('dal-second-brain') || {}).textContent || ''); ok('si vedono, col progetto', /Preparare i post di gennaio/.test(vis) && /Social di prova/.test(vis), vis); await scatta(p, '3_proposte');
  r = await righe(p); ok('ma non sono attività', !r.bk.some((x) => /gennaio/.test(x.testo)));
  await p.click('#dal-second-brain .btn-tinta'); await p.waitForTimeout(300); await p.click('#dal-second-brain .btn-ghost'); await p.waitForTimeout(300); await giro(p); r = await righe(p);
  ok('un sì la aggiunge, un «non ora» la toglie, e non tornano', r.bk.filter((x) => /gennaio/.test(x.testo) && x.progetto === 'social_prova').length === 1 && !r.bk.some((x) => /Seconda/.test(x.testo)) && !(await p.$('#dal-second-brain')), r.bk);
  await p.evaluate(() => { const x = [...document.querySelectorAll('[data-bkapri]')].find((e) => /gennaio/.test(e.textContent)); x.click(); }); await p.waitForTimeout(600); ok('la scheda dice il progetto e a che punto è', await p.evaluate(() => (document.getElementById('sc-progetto') || {}).value === 'social_prova' && /Manca il post/.test(document.body.textContent))); await scatta(p, '4_scheda');

  console.log('\n9. LA GIORNATA, LE PERSONE, IL DIARIO');
  await p.evaluate((k) => {
    const x = document.querySelector('.sheet-chiudi, [data-chiudi]'); if (x) x.click();
    LM.salvaReviewSera({ vittoria: 'Ho studiato 90 minuti', blocco: 'Troppo telefono', shutdown: true });
    const s = LM.load(), ar = s.aree[0].id; s.pianoMattina[k] = { compilato: true, intenzione: 'Finire il post', ts: Date.now() }; s.minuti[k] = { [ar]: 95 };
    s.lezioni.push({ id: 'l1', testo: 'Studiare in biblioteca', verso: 'si', forza: 'provata', areaId: ar, creata: Date.now() });
    s.esperimenti.push({ id: 'e1', nome: 'Sveglia alle 7', intervento: 'Telefono in cucina', metrica: 'umore', areaId: null, inizioBaseline: k, inizioIntervento: k, fine: null, stato: 'attivo', lezioneId: null });
    s.checkins.push({ data: k, ts: Date.now(), energia: 3, focus: 4, umore: 5 }); LM.save();
  }, oggi); await p.waitForTimeout(3900); u = B.ricevute[B.ricevute.length - 1]; const g = u.giornate.find((x) => x.giorno === oggi) || {};
  ok('le righe della sera, l’intenzione e le ore', g.bene === 'Ho studiato 90 minuti' && g.ostacolo === 'Troppo telefono' && g.mattina === 'Finire il post' && Object.values(g.minuti)[0] === 95, g);
  ok('lezioni ed esperimenti, senza dire che cosa misurano', u.lezioni.some((x) => x.testo === 'Studiare in biblioteca') && u.esperimenti[0].nome === 'Sveglia alle 7' && B.storte === 0 && !/umore|energia|"focus/.test(JSON.stringify(u)), u.esperimenti);
  B.dice.compleanni = [{ chi: 'luca_prova', nome: 'Luca Prova', giorno: oggi.slice(5) }, { chi: 'sara', nome: 'Sara', giorno: piu(5).slice(5) }, { chi: 'lontano', nome: 'Lontano', giorno: piu(40).slice(5) }];
  B.dice.contatti = [{ chi: 'marta_prova', nome: 'Marta Prova', ultimo: piu(-90) }, { chi: 'vecchio', nome: 'Aldo', ultimo: piu(-70) }, { chi: 'recente', nome: 'Recente', ultimo: piu(-3) }];
  B.dice.diario = [{ giorno: oggi, righe: ['Cena con Luca Prova'] }];
  await giro(p); await p.evaluate(() => { location.hash = '#/oggi'; }); await p.waitForTimeout(200); await p.evaluate(() => { location.hash = '#/inbox'; }); await p.waitForTimeout(500); await p.evaluate(() => { const t = document.querySelector('[data-att="dafare"]'); if (t) t.click(); }); await p.waitForTimeout(300);
  const chi = await p.evaluate(() => (document.getElementById('dal-second-brain') || {}).textContent || ''); await scatta(p, '5_persone');
  ok('il compleanno di oggi, e una sola persona da risentire', /Fare gli auguri a Luca Prova/.test(chi) && /Sentire Marta Prova/.test(chi) && !/Sara|Aldo|Recente|Lontano/.test(chi), chi);
  await p.click('#dal-second-brain .btn-tinta'); await p.waitForTimeout(300); r = await righe(p); ok('gli auguri vanno a oggi', r.az.some((a) => /auguri a Luca/.test(a.testo) && a.data === oggi));
  await p.click('#dal-second-brain .btn-ghost'); await p.waitForTimeout(300); const poi = await p.evaluate(() => (document.getElementById('dal-second-brain') || {}).textContent || ''); ok('«non ora» passa al prossimo, e il compleanno non torna', /Sentire Aldo/.test(poi) && !/Marta|Luca/.test(poi), poi);
  const diario = await p.evaluate(async () => { location.hash = '#/profilo'; await new Promise((r) => setTimeout(r, 400)); const b = document.getElementById('imp-diario'); if (b) b.click(); await new Promise((r) => setTimeout(r, 500)); return document.body.textContent; }); await scatta(p, '6_diario'); ok('la riga del diario di là, nel suo giorno', /Cena con Luca Prova/.test(diario));

  console.log('\n10. AD APP CHIUSA');
  await p.context().grantPermissions(['notifications']);
  const conf = await p.evaluate(() => { const c = LM.promemoria(); return c.server + '|' + c.chiave; }); ok('il postino si configura da sé', conf === 'https://postino.finto|BPubblicaFinta', conf);
  await p.evaluate(() => localStorage.setItem('lifemax.promemoria.id', 'dispositivo1')); KV.set('d:dispositivo1', JSON.stringify({ iscrizione: { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'a', auth: 'b' } }, fuso: 'Europe/Rome', giorno: oggi, silenzio: null, voci: [{ id: 'sera', ora: '21:30', ripete: true, giorni: [], titolo: 'Com’è andata' }], inviate: [] }));
  const piano = await p.evaluate(() => window.__PROVE__.promemoria.piano()); ok('nel piano: i compleanni, con la loro data', piano.some((v) => v.id === 'cp-sara' && v.data === piu(5) && /Sara/.test(v.titolo)), piano);
  await p.evaluate(() => { location.hash = '#/profilo'; }); await p.waitForTimeout(300); await p.evaluate(() => { const b = document.getElementById('imp-prom-come'); if (b) b.click(); }); await p.waitForTimeout(400); await scatta(p, '7_promemoria'); ok('la voce si spegne da Promemoria', await p.evaluate(() => !!document.querySelector('[data-voce="ponte"]')));
  await p.evaluate(() => { const x = document.querySelector('.sheet-chiudi, [data-chiudi]'); if (x) x.click(); }); await giro(p);
  const voci = () => JSON.parse(KV.get('d:dispositivo1')).voci, indietro = Date.now; const piuTardi = async (min) => { const t = indietro() + min * 60000; Date.now = () => t; try { await W.ns.suona(true); } finally { Date.now = indietro; } };
  await piuTardi(30); ok('niente di nuovo: nessun avviso', voci().length === 1, voci());
  const n1 = B.chiamate; await piuTardi(31); ok('e non si guarda più spesso di mezz’ora', B.chiamate === n1, B.chiamate - n1);
  B.dice.chieste.push({ id: 'chiusa', testo: 'Chiamare il dentista', giorno: piu(2), ora: '11:00', progetto: null }); await piuTardi(60);
  const v1 = voci(), id = await p.evaluate(() => null) || (await import(pathToFileURL(path.join(RADICE, 'sentinella/sentinella.mjs')).href)).idRiga('chiusa');
  ok('una cosa chiesta all’AI ad app chiusa: un avviso, e il promemoria alla sua ora', v1.length === 3 && v1.some((v) => /^novita-/.test(v.id) && v.titolo === 'Chiamare il dentista') && v1.some((v) => v.id === 'az-' + id && v.data === piu(2) && v.ora === '11:00') && v1.some((v) => v.id === 'sera'), v1);
  await piuTardi(90); ok('una volta sola', voci().length === 3);
  const quando = new Date(piu(2) + 'T10:02:00Z').getTime(); ok('il postino la manda quel giorno a quell’ora, anche col piano vecchio', dovute(JSON.parse(KV.get('d:dispositivo1')), quando).dovute.some((v) => v.id === 'az-' + id) && !dovute(JSON.parse(KV.get('d:dispositivo1')), quando - 86400000).dovute.some((v) => v.id === 'az-' + id));
  await giro(p); const p2b = await p.evaluate(() => window.__PROVE__.promemoria.piano().filter((v) => /^az-/.test(v.id)).map((v) => v.id)); ok('riaperta l’app, il piano usa lo stesso nome: non suona due volte', p2b.includes('az-' + id), p2b);
  B.dice.chieste.pop(); B.dice.contatti = []; B.dice.compleanni = []; await giro(p);

  console.log('\n7. IL PERMESSO');
  P.vivi.clear(); const s0 = P.scambi.length; await giro(p); ok('scaduto: si rinnova da sé', P.scambi.length > s0 && await p.evaluate(() => !/ricollega":true/.test(localStorage.getItem('lifemax.ponte'))));
  P.vivi.clear(); P.rinnovi.clear(); await giro(p); await pannello(p); ok('ritirato: «Ricollega»', await p.$eval('#sb-stato', (e) => /Ricollega/.test(e.textContent)));
  await collega(p); ok('ricollegato', await p.$eval('#sb-stato', (e) => /StatoCollegato/.test(e.textContent)));
  await p.click('#sb-scollega'); await p.waitForTimeout(700); const c1 = B.chiamate; await giro(p); ok('scollegare ritira il permesso e ferma tutto', P.revocati === 1 && B.chiamate === c1 && (await righe(p)).bk.length > 0, [P.revocati, B.chiamate - c1]);

  console.log('\n8. UN COLLEGAMENTO COMINCIATO DA UN ALTRO');
  const altro = await dispositivo('un-altro');
  const url = await altro.evaluate(async () => (await (await fetch('/api/calendari/project/inizia', { method: 'POST', body: JSON.stringify({ gettone: await window.__gettone(), ritorno: location.origin + '/' }) })).json()).url);
  await p.goto(url); await p.waitForTimeout(2500); ok('aperto da me non mi collega a lui', await p.evaluate(() => !(LM.load().profilo.ponte || {}).collegato));
  ok('e lui non riceve il mio permesso', await altro.evaluate(async () => (await (await fetch('/api/calendari/project/ponte', { method: 'POST', body: JSON.stringify({ gettone: await window.__gettone() }) })).json()).errore) === 'token');

  ok('nessun errore in pagina', !errori.length, errori.join(' | '));
  await b.close(); srv.close();
  console.log(guai ? '\n' + guai + ' KO' : '\ntutto a posto'); process.exit(guai ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
