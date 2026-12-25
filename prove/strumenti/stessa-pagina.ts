/* LA STESSA PAGINA? — per riscrivere una schermata senza cambiarla.

   Apre ogni scena (comune/scene-occhio.ts) in due versioni del sito e le
   confronta ELEMENTO PER ELEMENTO: tag, classi, attributi, testi, ordine,
   valori dei campi, dove sta il fuoco, e i dati salvati. Poi, con `comandi`,
   tocca un comando per ogni tipo che incontra e confronta di nuovo: un comando
   rimasto senza filo non si vede in una foto.

   node prove/strumenti/stessa-pagina.ts CARTELLA-DI-PRIMA [comandi] [filtro] [formato]

   Dice le differenze, non se sono sbagliate: quelle volute si leggono e si
   lasciano. Non sta nella serie perché vuole una versione con cui confrontare. */
import http from 'http';
import fs from 'fs';
import path from 'path';
import lancia from '../comune/lancia.ts';
import apriScena from '../comune/apri-scena.ts';
import SCENE from '../comune/scene-occhio.ts';
const arg = process.argv.slice(2), PRIMA = path.resolve(arg.shift() || '.'), COMANDI = arg[0] === 'comandi' && !!arg.shift();
const FILTRO = arg[0] ? new RegExp(arg[0]) : null, FORM = arg[1] || 'tel';
import { SERVITO as DOPO } from '../comune/dove.ts';
const INSIEME = +(process.env.INSIEME || 3);
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const servi = (R) => new Promise((si) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(R, p), (e, d) => { if (e) { r.statusCode = 404; return r.end('x'); } r.setHeader('Content-Type', T[path.extname(p)] || 'application/octet-stream'); r.end(d); }); }).listen(0, () => si(s)); });
const tel = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const F = FORM === 'pc' ? { viewport: { width: 1280, height: 800 } } : tel;

/* il caso sempre uguale, e le animazioni spente: quello che resta diverso è vero */
const FERMO = () => { let a = 7; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const LEGGI = () => {
  const righe = [], salta = /^(SCRIPT|STYLE|LINK|META|TITLE|NOSCRIPT)$/, stile = (s) => s.split(';').map((x) => x.trim().replace(/\s*:\s*/, ':').replace(/\s+/g, ' ')).filter(Boolean).sort().join(';');
  const giu = (n, liv) => {
    if (n.nodeType === 3) { const t = n.data.replace(/\s+/g, ' '); if (!t) return; const u = righe[righe.length - 1]; if (u && u.testo && u.liv === liv) u.testo += t; else righe.push({ liv, testo: t }); return; }
    if (n.nodeType !== 1 || salta.test(n.tagName) || n.classList.contains('coriandolo') || n.classList.contains('vola-xp')) return;
    const a = [...n.attributes].map((x) => { let v = x.value; if (x.name === 'style') v = stile(n.style.cssText || v); if (x.name === 'class') v = v.trim().split(/\s+/).sort().join(' '); return v === '' && /^(style|class)$/.test(x.name) ? '' : x.name + '="' + v + '"'; }).filter((x) => x && !/^(value|checked|selected)=/.test(x)).sort().join(' ');
    const v = /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) ? ' valore=' + JSON.stringify(n.type === 'checkbox' || n.type === 'radio' ? n.checked : n.value) : '';
    righe.push({ liv, tag: '<' + n.tagName.toLowerCase() + (a ? ' ' + a : '') + v + '>' + (n === document.activeElement ? ' [fuoco]' : '') });
    /* un pannello chiuso non si vede e non si raggiunge: che cosa tiene in serbo non conta */
    if (n.hidden && /overlay/.test(n.className)) return;
    n.childNodes.forEach((x) => giu(x, liv + 1));
  };
  giu(document.body, 0);
  const st = window.LM ? JSON.parse(JSON.stringify(LM.load())) : {};
  return { pagina: righe.map((r) => (r.testo !== undefined ? (r.testo.trim() ? '  '.repeat(r.liv) + r.testo.trim() : '') : '  '.repeat(r.liv) + r.tag)).filter(Boolean), dati: st, dove: location.hash };
};
/* un comando per ogni «tipo»: stesso tag, stesse classi, stessi nomi di attributo */
const TIPI = () => [...document.querySelectorAll('button,a[href],input[type=checkbox],input[type=radio],select,summary,[role=button]')].filter((n) => n.getClientRects().length).map((n: any, i) => {
  if (n.disabled || /^https?:/.test(n.getAttribute('href') || '')) return null;
  const casa = n.closest('[id]:not([id="' + n.id + '"])');
  return { i, tipo: [n.tagName, n.id.replace(/\d+/g, '0'), (n.className.baseVal || n.className || '').toString().split(/\s+/).filter((c) => !/^(on|attiva|aperto|fatta|sel)$/.test(c)).sort().join('.'), [...n.attributes].map((a) => a.name).filter((x) => /^data-/.test(x)).sort().join(), casa ? casa.id : ''].join('|') };
}).filter(Boolean);
const TOCCA = (i) => { const n = [...document.querySelectorAll('button,a[href],input[type=checkbox],input[type=radio],select,summary,[role=button]')].filter((x) => x.getClientRects().length)[i]; if (!n) return 'manca'; if (n.tagName === 'SELECT') { n.selectedIndex = (n.selectedIndex + 1) % n.options.length; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); } else n.click(); return ''; };
/* gli id portano dentro il millisecondo in cui sono nati, e gli orari pure: si
   chiamano per ordine di comparsa, così due corse uguali danno due testi uguali */
const neutro = (r) => { const m = new Map(), f = (t) => t.replace(/(?:id|ses-|es-)m[a-z0-9]{9,}/g, (x) => { if (!m.has(x)) m.set(x, 'ID' + m.size); return m.get(x); }).replace(/\b1[678]\d{11}\b/g, 'ORA').replace(/(\|[^"|]*)\|[a-z0-9]{4,8}(?=")/g, '$1|IMPRONTA').replace(/(id="|url\(#)(?:lg|sg|il)[\w:]*/g, '$1SFUMATURA').replace(/\b(?:vista-enter|anim-[ab]|sez-enter) ?/g, '').replace(/ +(?=")/g, '').replace(/\d\d:\d\d:\d\d\.\d{3}/g, 'ISTANTE').replace(/^( *LifeMax — registro per).*/, '$1');
  const pagina = r.pagina.map(f), chiavi = (d) => (Array.isArray(d) ? d.map(chiavi) : d && typeof d === 'object' ? Object.fromEntries(Object.entries(d).filter(([k]) => !/^(updatedAt|orologi|_o|lapidi|visto|esempio|ts|doneAt|at|creato|creatoIl|inizio|fine)$/.test(k)).map(([k, v]) => [k, chiavi(v)])) : d);
  return { ...r, pagina, dati: f(JSON.stringify(chiavi(r.dati), null, 1)).split('\n'), errori: r.errori.map(f) }; };
const diverse = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return '\n      prima: ' + (a[i] || '(niente)').trim().slice(0, 260) + '\n      dopo:  ' + (b[i] || '(niente)').trim().slice(0, 260); return ''; };

(async () => {
  const b = await lancia(), srv = [await servi(PRIMA), await servi(DOPO)], siti = srv.map((s: any) => 'http://localhost:' + s.address().port + '/');
  const apri = async (k, s, tocco) => {
    const errori = [], c = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block', reducedMotion: 'reduce', ...F });
    try {
      await c.addInitScript(FERMO); const p = await apriScena(c, s, siti[k], errori);
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      const tipi = tocco === undefined && COMANDI && k === 0 ? await p.evaluate(TIPI) : null;
      if (tocco !== undefined) { const r = await p.evaluate(TOCCA, tocco); if (r) errori.push('comando ' + r); await p.waitForTimeout(700); }
      return { ...(await p.evaluate(LEGGI)), errori, tipi };
    } catch (x) { return { pagina: [], dati: {}, errori: errori.concat(String(x.message || x).split('\n')[0]) }; } finally { await c.close(); }
  };
  const confronta = (x, y) => { const A = neutro(x), B = neutro(y); const e = diverse(A.errori, B.errori); if (e) return 'errori' + e; const p = diverse(A.pagina, B.pagina); if (p) return 'pagina' + p; if (A.dove !== B.dove) return 'indirizzo ' + A.dove + ' / ' + B.dove; const q = diverse(A.dati, B.dati); return q ? 'dati' + q : ''; };
  const visti = new Set(), giri = SCENE.filter((s) => !s.url && !s.trascina && (!FILTRO || FILTRO.test(s.n)) && (!s.solo || s.solo === FORM)); let guai = 0, tocchi = 0, scene = 0; const lista: any[] = giri.map((s) => ({ s }));
  await Promise.all(Array.from({ length: INSIEME }, async () => {
    for (let g; (g = lista.shift());) {
      const [A, B] = await Promise.all([apri(0, g.s, g.tocco), apri(1, g.s, g.tocco)]), d = confronta(A, B);
      if (d) { guai++; console.log('  KO  ' + g.s.n + (g.tipo ? ' → ' + g.tipo : '') + ': ' + d); }
      if (g.tocco === undefined) { scene++; for (const t of A.tipi || []) if (!visti.has(t.tipo)) { visti.add(t.tipo); lista.push({ s: g.s, tocco: t.i, tipo: t.tipo }); } } else tocchi++;
    }
  }));
  await b.close(); srv.forEach((s: any) => s.close());
  console.log((guai ? '\n>>> ' + guai + ' DIFFERENZE' : '\n>>> STESSA PAGINA') + ' su ' + scene + ' scene e ' + tocchi + ' comandi');
  process.exit(guai ? 1 : 0);
})();
