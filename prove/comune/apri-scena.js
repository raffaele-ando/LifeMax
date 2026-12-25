/* APRIRE UNA SCENA, uguale per chi la fotografa e per chi la confronta: i dati
   di esempio, l'ora, la rete finta, i passi per arrivarci. Lancia un errore se
   quella che si apre non è la scena che dice il nome. */
'use strict';
const FB = { 'firebase-app': 'export function initializeApp(){return {};}',
  'firebase-auth': `const u={uid:'utente-prova',email:'anna.prova@esempio.it',displayName:'Anna Prova',photoURL:null,getIdToken:async()=>'x'};export function getAuth(){return {};}export function onAuthStateChanged(a,cb){setTimeout(()=>cb(u),0);return()=>{};}export function GoogleAuthProvider(){this.setCustomParameters=()=>{};}export const browserLocalPersistence='l';export const setPersistence=async()=>{},signInWithPopup=async()=>{},signInWithRedirect=async()=>{},getRedirectResult=async()=>null,signOut=async()=>{};`,
  'firebase-firestore': `const no=()=>window.__cloudFermo;const mai=()=>Promise.reject(Object.assign(new Error('unavailable'),{code:'unavailable'}));const D={exists:()=>false,data:()=>undefined,id:'x'};export const getFirestore=()=>({}),initializeFirestore=()=>({}),doc=(...a)=>({via:a.slice(1).join('/')}),collection=doc,query=(c)=>c,where=()=>({}),arrayUnion=(...v)=>v,serverTimestamp=()=>({});export const getDoc=async()=>no()?mai():D,getDocs=async()=>({forEach(){}}),setDoc=async()=>no()?mai():undefined,deleteDoc=async()=>{},onSnapshot=(r,ok)=>{setTimeout(()=>{try{ok(D)}catch{}},50);return()=>{};};export function writeBatch(){const b={set(){return b},delete(){return b},commit:async()=>no()?mai():undefined};return b;}export async function runTransaction(d,f){if(no())return mai();const t={get:async()=>D,set(){return t},delete(){return t}};return f(t);}` };
/* `errori` raccoglie quelli della pagina; `s` è una voce di scene-occhio.js */
module.exports = async function apriScena(c, s, SITO, errori) {
    if (s.conto) for (const k in FB) await c.route('**/firebasejs/**/' + k + '.js', (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: FB[k] }));
    await c.route(/firestore\.googleapis|\/api\//, (r) => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (x) => errori.push('PAGINA ' + String(x).slice(0, 200)));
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
    const c1 = await p.evaluate((q) => [...document.querySelectorAll(q)].some((x) => x.getBoundingClientRect().height > 0), s.prova); if (!c1) errori.push('NON È LA SCENA: manca ' + s.prova);
    return p;
};
