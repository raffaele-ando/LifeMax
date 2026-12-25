/* L'OCCHIO — ogni schermata, ogni pannello e gli stati che di solito non si
   guardano, aperti uno per uno e misurati con criteri che vengono da fuori
   (WCAG 2.2, le abitudini dei telefoni) e non dalle regole dell'app.

   Nasce dalla revisione di dicembre 2026 (docs/revisioni/giro-6): le prove di
   design erano verdi e nella review della sera i voti erano larghi 17px,
   l'anello del timer era quadrato e partiva da ore 9, i pannelli lunghi
   perdevano la maniglia. Erano cose che nessuna prova guardava.

   node prove/strumenti/foto.js                          la prova: telefono, 320px, computer
   FOTO=cartella node prove/strumenti/foto.js formati [filtro]   anche le foto
   formati: tel-chiaro tel-scuro tab-chiaro pc-chiaro pc-scuro stretto grande zoom */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const R = require('../comune/dove').SERVITO, lancia = require('../comune/lancia');
const SCENE = require('../comune/scene-occhio'), misura = require('../comune/misura');
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const OUT = process.env.FOTO ? path.resolve(process.env.FOTO) : '', FORM = (process.argv[2] || 'tel-chiaro,stretto,pc-chiaro').split(','), FILTRO = process.argv[3] ? new RegExp(process.argv[3]) : null;
let guai = 0;
const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (!c && d ? '  → ' + d : '')); };
/* quello che si muove (la scritta che vola, il blocco sotto al dito) non si legge fermo */
const PASSA = /vola-xp|tl-blk/;
const tel = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const F = {
  'tel-chiaro': tel, 'tel-scuro': { ...tel, colorScheme: 'dark' },
  'tab-chiaro': { viewport: { width: 834, height: 1112 }, hasTouch: true, isMobile: true },
  'pc-chiaro': { viewport: { width: 1280, height: 800 } }, 'pc-scuro': { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' },
  stretto: { ...tel, viewport: { width: 320, height: 568 } }, grande: { viewport: { width: 1920, height: 1080 } },
  /* zoom del browser al 200% su un portatile: la pagina ne vede la metà */
  zoom: { viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 }
};
const FB = { 'firebase-app': 'export function initializeApp(){return {};}',
  'firebase-auth': `const u={uid:'utente-prova',email:'anna.prova@esempio.it',displayName:'Anna Prova',photoURL:null,getIdToken:async()=>'x'};export function getAuth(){return {};}export function onAuthStateChanged(a,cb){setTimeout(()=>cb(u),0);return()=>{};}export function GoogleAuthProvider(){this.setCustomParameters=()=>{};}export const browserLocalPersistence='l';export const setPersistence=async()=>{},signInWithPopup=async()=>{},signInWithRedirect=async()=>{},getRedirectResult=async()=>null,signOut=async()=>{};`,
  'firebase-firestore': `const no=()=>window.__cloudFermo;const mai=()=>Promise.reject(Object.assign(new Error('unavailable'),{code:'unavailable'}));const D={exists:()=>false,data:()=>undefined,id:'x'};export const getFirestore=()=>({}),initializeFirestore=()=>({}),doc=(...a)=>({via:a.slice(1).join('/')}),collection=doc,query=(c)=>c,where=()=>({}),arrayUnion=(...v)=>v,serverTimestamp=()=>({});export const getDoc=async()=>no()?mai():D,getDocs=async()=>({forEach(){}}),setDoc=async()=>no()?mai():undefined,deleteDoc=async()=>{},onSnapshot=(r,ok)=>{setTimeout(()=>{try{ok(D)}catch{}},50);return()=>{};};export function writeBatch(){const b={set(){return b},delete(){return b},commit:async()=>no()?mai():undefined};return b;}export async function runTransaction(d,f){if(no())return mai();const t={get:async()=>D,set(){return t},delete(){return t}};return f(t);}` };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(R, p), (e, d) => { if (e) { r.statusCode = 404; return r.end('x'); } r.setHeader('Content-Type', T[path.extname(p)] || 'application/octet-stream'); r.end(d); }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const SITO = 'http://localhost:' + srv.address().port + '/';
  if (OUT) fs.mkdirSync(OUT, { recursive: true }); const b = await lancia();
  for (const f of FORM) {
    const code = SCENE.filter((s) => (!FILTRO || FILTRO.test(s.n)) && (!s.solo || f.startsWith(s.solo))), esito = {};
    await Promise.all([0, 1, 2].map(async () => {
      for (let s; (s = code.shift());) {
        const e = esito[s.n] = { errori: [], foto: [] };
        const c = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block', ...F[f] });
        try {
          if (s.conto) for (const k in FB) await c.route('**/firebasejs/**/' + k + '.js', (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: FB[k] }));
          await c.route(/firestore\.googleapis|\/api\//, (r) => r.abort());
          const p = await c.newPage(); p.setDefaultTimeout(8000);
          p.on('pageerror', (x) => e.errori.push('PAGINA ' + String(x).slice(0, 200)));
          await p.clock.install({ time: new Date((s.ora || '2026-08-18T10:30:00') + '+02:00') });
          const fermo = (ms) => p.waitForTimeout(ms);
          const vai = async () => { await p.goto(SITO + (s.url || 'index.html')); if (!s.url) await p.waitForFunction(() => window.LM); };
          await vai();
          if (!s.url && !s.nuovo) {
            await p.evaluate((x) => { localStorage.clear(); LM.seedDemo(); const st = LM.load(); st.demoChiusa = !x.banda; if (!x.apertura) { ['notte', 'giorno', 'checkin'].forEach((q) => LM.segnaChiesto(LM.todayKey(), q)); } LM.save(); }, { banda: !!s.banda, apertura: !!s.apertura });
            if (s.prima && s.prima !== '0') await p.evaluate(s.prima);
            if (s.apertura) await p.evaluate((d) => { localStorage.setItem('lifemax.visto', String(d)); const st = LM.load(); st.visto = d; LM.save(); }, new Date(s.ora + '+02:00').getTime() - 12 * 3600e3);
            await p.evaluate((h) => { location.hash = '#/' + h; }, s.h); await p.reload(); await p.waitForFunction(() => window.LM);
          }
          await p.evaluate(() => document.fonts && document.fonts.ready); await fermo(s.apertura ? 3200 : 700);
          if (s.senzaRete) { await c.setOffline(true); await p.evaluate(() => { LM.aggiungiAzione('Scritta senza rete', 'altro'); }); await fermo(500); }
          if (s.spia) { await p.evaluate(() => { window.__cloudFermo = true; LM.aggiungiAzione('Scritta col cloud fermo', 'altro'); }); await fermo(1500); await p.clock.fastForward(140000); await fermo(500); await p.clock.fastForward(20000); await fermo(500); }
          for (const x of s.passi || []) { await p.evaluate(x); await fermo(s.attesa || 600); }
          if (s.avanti) { await p.clock.fastForward(s.avanti * 1000); await fermo(900); }
          if (s.trascina) { const r = await p.evaluate(() => { const x = document.querySelector('.tl-grid [data-drag-az] [data-manico], .tl-grid [data-drag-az]'); if (!x) return null; x.scrollIntoView({ block: 'center' }); const q = x.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); if (!r) throw new Error('niente da trascinare'); await p.mouse.move(r[0], r[1]); await p.mouse.down(); await fermo(500); await p.mouse.move(r[0], r[1] + 70, { steps: 8 }); await fermo(200); }
          const c1 = await p.evaluate((q) => [...document.querySelectorAll(q)].some((x) => x.getBoundingClientRect().height > 0), s.prova); if (!c1) e.errori.push('NON È LA SCENA: manca ' + s.prova);
          const scatta = async (i) => { if (!OUT) return; const nome = s.n + (i ? '-' + (i + 1) : '') + '__' + f + '.png'; await p.screenshot({ path: path.join(OUT, nome) }); e.foto.push(nome); };
          await scatta(0); e.misure = await p.evaluate(misura); if (s.guarda) e.guarda = await p.evaluate(s.guarda); if (s.tasti) { const fuori = []; for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); const d = await p.evaluate((q) => { const a = document.activeElement; return a && a.closest(q) ? '' : (a ? a.tagName + '#' + a.id + '.' + a.className : 'niente'); }, s.tasti); if (d) fuori.push(d); } e.guarda = fuori.length ? 'col Tab si esce: ' + fuori[0] : ''; }
          if (OUT && s.scorri && !/scuro/.test(f)) for (let i = 1; i < 7; i++) { const ok = await p.evaluate(() => { const sh = document.querySelector('#sheet-overlay:not([hidden]) .sheet-corpo'); const ob = document.querySelector('#onboarding-root .bv'); const x = [sh, ob, document.scrollingElement].find((y) => y && y.scrollHeight > y.clientHeight + 4 && /auto|scroll|visible/.test(getComputedStyle(y).overflowY)); if (!x) return false; const a = x.scrollTop; x.scrollTo({ top: a + (x === document.scrollingElement ? innerHeight - 190 : x.clientHeight - 60), behavior: 'instant' }); return x.scrollTop > a + 3; }); if (!ok) break; await fermo(250); await scatta(i); }
        } catch (x) { e.errori.push(String(x.message || x).split('\n')[0].slice(0, 220)); }
        await c.close();
      }
    }));
    if (OUT) fs.writeFileSync(path.join(OUT, 'esito-' + f + '.json'), JSON.stringify(esito, null, 1));
    const E = Object.entries(esito), foto = E.reduce((a, [, e]) => a + e.foto.length, 0);
    console.log('\n' + f + ': ' + E.length + ' scene' + (foto ? ', ' + foto + ' foto' : ''));
    const chi = (k) => E.flatMap(([n, e]) => [].concat((e.misure || {})[k] || []).filter((x) => !PASSA.test(x)).map((x) => n + ': ' + x));
    const di = (n, l) => ok(n, !l.length, l.length + ' · ' + l.slice(0, 4).join(' | '));
    di('ogni scena si apre ed è quella che dice il nome', E.filter(([, e]) => e.errori.length).map(([n, e]) => n + ': ' + e.errori[0]));
    di('le scritte si leggono (contrasto 4,5:1, o 3:1 se grandi)', chi('contrasto'));
    di('la pagina non esce di lato', chi('largo'));
    di('ogni comando e ogni campo ha un nome', chi('senzaNome'));
    di('niente testo attaccato al bordo della sua riga', chi('attaccati'));
    di('quello che è un cerchio si disegna tondo', chi('quadrati').filter((x) => /anello|timer-interno|me-pallino|me-punti|badge-punto|punto-vivo| i 6px/.test(x)));
    if (!/pagina/.test(process.argv[3] || '')) di('i comandi sono almeno 24×24', chi('piccoli').filter((x) => !/^pagina-/.test(x)));
    if (F[f].isMobile) di('i campi sono da 16px (sotto, l’iPhone ingrandisce la pagina)', chi('campi'));
    di('i controlli scritti per una scena sola', E.filter(([, e]) => e.guarda).map(([n, e]) => n + ': ' + e.guarda));
  }
  await b.close(); srv.close();
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  process.exit(guai ? 1 : 0);
})();
