/* TOCCHI UNA SCELTA, E SI VEDE E SI SENTE QUALE HAI SCELTO.

   Linguette, pastiglie e interruttori fanno una cosa e dicono anche qual è quella in vigore.
   La seconda metà si dimenticava: cambiavi il tema e il comando indicava ancora quello di
   prima; rispondevi «sì» e il lettore di schermo leggeva due tasti identici. Adesso lo
   dicono i componenti (`src/componenti/`), e qui si tocca ogni scelta nell'app vera:

     · quello che si vede (`attivo`, `on`) e quello che si sente (`aria-pressed`,
       `aria-checked`) dicono sempre la stessa cosa, prima e dopo;
     · in una fila di linguette, dopo il tocco è accesa quella toccata, e solo lei;
     · un interruttore, toccato, cambia.

   node prove/schermate/scelte.ts */
import { apriCon, ferma } from '../comune/ferma.ts';
import lancia from '../comune/lancia.ts';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { SERVITO as RADICE } from '../comune/dove.ts';
const PORTA = 8797;
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };
let guai = 0;
const ok = (n: string, c: any, d?: string) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (d ? '  → ' + d : '')); };

/* dove ci sono scelte, e come ci si arriva */
const preme = (sel: string) => `{ const e = document.querySelector('${sel}'); if (e) e.click(); }`;
const POSTI: [string, string, string[]][] = [
  ['Giornata', 'giornata', []],
  ['Attività', 'inbox', []],
  ['Attività, da fare', 'inbox', [preme('[data-att="dafare"]'), `{ const c = document.querySelector('.agg input[type="text"]'); if (c) c.focus(); }`]],
  ['Rituali', 'rituali', [`document.querySelectorAll('.rit-riga[aria-expanded="false"]').forEach((e) => e.click());`]],
 ['Diario', 'plancia', [`{ const e = [...document.querySelectorAll('#vista .segmenti button, #vista .sez-nav a, #vista .sez-nav button')].find((x) => /Diario/.test(x.textContent)); if (e) e.click(); }`]],
  ['Andamento', 'plancia', [`{ const e = [...document.querySelectorAll('#vista .segmenti button, #vista .sez-nav a, #vista .sez-nav button')].find((x) => /Andamento|Tendenze/.test(x.textContent)); if (e) e.click(); }`]],
  ['Scoperte', 'esperimenti', [preme('[data-scop="registro"]')]],
  ['Scoperta', 'esperimenti', [preme('[data-scop="registro"]'), preme('[data-lezapri]')]],
  ['Aspetto', 'profilo', [preme('#imp-tutte'), preme('#imp-aspetto')]],
  ['Sonno e pasti', 'profilo', [preme('#imp-ritmo')]],
  ['Aree', 'profilo', [preme('#imp-aree')]],
  ['Promemoria', 'profilo', [preme('#imp-prom-come')]],
  ['Musica', 'profilo', [preme('#imp-tutte'), preme('#imp-musica')]],
  ['Scheda di un’attività', 'inbox', [preme('[data-att="dafare"]'), preme('[data-bkapri]')]]
];

/* ogni comando che sceglie, visibile, con quello che si vede e quello che si sente */
const LEGGI = `(() => [...document.querySelectorAll('.segmenti button, .segmenti a, .q-chip, .interr')].filter((e) => e.getClientRects().length && !e.disabled).map((e, i) => {
  e.setAttribute('data-scelta-n', i);
  const tipo = e.matches('.interr') ? 'interruttore' : e.matches('.q-chip') ? 'pastiglia' : 'linguetta';
  const sente = e.getAttribute('aria-checked') ?? e.getAttribute('aria-pressed') ?? (e.getAttribute('aria-current') ? 'true' : e.tagName === 'A' ? 'false' : null);
  const fila = e.parentElement;
  return { i, tipo, tag: e.tagName, vede: e.classList.contains('on') || e.classList.contains('attivo'), sente, nome: (e.getAttribute('aria-label') || e.textContent).replace(/\\s+/g, ' ').trim().slice(0, 40),
    accese: tipo === 'linguetta' ? [...fila.children].filter((x) => x.classList.contains('attivo')).length : 0 };
}))()`;

(async () => {
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url!.split('?')[0]); if (u === '/') u = '/index.html';
    fs.readFile(path.join(RADICE, u), (e, d) => { if (e) { r.statusCode = 404; r.end('x'); return; } r.setHeader('Content-Type', T[path.extname(u)] || 'application/octet-stream'); r.end(d); });
  });
  await new Promise((r: any) => srv.listen(PORTA, r));
  const b = await lancia(), ctx = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true });
  const conta = { linguetta: 0, pastiglia: 0, interruttore: 0 }, errori: string[] = [];
  for (const [nome, via, passi] of POSTI) {
    const apri = async () => {
      const p = await ctx.newPage(); p.on('pageerror', (e) => errori.push(nome + ': ' + e));
      await apriCon(p, 'http://localhost:' + PORTA + '/index.html', via, 'normali', () => p.evaluate(() => { localStorage.clear(); LM.seedDemo(); }));
      for (const s of passi) { await p.evaluate('(() => {' + s + '})()'); await ferma(p); }
      return p;
    };
    let p = await apri(); const prima: any[] = await p.evaluate(LEGGI);
    const firma = (l: any[]) => l.map((x) => x.tipo + x.nome).join('|');
    const storte: string[] = [];
    const guarda = (l: any[], quando: string) => l.forEach((x) => {
      /* una pastiglia senza stato fa una cosa e basta: allora non deve nemmeno accendersi */
      if (x.sente === null ? x.vede || x.tipo !== 'pastiglia' : (x.sente === 'true') !== x.vede) storte.push(quando + ' «' + x.nome + '» si vede ' + (x.vede ? 'accesa' : 'spenta') + ', si sente ' + x.sente);
      if (x.tipo === 'linguetta' && x.accese !== 1) storte.push(quando + ' la fila di «' + x.nome + '» ha ' + x.accese + ' accese');
    });
    guarda(prima, 'prima');
    for (const x of prima) {
      if (x.tag === 'A' || x.sente === null) continue;
      /* la stessa pagina finché le scelte sono quelle: si riapre solo se il tocco ha
         portato altrove */
      const adesso: any[] = await p.evaluate(LEGGI);
      if (firma(adesso) !== firma(prima)) { await p.close(); p = await apri(); await p.evaluate(LEGGI); }
      const era = ((await p.evaluate(LEGGI)) as any[])[x.i];
      await p.evaluate((i) => (document.querySelector('[data-scelta-n="' + i + '"]') as HTMLElement).click(), x.i); await ferma(p);
      const dopo: any[] = await p.evaluate(LEGGI), lei = dopo.find((y) => y.nome === x.nome && y.tipo === x.tipo && (y.i === x.i || dopo.length !== prima.length));
      conta[x.tipo]++;
      guarda(dopo, 'dopo «' + x.nome + '»');
      if (lei && x.tipo === 'linguetta' && !lei.vede) storte.push('toccata «' + x.nome + '», è accesa un’altra');
      if (lei && x.tipo === 'interruttore' && era && lei.vede === era.vede) storte.push('toccato «' + x.nome + '», non cambia');
      /* e si rimette com'era: spente tutte le altre, l'ultima area non si può spegnere */
      if (x.tipo === 'interruttore') { await p.evaluate((i) => (document.querySelector('[data-scelta-n="' + i + '"]') as HTMLElement | null)?.click(), x.i); await ferma(p); }
    }
    await p.close();
    ok(nome + ': ' + prima.length + ' scelte, si vedono e si sentono uguali', prima.length && !storte.length, [...new Set(storte)].slice(0, 4).join(' — '));
  }
  ok('ho toccato davvero linguette, pastiglie e interruttori', conta.linguetta >= 12 && conta.pastiglia >= 10 && conta.interruttore >= 8, JSON.stringify(conta));
  ok('nessun errore in pagina', !errori.length, errori.slice(0, 2).join(' · '));
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  await b.close(); srv.close(); process.exit(guai ? 1 : 0);
})();
