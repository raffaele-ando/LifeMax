/* OGNI ELEMENTO STA DOVE STA NEL SITO? Apre le stesse scene nell'app (versione web del proiettore),
   e confronta posizione e misura di ogni elemento con quelle prese da misura-sito.ts.
     node prove/posti.ts pacco-web cartella-misure [filtro] [formato]      FOTO=cartella lascia le foto */
import fs from 'fs'; import path from 'path';
import { servi } from '../../prove/comune/servi.ts'; import lancia from '../../prove/comune/lancia.ts'; import SCENE from '../../prove/comune/scene-occhio.ts';
const [, , PACCO, MIS, FI = '.', F = 'tel-chiaro'] = process.argv, FOTO = process.env.FOTO || '', filtro = new RegExp(FI), TOLL = +(process.env.TOLL || 1.5);
const tel = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const FORME: any = { 'tel-chiaro': tel, 'tel-scuro': { ...tel, colorScheme: 'dark' }, 'tab-chiaro': { viewport: { width: 834, height: 1112 }, hasTouch: true, isMobile: true }, 'pc-chiaro': { viewport: { width: 1280, height: 800 }, hasTouch: true } };
if (FOTO) fs.mkdirSync(FOTO, { recursive: true });
/* i passi delle scene parlano alla pagina del sito: qui girano dentro alla nostra */
const DENTRO = `(t)=>{const W=globalThis.__pagina;const N=['window','document','localStorage','location','LM','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','Event','CustomEvent','MouseEvent','PointerEvent','KeyboardEvent','getComputedStyle','innerHeight','innerWidth','scrollTo','scrollBy'];let F;try{F=new Function(...N,'return ('+t+')')}catch{F=new Function(...N,t)}return F(W,W.document,W.localStorage,W.location,W.LM,W.HTMLInputElement,W.HTMLTextAreaElement,W.HTMLSelectElement,W.Event,W.CustomEvent,W.MouseEvent,W.PointerEvent,W.KeyboardEvent,W.getComputedStyle,W.innerHeight,W.innerWidth,W.scrollTo,W.scrollBy)}`;
const albero = (): any => { const W = (globalThis as any).__pagina, giu = (e: any): any => { const r = e.getBoundingClientRect(); return { t: e.localName, k: (e.getAttribute('class') || '') + (e.id ? '#' + e.id : ''), d: e.__s ? e.__s.display : '', r: [r.left, r.top, r.width, r.height].map((x: number) => Math.round(x * 10) / 10), f: e.childNodes.filter((n: any) => n.nodeType === 1 && n.localName !== 'head').map(giu) }; }; return giu(W.document.documentElement); };
const srv = await servi(0, PACCO), b = await lancia(), coda = SCENE.filter((s: any) => filtro.test(s.n) && !s.url && fs.existsSync(path.join(MIS!, s.n + '__' + F + '.json'))), esiti: any[] = [], male: string[] = [];
await Promise.all([0, 1, 2, 3].map(async () => { for (let s: any; (s = coda.shift());) {
  const c = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block', reducedMotion: 'reduce', ...FORME[F] }), p = await c.newPage(), err: string[] = []; await c.route((u: URL) => u.hostname !== 'localhost', (r: any) => r.abort()); p.setDefaultTimeout(8000); p.on('pageerror', (e: any) => err.push(String(e).slice(0, 160)));
  const fai = (t: string) => p.evaluate(`(${DENTRO})(${JSON.stringify(t.trim().replace(/[;\\s]+$/, ''))})`), URL = 'http://localhost:' + (srv.address() as any).port + '/index.html', pronta = () => p.waitForFunction(() => (globalThis as any).__pagina?.LM);
  try {
    await p.clock.install({ time: new Date((s.ora || '2026-08-18T10:30:00') + '+02:00') }); await p.goto(URL); await pronta();
    if (!s.nuovo) {
      await fai(`(()=>{localStorage.clear();LM.seedDemo();const st=LM.load();st.demoChiusa=${!s.banda};if(!${!!s.apertura}){['notte','giorno','checkin'].forEach((q)=>LM.segnaChiesto(LM.todayKey(),q));}LM.save();})()`);
      if (s.prima && s.prima !== '0') await fai(s.prima);
      if (s.apertura) await fai(`(()=>{const d=${new Date(s.ora + '+02:00').getTime() - 12 * 3600e3};localStorage.setItem('lifemax.visto',String(d));const st=LM.load();st.visto=d;LM.save();})()`);
      await p.reload(); await pronta(); await p.waitForTimeout(250); await fai(`location.hash='#/${s.h}'`);
    }
    await p.waitForTimeout(s.apertura ? 3200 : 900); for (const x of s.passi || []) { await fai(x); await p.waitForTimeout(s.attesa || 600); } if (s.avanti) { await p.clock.fastForward(s.avanti * 1000); await p.waitForTimeout(900); }
    const mio = await p.evaluate(albero), suo = JSON.parse(fs.readFileSync(path.join(MIS!, s.n + '__' + F + '.json'), 'utf8')).albero; let n = 0, ok = 0; const fuori: any[] = [];
    /* la causa, non la conseguenza: la posizione rispetto al padre, e la misura se non viene da un figlio */
    const conta2 = (a: any): boolean => a.r[2] * a.r[3] > 0 && a.t !== 'html' && a.t !== 'body' && a.c[0] !== 'inline' && !/^(path|circle|rect|line|g|text|defs|stop|linearGradient|option|br|clipPath|ellipse|tspan)$/.test(a.t);
    const giu = (a: any, x: any, su: string, pa: any, px: any): boolean => { const A = a.f.filter((q: any) => q && q.t), nome = a.t + (a.a.class ? '.' + a.a.class.split(' ').slice(0, 3).join('.') : a.a.id ? '#' + a.a.id : ''), k = su + ' > ' + nome; if (!x) { if (conta2(a)) { n++; fuori.push({ k, q: 'MANCA', m: '', s: a.r }); } return true; }
      if (A.length !== x.f.length) fuori.push({ k, q: 'FIGLI', m: x.f.length, s: A.length }); let sotto = false; if (a.t !== 'svg') A.forEach((q: any, i: number) => { if (giu(q, x.f[i], nome, a, x)) sotto = true; }); if (!conta2(a)) return sotto; n++;
      if (Math.max(...a.r.map((y: number, i: number) => Math.abs(y - x.r[i]))) <= TOLL) ok++;
      const d = [a.r[0] - pa.r[0] - (x.r[0] - px.r[0]), a.r[1] - pa.r[1] - (x.r[1] - px.r[1]), a.r[2] - x.r[2], a.r[3] - x.r[3]], mis = Math.abs(d[2]!) > TOLL || Math.abs(d[3]!) > TOLL, pos = Math.abs(d[0]!) > TOLL || Math.abs(d[1]!) > TOLL;
      if (x.r[2] === 0 && x.r[3] === 0) fuori.push({ k, q: 'INVISIBILE', m: x.r, s: a.r }); else if (pos || (mis && !sotto)) fuori.push({ k, q: (pos ? 'posto ' : '') + (mis ? 'misura' : ''), m: x.r, s: a.r, d: d.map((y) => Math.round(y * 10) / 10) }); return mis; };
    giu(suo, mio, '', suo, mio); esiti.push({ n: s.n, tot: n, ok, fuori, err });
    if (FOTO) await p.screenshot({ path: path.join(FOTO, s.n + '__' + F + '.png') });
  } catch (x: any) { male.push(s.n + ': ' + String(x.message).split('\n')[0]!.slice(0, 150) + (err[0] ? ' · ' + err[0] : '')); } await c.close();
} }));
await b.close(); srv.close(); esiti.sort((a, x) => a.ok / a.tot - x.ok / x.tot); const T = esiti.reduce((a, e) => a + e.tot, 0), O = esiti.reduce((a, e) => a + e.ok, 0);
const G = new Map<string, any>(); for (const e of esiti) { for (const x of e.err.slice(0, 1)) { const g = G.get('ERRORE ' + x) || { n: 0, es: [] }; g.n += 50; g.es.push(e.n); G.set('ERRORE ' + x, g); } for (const f of e.fuori) { const k = f.k + '  [' + f.q + ']', g = G.get(k) || { n: 0, es: [] }; g.n++; if (g.es.length < 1) g.es.push(e.n + ' app ' + JSON.stringify(f.m) + ' sito ' + JSON.stringify(f.s) + (f.d ? ' Δ ' + JSON.stringify(f.d) : '')); G.set(k, g); } }
const L = [...G].sort((a, x) => x[1].n - a[1].n); for (const [k, g] of L.slice(0, +(process.env.RIGHE || 45))) console.log(g.n + '× ' + k + '\n      ' + g.es.join(' ')); console.log(L.length + ' cause diverse');
if (male.length) console.log('NON APERTE ' + male.length + '\n  ' + male.slice(0, 12).join('\n  ')); console.log(`\n${O} elementi al loro posto su ${T} (${(O / T * 100).toFixed(1)}%), ${esiti.length} scene`);
