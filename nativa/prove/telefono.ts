/* LE SCENE SU UN ANDROID VERO (o virtuale): guida l'app costruita col telecomando, fotografa e confronta
   posizione e misura di ogni elemento con quelle del sito (misura-sito.ts).
     node prove/telefono.ts cartella-misure cartella-foto [filtro]     ADB=percorso se serve
   FORMA=tel-scuro o tab-chiaro: lo schermo e il tema li mette su-android.sh. */
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import SCENE from '../../prove/comune/scene-occhio.ts';
const [, , MIS, FOTO, FI = '.'] = process.argv, ADB = process.env.ADB || 'adb', ID = 'world.theproject.lifemax', TOLL = +(process.env.TOLL || 2), F = process.env.FORMA || 'tel-chiaro', filtro = new RegExp(FI), LENTO = +(process.env.LENTO || 1); fs.mkdirSync(FOTO!, { recursive: true });
const adb = (...a: string[]): Buffer => execFileSync(ADB, a, { maxBuffer: 64e6, timeout: 120000 });
let coda: { id: number; js: string } | null = null, n = 0, sveglia: ((x: any) => void) | null = null, ultimo = 0;
const srv = http.createServer((q, r) => { ultimo = Date.now(); if (q.url === '/ordine') { r.end(JSON.stringify(coda || {})); coda = null; return; } let t = ''; q.on('data', (x) => t += x); q.on('end', () => { r.end('{}'); sveglia?.(JSON.parse(t)); }); }).listen(8099, '0.0.0.0');
const ordina = (js: string, ms = 60000): Promise<any> => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('nessuna risposta: ' + js.slice(0, 60))), ms * LENTO); sveglia = (x) => { clearTimeout(t); if (x.errore) no(new Error(x.errore)); else ok(x.esito); }; coda = { id: ++n, js: js.trim().replace(/;+$/, '') }; });
const fermo = (ms: number): Promise<void> => new Promise((f) => setTimeout(f, ms * LENTO));
const riavvia = async (): Promise<void> => { adb('shell', 'am', 'force-stop', ID); adb('shell', 'am', 'start', '-n', ID + '/.MainActivity'); for (let i = 0; i < 90; i++) { try { if (await ordina('!!(window.LM&&document.body)', 2500)) return; } catch { /* ancora no */ } } throw new Error('l’app non parte'); };
const scene = SCENE.filter((s: any) => filtro.test(s.n) && !s.url && fs.existsSync(path.join(MIS!, s.n + '__' + F + '.json'))), G = new Map<string, any>(); let T = 0, O = 0; const male: string[] = [];
await riavvia(); console.log('avviata');
/* l'app ricorda la vista lasciata da una scena (Anno invece di Giorno): per confrontarla col sito deve ripartire.
   Nel giro principale sempre; negli altri, che ripetono le stesse scene, solo se una non si apre */
const SEMPRE = F === 'tel-chiaro'; let prima = true;
for (const s of scene as any[]) for (let prova = 0; prova < 2; prova++) {
  try {
    if (!prima && (SEMPRE || prova)) await riavvia(); prima = false;
    await ordina(`(()=>{globalThis.__ora('${s.ora || '2026-08-18T10:30:00'}+02:00');for(let i=0;i<4;i++)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));const t=LM.load().timer;if(t)LM.load().timer=null;localStorage.clear();LM.reset();location.hash='#/scienza';})()`);
    if (!s.nuovo) { await ordina(`(()=>{LM.seedDemo();const st=LM.load();st.onboarded=true;st.demoChiusa=${!s.banda};if(!${!!s.apertura}){['notte','giorno','checkin'].forEach((q)=>LM.segnaChiesto(LM.todayKey(),q));}LM.save();})()`); if (s.prima && s.prima !== '0') await ordina(s.prima); await fermo(500); await ordina(`(()=>{location.hash='#/${s.h}';window.dispatchEvent(new Event('hashchange'));})()`); } else await ordina(`window.dispatchEvent(new Event('hashchange'))`);
    /* le domande all'apertura arrivano solo riaprendo l'app dopo mezza giornata: si riapre davvero */
    if (s.apertura) { await ordina(`(()=>{const d=${new Date(s.ora + '+02:00').getTime() - 12 * 3600e3};localStorage.setItem('lifemax.visto',String(d));const st=LM.load();st.visto=d;LM.save();localStorage.setItem('prova.ora','${s.ora}+02:00');})()`); await fermo(700); await riavvia(); await fermo(2500); }
    await fermo(900); /* un passo trova il suo tasto solo quando la schermata è disegnata: si riprova, poi si aspetta la scena */
    for (const x of s.passi || []) { for (let g = 0; ; g++) { try { await ordina(x); break; } catch (e) { if (g > 11) throw e; await fermo(400); } } await fermo(s.attesa || 700); }
    for (let g = 0; g < 20 && !(await ordina(`[...document.querySelectorAll(${JSON.stringify(s.prova)})].some(x=>x.getBoundingClientRect().height>0)`)); g++) await fermo(300); await fermo(1000);
    fs.writeFileSync(path.join(FOTO!, s.n + '.png'), adb('exec-out', 'screencap', '-p')); const mio = await ordina('ALBERO'), suo = JSON.parse(fs.readFileSync(path.join(MIS!, s.n + '__' + F + '.json'), 'utf8')).albero; fs.writeFileSync(path.join(FOTO!, s.n + '.json'), JSON.stringify(mio)); let a = 0, b = 0;
    const vale = (x: any): boolean => x.r[2] * x.r[3] > 0 && !/^(html|body|path|circle|rect|line|g|text|defs|stop|linearGradient|option|br|clipPath|ellipse|tspan)$/.test(x.t) && x.c[0] !== 'inline';
    const giu = (x: any, y: any, su: string, px: any, py: any): boolean => { const A = x.f.filter((q: any) => q && q.t), nome = x.t + (x.a.class ? '.' + x.a.class.split(' ').slice(0, 3).join('.') : x.a.id ? '#' + x.a.id : ''), k = su + ' > ' + nome, segna = (q: string, m: any): void => { const g = G.get(k + '  [' + q + ']') || { n: 0, e: '' }; g.n++; g.e ||= s.n + ' ' + m; G.set(k + '  [' + q + ']', g); }; if (!y) { if (vale(x)) { a++; segna('MANCA', ''); } return true; } let sotto = false; if (x.t !== 'svg') A.forEach((q: any, i: number) => { if (giu(q, y.f[i], nome, x, y)) sotto = true; }); if (!vale(x)) return sotto; a++; if (Math.max(...x.r.map((v: number, i: number) => Math.abs(v - y.r[i]))) <= TOLL) b++;
      const d = [x.r[0] - px.r[0] - y.r[0] + py.r[0], x.r[1] - px.r[1] - y.r[1] + py.r[1], x.r[2] - y.r[2], x.r[3] - y.r[3]], m = Math.abs(d[2]!) > TOLL || Math.abs(d[3]!) > TOLL, p = Math.abs(d[0]!) > TOLL || Math.abs(d[1]!) > TOLL; if (p || (m && !sotto)) segna((p ? 'posto ' : '') + (m ? 'misura' : ''), 'app ' + JSON.stringify(y.r) + ' sito ' + JSON.stringify(x.r)); return m; };
    giu(suo, mio, '', suo, mio); T += a; O += b; console.log(s.n + ': ' + b + '/' + a); break;
  } catch (x: any) { if (!prova) continue; male.push(s.n + ': ' + String(x.message).slice(0, 160)); console.log('NON APERTA ' + male[male.length - 1]); if (Date.now() - ultimo > 60000) console.log(adb('logcat', '-d', '-t', '60', '*:E').toString().slice(-2500)); }
}
for (const [k, g] of [...G].sort((x, y) => y[1].n - x[1].n).slice(0, +(process.env.RIGHE || 40))) console.log(g.n + '× ' + k + '\n      ' + g.e);
console.log(`\n${O} elementi al loro posto su ${T} (${(O / (T || 1) * 100).toFixed(1)}%), ${scene.length - male.length} scene aperte su ${scene.length}`); srv.close(); /* la spia del cloud vuole un cloud finto dentro alla pagina: la prova cloud.ts */
const ATTESE = /^spia-cloud-aperta:/; process.exit(male.some((x) => !ATTESE.test(x)) ? 1 : 0);
