/* L'OCCHIO — ogni schermata, ogni pannello e gli stati che di solito non si
   guardano, aperti uno per uno e misurati con criteri che vengono da fuori
   (WCAG 2.2, le abitudini dei telefoni) e non dalle regole dell'app.

   Nasce dalla revisione di dicembre 2026 (docs/revisioni/giro-6): le prove di
   design erano verdi e nella review della sera i voti erano larghi 17px,
   l'anello del timer era quadrato e partiva da ore 9, i pannelli lunghi
   perdevano la maniglia. Erano cose che nessuna prova guardava.

   node prove/strumenti/foto.ts                          la prova: telefono, 320px, computer
   FOTO=cartella node prove/strumenti/foto.ts formati [filtro]   anche le foto
   formati: tel-chiaro tel-scuro tab-chiaro pc-chiaro pc-scuro stretto grande zoom */
/* ALTRO DA SAPERE

   ogni schermata, ogni pannello e gli stati che di solito non si guardano (primo avvio,
   messaggi, spia del cloud, timer a metà e finito, liste piene, testi lunghissimi), a
   390, 320 e 1280 px. Misura con criteri che vengono da fuori — contrasto, 24×24, campi
   da 16px, nomi, pagina che non esce di lato — e fa un controllo suo dove si era rotto
   qualcosa: i voti della sera, la maniglia dei pannelli, le ore della settimana, il Tab
   nel timer.

   Con `FOTO=cartella` lascia anche gli screenshot. Le scene stanno in
   `comune/scene-occhio.ts`: una schermata nuova va aggiunta lì. */
import { servi } from '../comune/servi.ts';
import fs from 'fs';
import path from 'path';
import { SERVITO as R } from '../comune/dove.ts';
import lancia from '../comune/lancia.ts';
import SCENE from '../comune/scene-occhio.ts';
import misura from '../comune/misura.ts';
import apriScena from '../comune/apri-scena.ts';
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
(async () => {
  const srv = await servi(0, R); const SITO = 'http://localhost:' + srv.address().port + '/';
  if (OUT) fs.mkdirSync(OUT, { recursive: true }); const b = await lancia();
  for (const f of FORM) {
    const code = SCENE.filter((s) => (!FILTRO || FILTRO.test(s.n)) && (!s.solo || f.startsWith(s.solo))), esito = {};
    await Promise.all([0, 1, 2].map(async () => {
      for (let s; (s = code.shift());) {
        const e: any = esito[s.n] = { errori: [], foto: [] };
        const c = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', serviceWorkers: 'block', ...F[f] });
        try {
          const p = await apriScena(c, s, SITO, e.errori), fermo = (ms) => p.waitForTimeout(ms);
          const scatta = async (i) => { if (!OUT) return; const nome = s.n + (i ? '-' + (i + 1) : '') + '__' + f + '.png'; await p.screenshot({ path: path.join(OUT, nome) }); e.foto.push(nome); };
          await scatta(0); e.misure = await p.evaluate(misura); if (s.guarda) e.guarda = await p.evaluate(s.guarda); if (s.tasti) { const fuori = []; for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); const d = await p.evaluate((q) => { const a = document.activeElement; return a && a.closest(q) ? '' : (a ? a.tagName + '#' + a.id + '.' + a.className : 'niente'); }, s.tasti); if (d) fuori.push(d); } e.guarda = fuori.length ? 'col Tab si esce: ' + fuori[0] : ''; }
          if (OUT && s.scorri && !/scuro/.test(f)) for (let i = 1; i < 7; i++) { const ok = await p.evaluate(() => { const sh = document.querySelector('#sheet-overlay:not([hidden]) .sheet-corpo'); const ob = document.querySelector('#onboarding-root .bv'); const x = [sh, ob, document.scrollingElement].find((y) => y && y.scrollHeight > y.clientHeight + 4 && /auto|scroll|visible/.test(getComputedStyle(y).overflowY)); if (!x) return false; const a = x.scrollTop; x.scrollTo({ top: a + (x === document.scrollingElement ? innerHeight - 190 : x.clientHeight - 60), behavior: 'instant' }); return x.scrollTop > a + 3; }); if (!ok) break; await fermo(250); await scatta(i); }
        } catch (x) { e.errori.push(String(x.message || x).split('\n')[0].slice(0, 220)); }
        await c.close();
      }
    }));
    if (OUT) fs.writeFileSync(path.join(OUT, 'esito-' + f + '.json'), JSON.stringify(esito, null, 1));
    const E = Object.entries(esito), foto = E.reduce((a, [, e]: any) => a + e.foto.length, 0);
    console.log('\n' + f + ': ' + E.length + ' scene' + (foto ? ', ' + foto + ' foto' : ''));
    const chi = (k) => E.flatMap(([n, e]: any) => [].concat((e.misure || {})[k] || []).filter((x) => !PASSA.test(x)).map((x) => n + ': ' + x));
    const di = (n, l) => ok(n, !l.length, l.length + ' · ' + l.slice(0, 4).join(' | '));
    di('ogni scena si apre ed è quella che dice il nome', E.filter(([, e]: any) => e.errori.length).map(([n, e]: any) => n + ': ' + e.errori[0]));
    di('le scritte si leggono (contrasto 4,5:1, o 3:1 se grandi)', chi('contrasto'));
    di('la pagina non esce di lato', chi('largo'));
    di('ogni comando e ogni campo ha un nome', chi('senzaNome'));
    di('niente testo attaccato al bordo della sua riga', chi('attaccati'));
    di('quello che è un cerchio si disegna tondo', chi('quadrati').filter((x) => /anello|timer-interno|me-pallino|me-punti|badge-punto|punto-vivo| i 6px/.test(x)));
    if (!/pagina/.test(process.argv[3] || '')) di('i comandi sono almeno 24×24', chi('piccoli').filter((x) => !/^pagina-/.test(x)));
    if (F[f].isMobile) di('i campi sono da 16px (sotto, l’iPhone ingrandisce la pagina)', chi('campi'));
    di('i controlli scritti per una scena sola', E.filter(([, e]: any) => e.guarda).map(([n, e]: any) => n + ': ' + e.guarda));
  }
  await b.close(); srv.close();
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  process.exit(guai ? 1 : 0);
})();
