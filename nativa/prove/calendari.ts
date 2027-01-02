/* COLLEGARE GOOGLE CALENDAR DALL'APP, su un Android, col server vero (server/sentinella) e un Google finto.
   Il giro nel browser lo fa la prova, coi biscotti; il ritorno lo dà Android all'app, con lifemax://.
     ADB=percorso node prove/calendari.ts */
import http from 'http'; import { execFileSync } from 'child_process';
import { mondo } from '../../prove/comune/sentinella-finta.ts';
const ADB = process.env.ADB || 'adb', ID = 'world.theproject.lifemax', LENTO = +(process.env.LENTO || 1), PORTA = 8098, SITO = 'http://10.0.2.2:' + PORTA, UID = 'utente-prova';
const adb = (...a: string[]): string => execFileSync(ADB, a, { maxBuffer: 64e6, timeout: 120000 }).toString(), fermo = (ms: number): Promise<void> => new Promise((f) => setTimeout(f, ms * LENTO));
let coda: any = null, n = 0, pronto: any = null, guai = 0; const tele = http.createServer((q, r) => { if (q.url === '/ordine') { r.end(JSON.stringify(coda || {})); coda = null; return; } let t = ''; q.on('data', (x) => t += x); q.on('end', () => { r.end('{}'); pronto?.(JSON.parse(t)); }); }).listen(8099, '0.0.0.0');
const di = (js: string, ms = 30000): Promise<any> => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('nessuna risposta: ' + js.slice(0, 70))), ms * LENTO); pronto = (x: any) => { clearTimeout(t); if (x.errore) no(new Error(x.errore)); else ok(x.esito); }; coda = { id: ++n, js }; });
const ok = (nome: string, va: unknown, det?: unknown): void => { if (!va) guai++; console.log('  ' + (va ? 'ok  ' : 'KO  ') + nome + (!va && det !== undefined ? '  → ' + JSON.stringify(det) : '')); };
const finche = async (js: string, ms = 20000): Promise<any> => { const t = Date.now(); let v: any; do { v = await di(js, 4000).catch(() => null); if (v) return v; await fermo(300); } while (Date.now() - t < ms * LENTO); return v; };
const avvia = async (): Promise<void> => { adb('shell', `am force-stop ${ID}`); adb('shell', `am start -n ${ID}/.MainActivity`); if (!await finche('!!(window.LM&&document.body)', 180000)) throw new Error('l’app non parte'); };
const vero = globalThis.fetch;
const W: any = await mondo({ indirizzo: SITO, ritorni: SITO + '/', origini: SITO }), { G, worker, gettone, env } = W, api: string[] = [];
const srv = http.createServer(async (q, r) => {
  const p: Buffer[] = []; for await (const c of q) p.push(c as Buffer); const h = new Headers(); for (const k in q.headers) if (typeof q.headers[k] === 'string') h.set(k, q.headers[k] as string); api.push(q.url!.split('?')[0]!);
  const x = await worker.fetch(new Request(SITO + q.url, { method: q.method!, headers: h, body: q.method === 'GET' ? undefined : Buffer.concat(p) } as any), env, { waitUntil() { /* niente */ } }), t: any = {}; x.headers.forEach((v: string, k: string) => { if (k !== 'set-cookie') t[k] = v; }); const b = x.headers.getSetCookie(); if (b.length) t['set-cookie'] = b; r.writeHead(x.status, t); r.end(Buffer.from(await x.arrayBuffer()));
}).listen(PORTA, '0.0.0.0');
const qui = (u: string): string => u.replace('10.0.2.2', '127.0.0.1');
/* quello che farebbe il browser del telefono: segue i rimandi e tiene i biscotti, finché non si torna all'app */
async function browser(u: string): Promise<string> { const vaso = new Map<string, string>(); for (let i = 0; i < 6; i++) { const r = await vero(qui(u), { redirect: 'manual', headers: { Cookie: [...vaso].map(([k, v]) => k + '=' + v).join('; ') } }); for (const c of r.headers.getSetCookie()) { const [a] = c.split(';'), j = a!.indexOf('='); vaso.set(a!.slice(0, j), a!.slice(j + 1)); } let l = r.headers.get('location') || ''; if (/^https:\/\/accounts\.google\.com\//.test(l)) l = W.consenso(l).url; if (!l || l.startsWith('lifemax:')) return l; u = l; } return ''; }
try {
  await avvia(); const g = gettone(UID), ora = new Date(), giorno = (k: number): string => { const d = new Date(ora); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
  G.metti('lavoro@gruppo', { id: 'dopo', summary: 'Dentista', start: { dateTime: giorno(3) + 'T15:00:00+01:00' }, end: { dateTime: giorno(3) + 'T16:00:00+01:00' }, organizer: { self: true } });
  await di(`(()=>{localStorage.clear();const m={'prova.base':'${SITO}/','prova.utente':'${UID}','prova.gettone':'${g}','prova.ora':'${ora.toISOString()}'};for(const k in m)localStorage.setItem(k,m[k])})()`); await avvia();
  await di(`(()=>{const s=LM.load();s.onboarded=true;LM.save();location.hash='#/profilo';window.dispatchEvent(new Event('hashchange'))})()`); ok('l’app è dentro con l’account finto', await finche('!!(window.LM_AUTH&&window.LM_AUTH.user)'));
  await di(`document.getElementById('imp-calendari').click()`); ok('Google si può collegare', await finche(`!!document.getElementById('cal-google-collega')`)); await di(`document.getElementById('cal-google-collega').click()`);
  const u = await finche(`localStorage.getItem('prova.apri')`); ok('l’app apre la pagina del server', /\/api\/calendari\/google\/vai/.test(u || ''), u);
  const torna = await browser(u); ok('il browser riporta all’app, col segreto', /^lifemax:\/\/calendari\/\?.*ok=/.test(torna), torna.slice(0, 120));
  adb('shell', `am start -a android.intent.action.VIEW -d '${torna}' ${ID}`); await fermo(3000);
  ok('tornata, l’app conferma e dice «Collegato»', await finche(`(document.getElementById('cal-google-stato')||{}).textContent==='Collegato'`, 40000), await di(`[location.hash,(document.getElementById('cal-google-stato')||{}).textContent,(document.getElementById('sheet-titolo')||{}).textContent].join('|')`).catch((e) => String(e))); ok('…passando per /conferma', api.includes('/api/calendari/google/conferma'));
  ok('il segreto non resta nel telefono', !(await di(`localStorage.getItem('app.segreto')`)));
  await di(`(()=>{const c=LM.load().profilo.calendari.google.calendari;c['lavoro@gruppo'].on=true;LM.save();return window.__PROVE__.calendari.sincronizza('prova').then(()=>1)})()`);
  ok('gli eventi diventano attività', await finche(`LM.load().azioni.some(a=>a.testo==='Dentista'&&a.esterno)`)); await di(`(()=>{const a=LM.load().azioni.find(x=>x.testo==='Dentista');LM.modificaAzione(a.id,'Dentista, portare le lastre');return window.__PROVE__.calendari.sincronizza('prova').then(()=>1)})()`);
  for (let i = 0; i < 20 && !/lastre/.test(G.eventi['lavoro@gruppo'].dopo.summary); i++) await fermo(500); ok('cambiando il nome nell’app cambia anche nel calendario', /lastre/.test(G.eventi['lavoro@gruppo'].dopo.summary), G.eventi['lavoro@gruppo'].dopo.summary);
  adb('shell', `am start -a android.intent.action.VIEW -d 'lifemax://calendari/?lmcal=google&esito=da-confermare&ok=aa.app_finto' ${ID}`); await fermo(2500); ok('un link lifemax:// che nessuno ha chiesto non fa niente', !(await di(`localStorage.getItem('app.segreto')`)) && (await di(`!!LM.load().profilo.calendari.google.collegato`)));
} catch (e: any) { ok('la prova arriva in fondo', false, String(e.message || e).slice(0, 300)); }
try { await di(`(()=>{for(const k of ['prova.base','prova.utente','prova.gettone','prova.ora','prova.apri'])localStorage.removeItem(k)})()`); } catch { /* pazienza */ }
console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO'); srv.close(); tele.close(); process.exit(guai ? 1 : 0);
