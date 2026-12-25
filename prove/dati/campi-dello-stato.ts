/* NIENTE SI PERDE — ogni campo dello stato, riempito, su ogni strada che i
   dati fanno.

   Nasce da «ma tutte le cose vengono salvate nei backup?» (23 dicembre 2026).
   Si riempie OGNI campo con una riga riconoscibile e la si cerca dall'altra
   parte: dopo un ricaricamento, un backup ripristinato, un file esportato e
   importato, il giro nel cloud a pezzi e la fusione con un altro dispositivo.
   L'elenco dei campi è quello dell'app (`COME_UNIRE`): chi ne aggiunge uno e
   non lo mette qui vede la prova rossa. In fondo le bozze e il diario lungo.

   node prove/dati/campi-dello-stato.ts */
import lancia from '../comune/lancia.ts';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { SERVITO as R } from '../comune/dove.ts';
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
let guai = 0;
const ok = (n, c, d?: any) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (!c && d ? '  → ' + d : '')); };
(async () => {
  const srv: any = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(R, u), (e, d) => { if (e) { r.statusCode = 404; return r.end('x'); } r.setHeader('Content-Type', T[path.extname(u)] || 'application/octet-stream'); r.end(d); }); });
  await new Promise((r: any) => srv.listen(0, r));
  const b = await lancia(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await c.route(/firestore|firebase|gstatic|\/api\//, (r) => r.abort());
  const p = await c.newPage(), err = []; p.on('pageerror', (e) => err.push(String(e)));
  const apri = async () => { await p.goto('http://localhost:' + srv.address().port + '/index.html'); await p.waitForFunction(() => window.LM); await p.waitForTimeout(500); };
  await apri();
  const campioni = await p.evaluate(() => {
    localStorage.clear(); LM.reset(); const o = Date.now(), g = LM.addDays(LM.todayKey(), -3), w = LM.weekKey(g);
    const F = {
      aree: [{ id: 'mia', nome: 'Area mia', icona: 'bulb', slot: 3 }], areeAttive: ['studio', 'mia'],
      azioni: [{ id: 'az1', testo: 'Azione mia', areaId: 'studio', data: g, done: true, mit: true, creata: o - 9e5, steps: [], ora: '10:00', durata: 45 }],
      inbox: [{ id: 'in1', testo: 'Nota mia', creata: o - 9e5 }], backlog: [{ id: 'bk1', testo: 'Da fare mia', areaId: 'studio', creata: o - 9e5, steps: [{ id: 'st1', testo: 'Passo', done: true }], scadenza: LM.addDays(g, 30) }],
      abitudini: [{ id: 'ab1', testo: 'Abitudine mia', areaId: 'salute', giorni: [1, 3], ora: '08:00', durata: 20, creata: o - 9e8, fatti: { [g]: true }, salti: {}, da: LM.addDays(g, -20), a: null }],
      checkins: [{ data: g, ts: o - 3 * 864e5, energia: 4, focus: 3, umore: 5 }], valutazioni: { [g]: { studio: 4 } }, minuti: { [g]: { studio: 47 } },
      pianoMattina: { [g]: { compilato: true, intenzione: 'Intenzione mia', ts: o } }, reviewSera: { [g]: { vittoria: 'Vittoria mia', blocco: 'Blocco mio', shutdown: true, ts: o } },
      reviewSettimana: { [w]: { vittorie: 'V mia', blocchi: 'B mio', imparato: 'I mio', prossima: 'P mia', ts: o } },
      lezioni: [{ id: 'lz1', testo: 'Scoperta mia', verso: 'si', forza: 'notato', areaId: 'studio', creata: o - 9e5, aggiornata: o - 9e5 }],
      esperimenti: [{ id: 'es1', ipotesi: 'Ipotesi mia', intervento: 'Modifica', metrica: 'focus', areaId: 'studio', inizio: g, giorniBase: 7, giorniIntervento: 7, creata: o - 9e5, stato: 'attivo' }],
      sessioni: [{ id: 'ses-1', giorno: g, areaId: 'studio', azioneId: 'az1', testo: 'Sessione mia', tipo: 'blocco', inizio: o - 3 * 864e5, minuti: 25, creata: o - 9e5, aggiornata: o - 9e5 }],
      timer: { azioneId: 'az1', areaId: 'studio', tipo: 'blocco', testo: 'Timer mio', inizio: o, fine: o + 36e5, durata: 60, ciclo: 1, inPausa: false, fermatoA: 0, concentrato: false },
      registro: [{ ts: o - 9e5, cat: 'focus', testo: 'Riga mia', imp: true }], archivio: [{ id: 't|abitudini|iab9|x', ts: o - 9e5, da: 'abitudini', riga: 'iab9', perche: 'eliminata', dato: { id: 'ab9', testo: 'Abitudine di prima', fatti: { [g]: true } } }], ritmoGiorno: { [g]: { sveglia: '06:45' } }, xpConti: { d1: { [g]: [30, 0] } }, recuperati: { prova: { quando: o, valore: 'Recuperato mio' } }
    };
    return F;
  });
  /* quello che si ricava da altro, o che cambia per forza a ogni salvataggio */
  const ESENTI = ['versione', 'updatedAt', 'azzerato', 'esempio', 'visto', 'xp', 'xpPerGiorno', 'onboarded', 'demo', 'demoChiusa', 'cancellati', 'log', 'orologi', 'profilo'];
  const campi = await p.evaluate(() => Object.keys(LM.COME_UNIRE));
  console.log('OGNI CAMPO HA IL SUO CAMPIONE');
  const senza = campi.filter((k) => !campioni[k] && !ESENTI.includes(k));
  ok(campi.length + ' campi: nessuno dimenticato', !senza.length, 'senza campione: ' + senza.join(', '));
  /* il campione è contenuto in quello che è arrivato? */
  const dentro = (a, v) => { if (Array.isArray(a)) return Array.isArray(v) && a.every((x) => v.some((y) => dentro(x, y))); if (a && typeof a === 'object') return !!v && typeof v === 'object' && Object.keys(a).every((k) => k === 'aggiornata' || dentro(a[k], v[k])); return a === v; };
  const metti = () => p.evaluate((F) => { LM.reset(); const s = LM.load(); Object.assign(s, JSON.parse(JSON.stringify(F))); s.onboarded = true; s.profilo.nome = 'Nome mio'; s.profilo.visione = 'Visione mia'; LM.save(); return JSON.parse(JSON.stringify(LM.load())); }, campioni);
  const guarda = (n, st) => { const persi = Object.keys(campioni).filter((k) => !dentro(campioni[k], st && st[k])); if (!st || !st.profilo || st.profilo.nome !== 'Nome mio' || st.profilo.visione !== 'Visione mia') persi.push('profilo'); ok(n, !persi.length, 'persi: ' + persi.map((k) => k + ' ' + JSON.stringify(st && st[k]).slice(0, 120)).join(' | ')); };
  const stato = () => p.evaluate(() => JSON.parse(JSON.stringify(LM.load())));

  console.log('\nOGNI STRADA');
  await metti(); await apri(); guarda('chiudere e riaprire', await stato());
  await metti();
  guarda('backup, azzeramento e ripristino', await p.evaluate(() => { LM.backup('prova'); const ts = LM.listBackups()[0].ts; const s = LM.load(); ['azioni', 'sessioni', 'backlog', 'abitudini', 'lezioni'].forEach((k) => { s[k] = []; }); s.minuti = {}; s.valutazioni = {}; LM.save(); LM.restoreBackup(ts); return JSON.parse(JSON.stringify(LM.load())); }));
  await metti();
  const file = await p.evaluate(() => LM.exportJson());
  const nel = JSON.parse(file); guarda('il file esportato', nel.stato || nel);
  const c2 = await b.newContext({ serviceWorkers: 'block' }); await c2.route(/firestore|firebase|gstatic|\/api\//, (r) => r.abort());
  const p2 = await c2.newPage(); await p2.goto('http://localhost:' + srv.address().port + '/index.html'); await p2.waitForFunction(() => window.LM);
  guarda('importato su un dispositivo nuovo', await p2.evaluate((f) => { LM.reset(); localStorage.clear(); LM.importJson(f); return JSON.parse(JSON.stringify(LM.load())); }, file));
  await c2.close();
  const pieno = await metti();
  const Z = await import(path.join(import.meta.dirname, '..', '..', 'src', 'nuvola', 'documenti.ts'));
  const pezzi = Z.dividi(pieno), testi = Object.values(pezzi).map((x: any) => (typeof x === 'string' ? x : x.testo || x.dati || JSON.stringify(x)));
  const daCloud = Z.ricomponi(testi); guarda('diviso in ' + testi.length + ' pezzi per il cloud e ricomposto', daCloud);
  guarda('unito con un dispositivo vuoto, da una parte', await p.evaluate((x) => LM.unisci(x, LM.statoVuoto()), pieno));
  guarda('e dall’altra', await p.evaluate((x) => LM.unisci(LM.statoVuoto(), x), pieno));

  console.log('\nLE SESSIONI RIMASTE NELLE COPIE');
  const rit: any = await p.evaluate(() => { LM.reset(); localStorage.removeItem('lifemax.backups.v1'); let s = LM.load(); s.onboarded = true; s.azioni.push({ id: 'azz', testo: 'Studio serio', areaId: 'studio', data: LM.todayKey(), done: false, creata: 1, steps: [] }); const i = Date.now() - 5 * 864e5; s.timer = { azioneId: 'azz', areaId: 'studio', tipo: 'blocco', testo: '', inizio: i, fine: i + 15e5, durata: 25, ciclo: 1, inPausa: false, fermatoA: 0 }; LM.save(); LM.backup('prova'); s = LM.load(); s.timer = null; LM.save();
    const t = LM.sessioniNelleCopie(); const uno = t.length === 1 && t[0].minuti === 25 && t[0].testo === 'Studio serio'; const m = LM.riprendiSessione(t[0]), m2 = LM.riprendiSessione(t[0]); const n = LM.load().sessioni.length, dopo = LM.sessioniNelleCopie().length; LM.togliSessione(t[0].id); return { uno, m, m2, n, dopo, tolta: LM.sessioniNelleCopie().length }; });
  ok('un timer mai chiuso dentro a un backup viene proposto', rit.uno, JSON.stringify(rit));
  ok('rimetterlo due volte non lo duplica', rit.m && !rit.m2 && rit.n === 1 && rit.dopo === 0, JSON.stringify(rit));
  ok('e se lo togli non torna a proporsi', rit.tolta === 0, JSON.stringify(rit));

  console.log('\nQUELLO CHE STAI SCRIVENDO');
  /* le domande automatiche si aprirebbero sopra ai campi */
  await p.evaluate(() => { ['notte', 'giorno', 'checkin'].forEach((q) => LM.segnaChiesto(LM.todayKey(), q)); LM.save(); });
  for (const [rito, ids] of [['mattina', ['piano-ifthen']], ['sera', ['sera-vittoria', 'sera-blocco']], ['settimana', ['w-vittorie', 'w-prossima']]]) {
    const vai = async () => { await p.evaluate((r: any) => { sessionStorage.setItem('r', r); location.hash = '#/rituali'; }, rito); await p.waitForTimeout(500); await p.evaluate((x: any) => { if (!document.getElementById(x[1])) { const n = { mattina: 'Piano del giorno', sera: 'Fine giornata', settimana: 'Bilancio' }[x[0]]; const r = [...document.querySelectorAll('.rit-riga')].find((q) => q.textContent.includes(n)); if (r) r.click(); } }, [rito, ids[0]]); await p.waitForTimeout(500); };
    await vai(); const c0 = await p.evaluate((l: any) => l.every((i) => document.getElementById(i)), ids);
    if (!c0) { ok('«' + rito + '»: i campi si aprono', false, String(ids)); continue; }
    for (const i of ids) await p.fill('#' + i, 'Testo di ' + i);
    await apri(); await vai();
    const v = await p.evaluate((l: any) => l.map((i) => (document.getElementById(i) || {} as any).value), ids);
    ok('«' + rito + '»: chiudi prima di salvare, il testo è ancora lì', v.every((x, i) => x === 'Testo di ' + ids[i]), JSON.stringify(v));
  }
  const boz = await p.evaluate(() => { localStorage.setItem('lm-account-unito', 'un-altro'); location.hash = '#/oggi'; return Object.keys(JSON.parse(localStorage.getItem('lifemax.bozze') || '{}')).length; });
  await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/rituali'; }); await p.waitForTimeout(600);
  ok('ma non le vede chi entra con un altro account', boz === 3 && !(await p.evaluate(() => [...document.querySelectorAll('input,textarea')].some((x) => /^Testo di /.test(x.value)))), String(boz));
  await p.evaluate(() => localStorage.removeItem('lm-account-unito'));

  /* «Non devo perdere mai niente»: il diario non ha un tetto. Le righe vecchie
     si comprimono a parte, e si ritrovano tutte da ogni strada. */
  console.log('\nIL DIARIO NON HA UN TETTO');
  const N = 6000;
  const quante = () => p.evaluate(() => { const v = {}; LM.load().registro.forEach((x) => { if (x.cat === 'prova') v[x.testo] = 1; }); return Object.keys(v).length; });
  const riempi = (n, da?: any) => p.evaluate(([m, d]) => { for (let i = d; i < d + m; i++) { LM.registra('prova', 'riga numero ' + i + ' del diario, con un testo di lunghezza normale', i % 3 === 0); if (i % 100 === 99) LM.save(); } LM.save(); }, [n, da || 0]);
  await p.evaluate(() => { LM.reset(); LM.load().onboarded = true; LM.save(); });
  await riempi(N);
  ok(N + ' righe scritte: ci sono tutte', await quante() === N, String(await quante()));
  const peso = await p.evaluate(() => { let a = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('lifemax.diario.')) a += localStorage.getItem(k).length; } return { stato: localStorage.getItem('lifemax.v2').length, archivio: a, intero: JSON.stringify(LM.load()).length }; });
  ok('sul dispositivo occupano molto meno (' + Math.round(peso.intero / 1024) + ' KB → ' + Math.round((peso.stato + peso.archivio) / 1024) + ' KB)', peso.stato + peso.archivio < peso.intero / 2, JSON.stringify(peso));
  await apri(); ok('chiudi e riapri: tutte', await quante() === N, String(await quante()));
  const ord = await p.evaluate(() => { const r = LM.load().registro; return r.every((x, i) => !i || r[i - 1].ts <= x.ts); }); ok('  e in ordine di tempo', ord);
  ok('nel file esportato: tutte', await p.evaluate(() => { const t = JSON.parse(LM.exportJson()); return new Set((t.stato || t).registro.filter((x) => x.cat === 'prova').map((x) => x.testo)).size; }) === N);
  await p.evaluate(() => LM.backup('prova')); await riempi(50, N);
  ok('backup e ripristino: nessuna in meno', await p.evaluate(() => { LM.restoreBackup(LM.listBackups()[0].ts); return 1; }) && await quante() >= N, String(await quante()));
  await apri(); ok('  e riaprendo ci sono anche quelle scritte dopo la copia', await quante() === N + 50, String(await quante()));
  { const q = await c.newPage(); await q.goto('http://localhost:' + srv.address().port + '/index.html'); await q.waitForFunction(() => window.LM); await q.waitForTimeout(400);
    await q.evaluate(() => { for (let i = 0; i < 900; i++) LM.registra('prova', 'seconda finestra ' + i, false); LM.save(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { for (let i = 0; i < 900; i++) LM.registra('prova', 'prima finestra ' + i, false); LM.save(); }); await q.close(); await apri();
    ok('due finestre che scrivono insieme: tutte e due intere', await quante() === N + 50 + 1800, String(await quante())); }
  { const r = await p.evaluate(() => { const s = LM.load(); for (let i = 0; i < 700; i++) LM.registra('prova', 'memoria piena ' + i, true); LM.save(); let n = 2e5; const vero = Storage.prototype.setItem; let k = 0; while (n > 40) { try { vero.call(localStorage, 'zavorra' + (k++), 'x'.repeat(n)); } catch { n = Math.floor(n / 2); } } LM.registra('prova', 'scritta a memoria piena', true); LM.save(); const o = JSON.parse(localStorage.getItem('lifemax.v2')); for (let i = 0; i < k; i++) localStorage.removeItem('zavorra' + i); LM.save(); return { inMemoria: s.registro.some((x) => x.testo === 'scritta a memoria piena'), viva: !!o }; });
    await apri(); const n = await quante(); ok('memoria piena: non si taglia niente', n === N + 50 + 1800 + 701 && r.inMemoria, n + ' ' + JSON.stringify(r)); }
  { const r = await p.evaluate(() => { localStorage.removeItem('lifemax.backups.v1'); LM.backup('prova'); const s = LM.load(); const via = s.registro.filter((x) => x.cat === 'prova').slice(0, 500); s.registro = s.registro.filter((x) => !via.includes(x)); const n = LM.recuperaDiario(); return [via.length, n, LM.recuperaDiario()]; });
    ok('le righe che mancano si riprendono dai backup, una volta sola', r[0] === 500 && r[1] === 500 && r[2] === 0, r.join()); }
  { const r = await p.evaluate(() => { LM.lasciaAccount('uno'); let k = 0; for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i).startsWith('lifemax.diario.')) k++; return k; }).catch((e) => String(e)); await apri();
    ok('uscendo dall’account il suo diario non resta sul dispositivo', r === 0 && await quante() === 0, r + ' ' + await quante()); }
  ok('nessun errore in pagina', !err.length, err.slice(0, 2).join(' · '));
  await b.close(); srv.close(); console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO'); process.exit(guai ? 1 : 0);
})();
