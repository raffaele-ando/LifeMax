/* LE ICONE IN MOVIMENTO, nell'app vera.
   Due metà. La prima mette tutte le icone su un foglio bianco e ne guarda i pezzi: dove
   stanno a riposo, accesi e durante la scena. La seconda apre l'app e tocca la barra, le
   linguette e un interruttore. Le regole sono in docs/design.md, «Le icone».

   node prove/design/icone-in-moto.ts */
import fs from 'fs';
import http from 'http';
import path from 'path';
import { stripTypeScriptTypes } from 'node:module';
import lancia from '../comune/lancia.ts';
import { RAMO } from '../comune/dove.ts';
import { DISEGNI, disegnoFinito } from '../../strumenti/segni/disegna.ts';
import { CORSIA, SCENE, STATI, punto } from '../../src/gesti/icone.ts';

let guai = 0;
const ok = (nome, cond, det?) => { if (!cond) guai++; console.log('  ' + (cond ? 'ok  ' : 'KO  ') + nome + (det ? '  → ' + det : '')); };
console.log('LE ICONE IN MOVIMENTO\n');

/* ---------- una freccia va dove punta ---------- */
{
  /* il posto della punta deve stare sempre sulla corsia, o sul suo tratto dritto di partenza */
  const sulla = Array.from({ length: 1201 }, (_, i) => punto(CORSIA, i / 1200)); let max = 0, corre = 0, prima = null;
  for (let q = 0; q <= 1.0001; q += .005) {
    const o = STATI.refresh[2].corsa(Math.min(1, q)), x = 20.3 + (o.x || 0), y = 6 + (o.y || 0);
    const d = Math.min(...sulla.map((p) => Math.hypot(p.x - x, p.y - y)), y === 6 && x >= 15.3 && x <= 20.3 ? 0 : 99); max = Math.max(max, d);
    if (prima && q < .995) corre += Math.hypot(x - prima[0], y - prima[1]); prima = [x, y];
  }
  ok('Abitudini: la punta non esce mai dal suo percorso', max < .06, 'scarto massimo ' + max.toFixed(3) + ' su 24');
  ok('e lo percorre davvero', corre > 30, corre.toFixed(0) + ' unità');
}

const b = await lancia(), errori = [];
/* ---------- il foglio ---------- */
{
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); p.on('pageerror', (e) => errori.push(e.message));
  const modulo = stripTypeScriptTypes(fs.readFileSync(path.join(RAMO, 'src', 'gesti', 'icone.ts'), 'utf8')) + '\nwindow.M = { STATI, SCENE, statoIcona, muoviIcona, durataStato };';
  await p.setContent('<style>svg{overflow:visible}[data-p]{transform-box:view-box;transform-origin:12px 12px}#z{display:grid;grid-template-columns:repeat(16,60px);line-height:0}</style><div id="z"></div>');
  await p.addScriptTag({ type: 'module', content: modulo }); await p.waitForFunction(() => (window as any).M);
  await p.evaluate((D) => { document.getElementById('z').innerHTML = Object.entries(D).map(([n, d]) => `<svg data-n="${n}" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.67" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`).join(''); }, Object.fromEntries(Object.keys(DISEGNI).map((n) => [n, disegnoFinito(n)])));
  /* quanto un pezzo visibile sta dentro al suo quadrato, misurato lungo la linea vera: il
     riquadro di un pezzo ruotato è più grande di lui */
  await p.evaluate(() => { (window as any).bordo = (s) => { const r = s.getBoundingClientRect(), k = 24 / r.width; let m = 99; for (const e of s.querySelectorAll('path, circle, ellipse')) { let v = 1; for (let x = e; x !== s; x = x.parentElement) v *= +getComputedStyle(x).opacity; if (v < .3) continue; const L = e.getTotalLength(), M = e.getScreenCTM(); for (let i = 0; i <= 40; i++) { const q = e.getPointAtLength(L * i / 40).matrixTransform(M); m = Math.min(m, (q.x - r.left) * k, (q.y - r.top) * k, (r.right - q.x) * k, (r.bottom - q.y) * k); } } return m; }; });
  const fuori = (m) => p.evaluate((m) => [...document.querySelectorAll('svg')].map((s) => [s.dataset.n, (window as any).bordo(s)]).filter((x) => x[1] < m).map((x) => x[0] + ' ' + x[1].toFixed(1)), m);
  /* quanti punti cambiano davvero: le sfumature dei bordi oscillano di poco da sole */
  const diversi = (a, z) => p.evaluate(async ([a, z]) => { const q = await Promise.all([a, z].map(async (x) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + x)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; })); let n = 0; for (let i = 0; i < q[0].length; i += 4) if (Math.abs(q[0][i] - q[1][i]) > 48) n++; return n; }, [a.toString('base64'), z.toString('base64')]);
  /* 0,9 in unità del disegno è mezza linea: di più, la linea verrebbe tagliata dal bordo */
  let f = await fuori(.85); ok('a riposo ogni pezzo sta nel suo quadrato', !f.length, f.join(', ') || Object.keys(DISEGNI).length + ' icone');
  const prima = await p.locator('#z').screenshot();
  await p.evaluate(() => { for (const s of document.querySelectorAll('svg')) if ((window as any).M.STATI[(s as any).dataset.n]) (window as any).M.statoIcona(s, true, true); });
  f = await fuori(.5); ok('e da accesa pure', !f.length, f.join(', ') || Object.keys(STATI).length + ' accese');
  const accesa = await p.locator('#z').screenshot();
  { const n = await diversi(prima, accesa); ok('accesa si vede che è accesa', n > 1500, n + ' punti cambiati'); }
  await p.evaluate(() => { for (const s of document.querySelectorAll('svg')) if ((window as any).M.STATI[(s as any).dataset.n]) (window as any).M.statoIcona(s, false, true); });
  { const n = await diversi(prima, await p.locator('#z').screenshot()); ok('spenta torna com’era', n < 12, n + ' punti diversi'); }
  /* tutte insieme, toccate quattro volte di fila */
  const n = await p.evaluate(async () => { const M = (window as any).M, s = [...document.querySelectorAll('svg')]; let max = 0; for (let i = 0; i < 4; i++) { s.forEach((x) => M.muoviIcona(x)); max = Math.max(max, document.getAnimations().length); await new Promise((r) => setTimeout(r, 90)); } return [s.filter((x) => x.getAnimations({ subtree: true }).length).length, max]; });
  ok('al tocco si muovono tutte', n[0] === Object.keys(DISEGNI).length, n[0] + ' su ' + Object.keys(DISEGNI).length);
  const pezzi = Object.keys(STATI).reduce((t, k) => t + STATI[k].length, 0) + Object.keys(SCENE).reduce((t, k) => t + SCENE[k]().reduce((u, x) => u + x.p.length, 0), 0);
  ok('e i tocchi veloci non si accumulano', n[1] <= pezzi, n[1] + ' animazioni insieme, pezzi ' + pezzi);
  /* una scena non deve uscire troppo dal suo posto, se no copre la scritta accanto */
  await p.waitForTimeout(300); let largo = -9, chi = '';
  for (let i = 0; i < 6; i++) { const x = await p.evaluate(() => [...document.querySelectorAll('svg')].map((s) => [-(window as any).bordo(s), s.dataset.n] as [number, string]).sort((a, b) => b[0] - a[0])[0]) as [number, string]; if (x[0] > largo) { largo = x[0]; chi = x[1]; } await p.waitForTimeout(60); }
  ok('durante la scena nessun pezzo se ne va lontano', largo < 9, chi + ' esce di ' + largo.toFixed(1) + ' su 24');
  await p.waitForFunction(() => !document.getAnimations().length && ![...document.querySelectorAll('svg')].some((s) => s.getAnimations({ subtree: true }).length), null, { timeout: 6000 }); await p.waitForTimeout(1400);
  const dopo = await p.locator('#z').screenshot();
  { const n = await diversi(prima, dopo); ok('finita la scena ogni icona è identica a prima', n < 12, n + ' punti diversi'); }
  await p.close();
}

/* ---------- l'app ---------- */
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(RAMO, 'sito', u), (e, d) => { if (e) { r.statusCode = 404; r.end(); return; } r.setHeader('Content-Type', T[path.extname(u)] || 'application/octet-stream'); r.end(d); }); });
await new Promise((r: any) => srv.listen(0, r)); const SITO = 'http://localhost:' + (srv.address() as any).port + '/';
async function apri(opz = {}, prima = '') {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'it-IT', serviceWorkers: 'block', ...opz }), p = await c.newPage(); p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(SITO); await p.waitForFunction(() => (window as any).LM); await p.evaluate((x) => { const LM = (window as any).LM; LM.seedDemo(); const s = LM.load(); s.demoChiusa = true; if (x) s.profilo.effetti = x; LM.save(); location.hash = '#/oggi'; }, prima); await p.reload(); await p.waitForSelector('.tabbar .attivo'); await p.waitForTimeout(900); return p;
}
const inMoto = (p) => p.evaluate(() => [...document.querySelectorAll('svg.ico[data-n]')].filter((s) => s.getAnimations({ subtree: true }).some((a) => (a.effect as KeyframeEffect).target !== s)).map((s: any) => s.dataset.n));
const stati = (p, dove) => p.evaluate((d) => [...document.querySelectorAll(d + ' svg.ico[data-stato]')].map((s: any) => s.dataset.n + ':' + s.dataset.stato), dove);
{
  const p = await apri();
  ok('all’apertura non si muove niente', !(await inMoto(p)).length, (await inMoto(p)).join(', '));
  ok('nella barra è accesa solo la pagina in cui sei', (await stati(p, '.tabbar')).join() === 'target:acceso,lista:riposo,dashboard:riposo', (await stati(p, '.tabbar')).join(' '));
  const freccia = () => p.evaluate(() => +getComputedStyle(document.querySelector('.tabbar svg[data-n="target"] [data-p="3"]')).opacity);
  ok('la freccia è piantata nel bersaglio', await freccia() === 1);
  await p.tap('.tabbar button[data-vai="inbox"]'); await p.waitForTimeout(60);
  const m = await inMoto(p); ok('al tocco si muovono la voce che si accende e quella che si spegne', m.includes('lista') && m.every((x) => ['lista', 'target'].includes(x)), [...new Set(m)].join(', '));
  await p.waitForTimeout(1300);
  ok('e la freccia se n’è andata', await freccia() === 0 && (await stati(p, '.tabbar')).join() === 'target:riposo,lista:acceso,dashboard:riposo', (await stati(p, '.tabbar')).join(' '));
  await p.tap('[data-att="abitudini"]'); await p.waitForTimeout(500); ok('le frecce di Abitudini corrono', (await inMoto(p)).includes('refresh')); await p.waitForTimeout(1000);
  ok('e la linguetta resta accesa', (await stati(p, '.segmenti')).includes('refresh:acceso'), (await stati(p, '.segmenti')).join(' '));
  for (const v of ['oggi', 'plancia', 'inbox', 'oggi']) { await p.tap('.tabbar button[data-vai="' + v + '"]'); await p.waitForTimeout(70); }
  await p.waitForTimeout(1500); ok('cambiando pagina in fretta resta accesa quella giusta', (await stati(p, '.tabbar')).join() === 'target:acceso,lista:riposo,dashboard:riposo' && await freccia() === 1 && !(await inMoto(p)).length, (await stati(p, '.tabbar')).join(' '));
  await p.context().close();
}
for (const [nome, opz, eff] of [['riduci movimento', { reducedMotion: 'reduce' }, ''], ['«Animazioni» spente', {}, 'minimi']] as [string, any, string][]) {
  const p = await apri(opz, eff); await p.tap('.tabbar button[data-vai="inbox"]'); await p.waitForTimeout(80);
  ok('con ' + nome + ' lo stato cambia, da fermo', !(await inMoto(p)).length && (await stati(p, '.tabbar')).includes('lista:acceso'), (await stati(p, '.tabbar')).join(' ')); await p.context().close();
}
ok('nessun errore in pagina', !errori.length, errori.slice(0, 3).join(' | '));
await b.close(); srv.close();
console.log(guai ? '\n>>> ' + guai + (guai > 1 ? ' PROBLEMI' : ' PROBLEMA') : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
