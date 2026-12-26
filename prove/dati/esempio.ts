/* «TOGLI I DATI DI ESEMPIO» — solo l'esempio, e con la prova.

   È successo davvero: l'esempio caricato l'11 novembre 2026 era finito in un
   account, il tasto ne aveva tolto una parte, e nove giorni inventati erano
   rimasti fra quelli veri perché nel frattempo due testi erano cambiati
   («30′» → «30 min»). E allo stesso tempo il tasto portava via cose vere che
   avevano solo lo stesso testo.

   LE COSE CHE CERCA
    1. l'esempio che si carica è sempre quello, valore per valore: chi ce l'ha
       già fra i suoi dati si riconosce solo se il generatore non cambia
    2. i nove giorni rimasti (testi di prima) se ne vanno tutti
    3. le cose vere restano: stesso testo, stesse ore tonde, un voto cambiato
       a mano, una sera riscritta, un giorno misto
    4. prima di togliere si dice quali giorni; il backup riporta tutto com'era
    5. un account senza esempio non trova niente

   node prove/dati/esempio.ts     (CHROMIUM=/percorso/di/chrome se serve)  */
import { SERVITO } from '../comune/dove.ts';
import lancia from '../comune/lancia.ts';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const RADICE = process.env.RADICE || SERVITO;
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const PORTA = +process.env.PORTA || 8877, FOTO = process.env.FOTO || '';
const GIORNI = ['2026-09-19', '2026-09-28', '2026-10-03', '2026-10-19', '2026-10-22', '2026-10-25', '2026-10-26', '2026-10-30', '2026-11-08'];
/* l'esempio caricato l'11 novembre 2026, com'era il 23 dicembre 2026. Se
   cambia, chi ha ancora l'esempio di prima non si riconosce più: un testo
   nuovo va in TESTI_DI_PRIMA, l'ordine del generatore non si tocca. */
const IMPRONTA = '80cb40570b5dcac70dcf7beb';
/* i testi cambiati nel tempo, letti da dove stanno: nuovo → com'era scritto */
const CAMBIATI: [string, string[]][] = [...fs.readFileSync(path.join(import.meta.dirname, '../../src/dati/esempio.ts'), 'utf8').matchAll(/^  '([^']+)': \[('.*')\],?$/gm)].map((m) => [m[1], m[2].slice(1, -1).split("', '")]);
/* `quanti` passi indietro: 0 è il testo di oggi */
const indietro = (json: string, quanti: number) => CAMBIATI.reduce((t, [nuovo, prima]) => t.split(JSON.stringify(nuovo)).join(JSON.stringify(prima[Math.min(quanti, prima.length) - 1] ?? nuovo)), json);
let guai = 0;
const ok = (n, c, d?: any) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (!c && d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const ordina = (x) => Array.isArray(x) ? x.map(ordina) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, ordina(x[k])])) : x;

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(RADICE, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'text/plain' }); r.end(d); });
  }).listen(PORTA);
  const b = await lancia();
  const errori = [];
  const apri = async (quando) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTO ? 2 : 1, timezoneId: 'Europe/Rome', locale: 'it-IT', hasTouch: true, isMobile: true });
    const p = await c.newPage(); p.on('pageerror', (e) => errori.push(e.message));
    await p.clock.setFixedTime(new Date(quando));
    await p.goto('http://localhost:' + PORTA + '/'); await p.waitForFunction(() => window.LM && LM.load());
    return p;
  };

  console.log('\n1. L’ESEMPIO È SEMPRE QUELLO');
  const p = await apri('2026-11-10T23:15:56Z');
  const nato = await p.evaluate(() => {
    const vero = Math.random; let n = 0; Math.random = () => { n = (n * 16807 + 11) % 2147483647; return 0.1 + n / 2147483647 * 0.8; };
    LM.seedDemo(); Math.random = vero;
    const s = JSON.parse(JSON.stringify(LM.load())), solo = {};
    ['azioni', 'inbox', 'backlog', 'abitudini', 'checkins', 'esperimenti', 'lezioni', 'valutazioni', 'minuti', 'reviewSera', 'reviewSettimana', 'pianoMattina', 'xp', 'xpPerGiorno'].forEach((k) => { solo[k] = s[k]; });
    return { solo, tutto: s };
  });
  const senzaId = JSON.parse(JSON.stringify(nato.solo), (k, v) => (k === 'id' && typeof v === 'string' ? v.slice(16) : v));
  const h = crypto.createHash('sha256').update(JSON.stringify(ordina(senzaId))).digest('hex').slice(0, 24);
  if (process.env.SOLO_IMPRONTA) { console.log(h); await b.close(); srv.close(); return; }
  ok('valore per valore', h === IMPRONTA, h);

  /* L'ACCOUNT COM'ERA: dell'esempio restano nove giorni, coi testi di prima,
     e in mezzo c'è la vita vera */
  const account = (extra?: any) => {
    const e = JSON.parse(indietro(JSON.stringify(nato.solo), 9));
    const tieni = (m, f?: any) => Object.fromEntries(Object.entries(m).filter(([g, v]) => GIORNI.includes(g) && (!f || f(v))));
    const ts = (g, h2) => new Date(g + 'T' + h2 + ':00+02:00').getTime();
    const vere = {
      azioni: [
        { id: 'idmrz3ihp7sokxdl', testo: 'Mettere su Vinted i pantaloni', data: '2026-07-24' },
        { id: 'idmujqbbvoi5oiod', testo: 'Recuperare i corsi di ingegneria gestionale', data: '2026-09-27' },
        { id: 'idmujqbbvoi5oi21', testo: 'Ripasso attivo con flashcard (30 min)', data: '2026-09-21' },
        { id: 'idmujqbbvoi5oi22', testo: 'Chiamare i nonni', data: '2026-10-22' }
      ].map((a) => Object.assign({ areaId: 'altro', ifThen: '', mit: false, done: true, doneAt: ts(a.data, '12:34'), creata: ts(a.data, '08:00'), ora: null, durata: null, passoDi: null }, a)),
      backlog: [{ id: 'idmrzpemkc34yfdd', testo: 'Scrivere i primi 30 script per Agorà', areaId: 'founder', creata: ts('2026-07-25', '03:42') }],
      checkins: [{ data: '2026-10-01', ts: ts('2026-10-01', '13:00'), energia: 3, focus: 3, umore: 3, contesto: '' }],
      minuti: { '2026-10-01': { studio: 50 }, '2026-10-05': { studio: 25, salute: 50 } }, valutazioni: { '2026-10-01': { studio: 4 }, '2026-10-05': { studio: 4, salute: 3 } },
      reviewSera: { '2026-10-01': { vittoria: 'Ho studiato', blocco: 'Troppe cose in lista, paralisi da scelta', shutdown: true, ts: ts('2026-10-01', '21:00') } }
    };
    const s = {
      azioni: e.azioni.filter((a) => GIORNI.includes(a.data) && /flashcard/.test(a.testo)).concat(vere.azioni), backlog: vere.backlog, checkins: vere.checkins,
      minuti: Object.assign(tieni(e.minuti), vere.minuti), valutazioni: Object.assign(tieni(e.valutazioni), vere.valutazioni),
      reviewSera: Object.assign(tieni(e.reviewSera, (v) => /90′/.test(v.vittoria)), vere.reviewSera), xpPerGiorno: Object.assign(tieni(e.xpPerGiorno), { '2026-10-01': 13 })
    };
    if (extra) extra(s);
    return { s, vere };
  };
  const metti = (q, s) => q.evaluate((x) => {
    const st = LM.load(); ['inbox', 'abitudini', 'esperimenti', 'lezioni'].forEach((k) => { st[k] = []; }); st.reviewSettimana = {}; st.pianoMattina = {}; st.cancellati = [];
    Object.assign(st, x); st.esempio = null; st.demo = false; st.onboarded = true; st.profilo.visione = ''; st.xp = 1000; LM.save();
  }, s);
  const CAMPI = ['azioni', 'backlog', 'checkins', 'minuti', 'valutazioni', 'reviewSera', 'reviewSettimana', 'pianoMattina', 'xpPerGiorno'];
  const leggi = (q) => q.evaluate((c) => { const s = JSON.parse(JSON.stringify(LM.load())); return Object.fromEntries(c.map((k) => [k, s[k]])); }, CAMPI);
  const uguali = (a, b2) => JSON.stringify(ordina(a)) === JSON.stringify(ordina(b2));

  console.log('\n2. I NOVE GIORNI RIMASTI');
  const q = await apri('2026-12-23T18:40:00Z'); const { s: com, vere } = account(); await metti(q, com);
  const prima = await leggi(q);
  ok('nell’account ci sono sei attività, tre sere e nove giorni inventati', prima.azioni.length === 10 && Object.keys(prima.reviewSera).length === 4 && Object.keys(prima.minuti).length === 11, [prima.azioni.length, Object.keys(prima.reviewSera), Object.keys(prima.minuti).length]);
  const d = await q.evaluate(() => LM.descriviEsempio());
  ok('li trova tutti e nove, e sa quando sono stati caricati', JSON.stringify(d.gruppi.map((g) => g.chiave)) === JSON.stringify(GIORNI) && d.caricato.join() === '2026-11-11', d);
  await q.evaluate(() => { location.hash = '#/profilo'; }); await q.waitForTimeout(500);
  await q.getByText('Impostazioni', { exact: true }).first().click(); await q.waitForTimeout(700);
  await q.evaluate(() => document.querySelector('#imp-togli-esempio').click()); await q.waitForTimeout(600);
  const vede = await q.evaluate(() => [...document.querySelectorAll('.es-gruppo')].map((x) => [x.dataset.esempio, x.innerText.replace(/\s+/g, ' ')]));
  const di = Object.fromEntries(vede);
  ok('si vedono tutti i giorni che se ne vanno, uno per uno', JSON.stringify(vede.map((x) => x[0])) === JSON.stringify(GIORNI), vede.map((x) => x[0]));
  ok('con dentro ogni cosa: attività, ore, voti, frasi', /Ripasso attivo con flashcard \(30′\) Fatta/.test(di['2026-10-25']) && /Studio e università \d+ minuti · voto \d su 5/.test(di['2026-10-25']) && /Fine giornata, ostacoli Troppe cose in lista, paralisi da scelta/.test(di['2026-10-26']) && /Finita la sessione da 90′/.test(di['2026-10-26']), di['2026-10-25'] + ' | ' + di['2026-10-26']);
  ok('le cose tue non compaiono', !/nonni|Vinted|gestionale/.test(JSON.stringify(vede)));
  ok('dice quando erano stati caricati, e che cosa sono minuti e voto', /caricati l’11 nov\. I tuoi dati.*I minuti indicano.*i voti vengono/s.test(await q.innerText('#es-nota')));
  ok('e niente esce di lato', await q.evaluate(() => [...document.querySelectorAll('.es-gruppo *')].every((x) => x.getBoundingClientRect().right <= 391)));
  if (FOTO) { await q.screenshot({ path: path.join(FOTO, 'esempio.png') }); await q.evaluate(() => document.querySelector('[data-esempio="2026-10-26"]').scrollIntoView({ block: 'center' })); await q.waitForTimeout(300); }
  if (FOTO) await q.screenshot({ path: path.join(FOTO, 'esempio2.png') });
  ok('niente da scegliere: si guarda, e il tasto dice quanti giorni toglie', await q.evaluate(() => !document.querySelector('.es-gruppo .interr')) && (await q.innerText('#es-rimuovi')).trim() === 'Rimuovi 9 giorni', await q.innerText('#es-rimuovi'));
  ok('finché non dici di sì non tocca niente', uguali(await leggi(q), prima));
  await q.click('#es-rimuovi'); await q.waitForTimeout(500);
  const dopo = await leggi(q);

  console.log('\n3. LE COSE VERE RESTANO');
  ok('restano le tue, identiche, e solo quelle', uguali(dopo.azioni, prima.azioni.filter((a) => vere.azioni.some((x) => x.id === a.id))) && ['backlog', 'checkins'].every((k) => uguali(dopo[k], prima[k])) &&
    ['minuti', 'valutazioni', 'reviewSera'].every((k) => uguali(Object.keys(dopo[k]).sort(), Object.keys(vere[k]).sort()) && Object.keys(dopo[k]).every((g) => uguali(dopo[k][g], prima[k][g]))), dopo);
  ok('i punti di quei giorni se ne vanno, i tuoi no', dopo.xpPerGiorno['2026-10-01'] === 13 && Object.keys(dopo.xpPerGiorno).filter((g) => GIORNI.includes(g)).join() === '2026-10-22', dopo.xpPerGiorno);
  ok('ogni cosa tolta lascia la lapide: un altro dispositivo non la rimette', await q.evaluate((g) => { const l = LM.load().cancellati; return g.every((k) => ['minuti', 'valutazioni'].every((c) => l.some((x) => x.k === c && x.chiave === k))) && l.filter((x) => x.k === 'azioni').length === 6; }, GIORNI), await q.evaluate(() => LM.load().cancellati.map((x) => x.k + ':' + x.chiave)));
  ok('dopo non ne trova più, e offre di nuovo di caricarlo', await q.evaluate(() => LM.contaEsempio()) === 0);

  console.log('\n4. IL BACKUP');
  const nomeB = await q.evaluate(() => { const x = LM.listBackups().find((y) => y.motivo === 'prima-di-togliere-i-dati-di-esempio'); return x ? LM.restoreBackup(x.ts) : null; });
  const tornato = await leggi(q);
  ok('riporta tutto com’era', nomeB && uguali(tornato.minuti, prima.minuti) && uguali(tornato.reviewSera, prima.reviewSera) && tornato.azioni.length === prima.azioni.length, [nomeB, tornato.azioni.length]);

  console.log('\n5. TOCCATI A MANO, E SENZA RIGHE');
  await metti(q, account((s) => {
    s.azioni = s.azioni.filter((a) => a.id.length === 16);                 /* niente id a dire quando */
    s.valutazioni['2026-10-26'].salute = 1;                                /* un voto cambiato a mano */
    s.minuti['2026-10-30'].studio = 80;                                    /* ore vere aggiunte */
    s.reviewSera['2026-10-03'].blocco = 'Il treno in ritardo';             /* una sera riscritta */
  }).s);
  await q.evaluate(() => { const o = LM.togliEsempio(); return o; });
  const r5 = await leggi(q);
  ok('senza righe lo si riconosce dai giorni identici', GIORNI.filter((g) => r5.minuti[g] || r5.valutazioni[g]).join() === '2026-10-26,2026-10-30', GIORNI.filter((g) => r5.minuti[g] || r5.valutazioni[g]));
  ok('un voto o un’ora cambiati a mano restano', r5.valutazioni['2026-10-26'].salute === 1 && r5.minuti['2026-10-30'].studio === 80);
  ok('una sera riscritta resta', r5.reviewSera['2026-10-03'] && r5.reviewSera['2026-10-03'].blocco === 'Il treno in ritardo');

  await metti(q, { azioni: vere.azioni, backlog: vere.backlog, checkins: vere.checkins, minuti: vere.minuti, valutazioni: vere.valutazioni, reviewSera: vere.reviewSera, xpPerGiorno: {} });
  ok('in un account senza esempio non trova niente', (await q.evaluate(() => LM.contaEsempio())) === 0, await q.evaluate(() => LM.descriviEsempio()));

  /* tutto l'esempio di un altro giorno, intero e senza impronta */
  const z = await apri('2026-08-15T10:00:00Z');
  await z.evaluate(() => { LM.seedDemo(); const s = LM.load(); s.esempio = null; s.demo = false; LM.aggiungiAzione('MIA', 'altro', {}); LM.togliEsempio(); });
  const vuoto = await z.evaluate(() => { const s = LM.load(); return { a: s.azioni.map((x) => x.testo), r: ['inbox', 'backlog', 'abitudini', 'checkins', 'esperimenti', 'lezioni'].map((k) => s[k].length).join(), m: ['valutazioni', 'minuti', 'reviewSera', 'reviewSettimana', 'pianoMattina'].map((k) => Object.keys(s[k]).length).join(), v: s.profilo.visione }; });
  ok('l’esempio intero, di qualunque giorno, se ne va tutto', vuoto.a.join() === 'MIA' && vuoto.r === '0,0,0,0,0,0' && vuoto.m === '0,0,0,0,0' && !vuoto.v, vuoto);
  /* un'abitudine dell'esempio che poi si è usata davvero */
  const ab = await z.evaluate(() => {
    LM.reset(); LM.seedDemo(); const s = LM.load(); s.esempio = null; s.demo = false;
    const usata = s.abitudini[0], oggi = LM.todayKey(); usata.fatti[oggi] = true; usata.fatti[LM.addDays(oggi, 1)] = true;
    const prima = usata.id; LM.togliEsempio();
    return { sono: LM.load().abitudini.map((h) => h.id).join() === prima, fatti: Object.keys(LM.load().abitudini[0].fatti).join() === [oggi, LM.addDays(oggi, 1)].join(), resta: LM.contaEsempio() };
  });
  ok('un’abitudine d’esempio usata davvero resta, con le sue spunte e non quelle inventate; le altre no', ab.sono && ab.fatti && ab.resta === 0, ab);
  const t = await q.evaluate(() => { const a = performance.now(); for (let i = 0; i < 5; i++) LM.contaEsempio(); return (performance.now() - a) / 5; });
  ok('ci mette poco', t < 60, t);

  console.log('\n6. NIENTE DI INVENTATO IN ARCHIVIO');
  /* «Niente si cancella» vale per le cose tue: l'esempio tolto non deve
     tornare fra quelle archiviate, né qui, né sull'altro dispositivo che
     riceve la rimozione, né recuperando dai backup di prima */
  const arc = (g) => g.evaluate(() => { const l = LM.load().archivio; return { n: l.length, finte: l.filter((x) => /Ripasso attivo con flashcard \(30′\)|90′ senza/.test(JSON.stringify(x.dato)) || (['minuti', 'valutazioni'].includes(x.da) && !/^2026-10-0[15]$/.test(x.riga))).map((x) => x.perche + ' ' + x.da + ' ' + x.riga) }; });
  const u = await apri('2026-12-23T18:40:00Z'), w = await apri('2026-12-23T18:40:00Z');
  await metti(u, account().s);
  const intero = await u.evaluate(() => JSON.stringify(LM.load()));
  await w.evaluate((x) => { LM.hydrate(JSON.parse(x), true); LM.load().archivio = []; LM.save(); }, intero);
  await u.evaluate(() => { LM.load().archivio = []; LM.save(); });
  ok('(preparazione) l’altro dispositivo ha lo stesso esempio', (await w.evaluate(() => LM.contaEsempio())) > 20);
  await u.clock.setFixedTime(new Date('2026-12-23T18:50:00Z')); await w.clock.setFixedTime(new Date('2026-12-23T18:51:00Z'));
  await u.evaluate(() => { LM.togliEsempio(); });
  /* e nello stesso giro è sparita anche una cosa vera */
  await u.evaluate(() => { const s = LM.load(); s.azioni = s.azioni.filter((x) => x.testo !== 'Mettere su Vinted i pantaloni'); LM.save(); });
  const au = await arc(u);
  ok('qui: in archivio solo la cosa vera', au.finte.length === 0 && au.n === 1, au);
  await w.evaluate((x) => { LM.hydrate(JSON.parse(x), false); }, await u.evaluate(() => JSON.stringify(LM.load())));
  const aw = await arc(w);
  ok('sull’altro dispositivo l’esempio se ne va', (await w.evaluate(() => LM.contaEsempio())) === 0);
  ok('…e in archivio c’è solo la cosa vera', aw.finte.length === 0 && aw.n >= 1 && await w.evaluate(() => LM.load().archivio.some((x) => /Vinted/.test(JSON.stringify(x.dato)))), aw);
  const rec = await u.evaluate(() => { LM.recuperaArchivio(); return LM.sessioniNelleCopie().length; });
  const ar2 = await arc(u);
  ok('recuperando dai backup non torna in archivio', ar2.finte.length === 0, ar2);
  ok('…e non diventa una sessione del timer da recuperare', rec === 0, rec);

  console.log('\n7. L’ESEMPIO DI OGNI VERSIONE SE NE VA TUTTO');
  ok('so com’erano scritti i testi cambiati', CAMBIATI.length > 25, CAMBIATI.length);
  const spariti: string[] = [];
  for (const passi of [0, 1, 2]) {
    const v = await apri('2026-12-23T18:40:00Z');
    const r = await v.evaluate((x) => {
      const st = LM.load(); Object.assign(st, x, { demo: false, esempio: null, cancellati: [], onboarded: true }); LM.save();
      LM.togliEsempio(); const d = LM.load();
      return JSON.stringify(['azioni', 'inbox', 'backlog', 'abitudini', 'lezioni', 'esperimenti'].map((k) => [k, d[k].length, d[k].slice(0, 2).map((y) => y.testo || y.nome)])) + ' ' + Object.keys(d.reviewSera).length;
    }, JSON.parse(indietro(JSON.stringify(nato.solo), passi)));
    spariti.push(r); await v.context().close();
  }
  const niente = '[["azioni",0,[]],["inbox",0,[]],["backlog",0,[]],["abitudini",0,[]],["lezioni",0,[]],["esperimenti",0,[]]] 0';
  ok('coi testi di oggi, di dicembre 2026 e di prima: non resta niente', spariti.every((x) => x === niente), spariti);

  ok('nessun errore in pagina', !errori.length, errori);
  await b.close(); srv.close();
  console.log(guai ? guai + ' problemi' : 'tutto a posto'); process.exit(guai ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
