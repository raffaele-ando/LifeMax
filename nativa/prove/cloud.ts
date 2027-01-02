/* IL SITO E L'APP SULLO STESSO ACCOUNT: quello che scrivi di qua compare di là, niente si perde e
   niente risorge. Il sito gira in Chromium, l'app su un Android, il Firebase è quello in piccolo delle
   prove (mai il progetto vero).        ADB=percorso node prove/cloud.ts */
import http from 'http'; import { execFileSync } from 'child_process'; 
import { accendi, banco, nuvola, servi } from '../../prove/comune/emulatore.ts';
const M = { accendi, banco, nuvola, servi }, ADB = process.env.ADB || 'adb', ID = 'world.theproject.lifemax', LENTO = +(process.env.LENTO || 1);
const adb = (...a: string[]): string => execFileSync(ADB, a, { maxBuffer: 64e6, timeout: 120000 }).toString(), fermo = (ms: number): Promise<void> => new Promise((f) => setTimeout(f, ms * LENTO));
let coda: any = null, n = 0, pronto: any = null, guai = 0; const srv = http.createServer((q, r) => { if (q.url === '/ordine') { r.end(JSON.stringify(coda || {})); coda = null; return; } let t = ''; q.on('data', (x) => t += x); q.on('end', () => { r.end('{}'); pronto?.(JSON.parse(t)); }); }).listen(8099, '0.0.0.0');
const di = (js: string, ms = 30000): Promise<any> => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('nessuna risposta: ' + js.slice(0, 70))), ms * LENTO); pronto = (x: any) => { clearTimeout(t); if (x.errore) no(new Error(x.errore)); else ok(x.esito); }; coda = { id: ++n, js }; });
const ok = (nome: string, va: unknown, det?: unknown): void => { if (!va) guai++; console.log('  ' + (va ? 'ok  ' : 'KO  ') + nome + (!va && det !== undefined ? '  → ' + JSON.stringify(det) : '')); };
const finche = async (f: () => Promise<any>, ms = 40000): Promise<any> => { const t = Date.now(); let v: any; do { v = await f().catch(() => null); if (v) return v; await fermo(400); } while (Date.now() - t < ms * LENTO); return v; };
const avvia = async (): Promise<void> => { adb('shell', `am force-stop ${ID}`); adb('shell', `am start -n ${ID}/.MainActivity`); if (!await finche(() => di('!!(window.LM&&document.body)', 2500), 180000)) throw new Error('l’app non parte'); };
const E = await M.accendi(9700), sito = await M.servi(E.P.sito), B = M.banco(E), N = M.nuvola(E); await B.avvia(); await N.pulisci();
for (const p of [E.P.auth, E.P.firestore]) adb('reverse', `tcp:${p}`, `tcp:${p}`);
try {
  const pc = await B.dispositivo('pc', { ctx: await B.contesto({ tipo: 'pc' }) }); await B.accedi(pc, 'anna', 'anna@prova.it'); await pc.evaluate(() => { const L = (window as any).LM, s = L.load(); s.onboarded = true; L.save(); L.aggiungiAzione('Scritta sul computer', 'lavoro'); }); await B.calma(pc, 6000);
  await avvia(); await di(`(()=>{localStorage.clear();localStorage.setItem('prova.cloud','${JSON.stringify({ auth: E.P.auth, firestore: E.P.firestore, progetto: 'PROG' })}');localStorage.setItem('prova.ora',new Date().toISOString())})()`.replace('PROG', 'demo-lifemax')); await avvia();
  await di(`globalThis.__ora('${new Date().toISOString()}')`); await di(`(()=>{const s=LM.load();s.onboarded=true;LM.save();LM.aggiungiAzione('Scritta sul telefono prima di entrare','salute')})()`);
  ok('il cloud c’è', await finche(() => di('!!(window.LMCloud&&window.LMCloud.available)'))); await di(`(()=>{window.__chi={sub:'anna',email:'anna@prova.it'};window.LMCloud.signIn()})()`);
  ok('si entra con lo stesso account', await finche(() => di('!!(window.LM_AUTH&&window.LM_AUTH.user)')), await di('JSON.stringify(window.LM_AUTH)'));
  const ce = (t: string) => () => di(`LM.load().azioni.some(a=>a.testo===${JSON.stringify(t)})`), cePc = (t: string) => () => pc.evaluate((x: string) => (window as any).LM.load().azioni.some((a: any) => a.testo === x), t);
  ok('quello scritto sul computer arriva sul telefono', await finche(ce('Scritta sul computer'))); ok('…e quello che c’era sul telefono non si perde', await ce('Scritta sul telefono prima di entrare')()); ok('…e arriva sul computer', await finche(cePc('Scritta sul telefono prima di entrare')));
  await di(`LM.aggiungiAzione('Scritta sul telefono','studio')`); ok('una cosa nuova dal telefono arriva sul computer', await finche(cePc('Scritta sul telefono')));
  await pc.evaluate(() => { const L = (window as any).LM, a = L.load().azioni.find((x: any) => x.testo === 'Scritta sul telefono'); L.completaAzione(a.id); }); ok('completata sul computer, risulta fatta sul telefono', await finche(() => di(`!!LM.load().azioni.find(a=>a.testo==='Scritta sul telefono').done`)));
  await di(`(()=>{const a=LM.load().azioni.find(x=>x.testo==='Scritta sul computer');LM.eliminaAzione?LM.eliminaAzione(a.id):LM.rimuoviAzione(a.id)})()`); ok('eliminata sul telefono, sparisce dal computer', await finche(async () => !(await cePc('Scritta sul computer')()))); await fermo(4000); ok('…e non risorge', !(await ce('Scritta sul computer')()) && !(await cePc('Scritta sul computer')()));
  await avvia(); ok('riaprendo l’app si è ancora dentro', await finche(() => di('!!(window.LM_AUTH&&window.LM_AUTH.user)'))); ok('…con tutto', await ce('Scritta sul telefono')());
} catch (e: any) { ok('la prova arriva in fondo', false, String(e.message || e).slice(0, 300)); }
console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO'); await B.chiudi(); sito.close(); await E.spegni(); srv.close(); process.exit(guai ? 1 : 0);
