/* LA MISURA DI RIFERIMENTO: apre le scene del sito e scrive, per ogni elemento, dove sta, quanto
   è grande e con che stile. È il metro con cui si confronta l'app (stile.ts, posti.ts).
     node prove/misura-sito.ts cartella [tel-chiaro|tel-scuro|…] [filtro] */
import fs from 'fs'; import path from 'path';
import { servi } from '../../prove/comune/servi.ts'; import lancia from '../../prove/comune/lancia.ts'; import apriScena from '../../prove/comune/apri-scena.ts'; import SCENE from '../../prove/comune/scene-occhio.ts';
const DOVE = path.resolve(process.argv[2]!), F = process.argv[3] || 'tel-chiaro', FILTRO = new RegExp(process.argv[4] || '.'); fs.mkdirSync(DOVE, { recursive: true });
const tel = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const FORME: any = { 'tel-chiaro': tel, 'tel-scuro': { ...tel, colorScheme: 'dark' }, 'tab-chiaro': { viewport: { width: 834, height: 1112 }, hasTouch: true, isMobile: true }, 'pc-chiaro': { viewport: { width: 1280, height: 800 }, hasTouch: true } };
const PROP = ['display', 'position', 'color', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'background-color', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'border-top-width', 'border-top-color', 'border-bottom-width', 'row-gap', 'column-gap', 'opacity', 'flex-grow', 'flex-shrink', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'white-space', 'z-index', 'order', 'text-transform', 'min-height', 'box-shadow', 'background-image', 'border-top-left-radius', 'transform', 'fill', 'stroke', 'font-family'];
const leggi = (PROP: string[]): any => {
  const giu = (e: any): any => {
    if (/^(SCRIPT|STYLE|HEAD|LINK|META)$/.test(e.tagName)) return null;
    const c = getComputedStyle(e), r = e.getBoundingClientRect(), a: any = {}; for (const x of e.attributes) a[x.name] = x.value;
    const o: any = { t: e.localName, a, r: [r.left, r.top, r.width, r.height].map((x) => Math.round(x * 10) / 10), c: PROP.map((p) => c.getPropertyValue(p)), f: [] };
    if ('value' in e && /input|textarea|select/.test(e.localName)) o.v = e.value;
    for (const n of e.childNodes) { if (n.nodeType === 3) { if (n.nodeValue) { const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); o.f.push(n.nodeValue.trim() ? { x: n.nodeValue, r: [q.left, q.top, q.width, q.height].map((x) => Math.round(x * 10) / 10) } : n.nodeValue); } } else if (n.nodeType === 1) { const x = giu(n); if (x) o.f.push(x); } }
    return o;
  };
  return { prop: PROP, y: scrollY, albero: giu(document.documentElement) };
};
const srv = await servi(0), b = await lancia(), coda = SCENE.filter((s: any) => FILTRO.test(s.n) && !s.url && (!s.solo || F.startsWith(s.solo))), male: string[] = []; let fatte = 0;
await Promise.all([0, 1, 2, 3].map(async () => { for (let s: any; (s = coda.shift());) {
  const c = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block', reducedMotion: 'reduce', ...FORME[F] }), err: string[] = [];
  try { const p = await apriScena(c, s, 'http://localhost:' + srv.address().port + '/', err); fs.writeFileSync(path.join(DOVE, s.n + '__' + F + '.json'), JSON.stringify(await p.evaluate(leggi, PROP))); if (process.env.FOTO) await p.screenshot({ path: path.join(DOVE, s.n + '__' + F + '.png') }); fatte++; } catch (x: any) { err.push(String(x.message).slice(0, 120)); }
  if (err.length) male.push(s.n + ': ' + err[0]); await c.close();
} }));
await b.close(); srv.close(); console.log(fatte + ' scene misurate' + (male.length ? '\n' + male.join('\n') : ''));
