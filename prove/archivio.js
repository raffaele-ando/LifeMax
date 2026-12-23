/* L'ARCHIVIO — niente si cancella.

   «Non voglio che cancelli niente, ma NIENTE. Un diario mica lo bruci» (23
   dicembre 2026). Si fa OGNI gesto che toglie o riscrive qualcosa e si guarda
   che la cosa sia intera in archivio, col suo perché; che si possa rimettere;
   che quello che si aggiunge e basta non ci finisca; che un altro dispositivo,
   una copia ripristinata e un riavvio non ne perdano una. In fondo si legge il
   codice: chi toglie righe dallo stato deve farlo passando da save().

   node prove/archivio.js */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const R = require('./comune/dove').SERVITO;
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
let guai = 0;
const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (!c && d ? '  → ' + d : '')); };
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(R, u), (e, d) => { if (e) { r.statusCode = 404; return r.end('x'); } r.setHeader('Content-Type', T[path.extname(u)] || 'application/octet-stream'); r.end(d); }); });
  await new Promise((r) => srv.listen(0, r));
  const b = await require('./comune/lancia')(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await c.route(/firestore|firebase|gstatic|\/api\//, (r) => r.abort());
  const p = await c.newPage(), err = []; p.on('pageerror', (e) => err.push(String(e)));
  const apri = async () => { await p.goto('http://localhost:' + srv.address().port + '/index.html'); await p.waitForFunction(() => window.LM); await p.waitForTimeout(500); };
  await apri();
  /* NIENTE SI CANCELLA: ogni gesto che toglie o riscrive lascia la cosa intera
     in archivio, con la sua storia. */
  console.log('\nL’ARCHIVIO');
  await p.evaluate(() => { localStorage.clear(); }); await apri();
  const A = await p.evaluate(() => {
    LM.reset(); const s0 = LM.load(); s0.onboarded = true; LM.save(); const t = LM.todayKey(), out = {}, g = (n) => LM.addDays(t, -n), S = () => LM.load();
    const arch = (da, id, campo) => S().archivio.filter((x) => x.da === da && x.riga === (id && /^\d{4}-/.test(id) ? id : 'i' + id) && (campo ? x.campo === campo : !x.campo));
    const uno = (n, l, perche, prova) => { out[n] = l.length >= 1 && (!perche || l[l.length - 1].perche === perche) && (!prova || prova(l[l.length - 1].dato, l)) ? '' : JSON.stringify(l).slice(0, 300) || 'niente'; };
    let b = LM.aggiungiBacklog('Progetto finito', 'studio'); LM.impostaScadenzaBacklog(b.id, g(-9)); LM.aggiungiPasso(b.id, 'primo'); LM.aggiungiPasso(b.id, 'secondo'); let st = S().backlog.find((x) => x.id === b.id).steps.map((x) => x.id); st.forEach((x) => LM.togglePasso(b.id, x));
    uno('progetto finito: passi e scadenza', arch('backlog', b.id), 'completata', (d) => d.steps.length === 2 && !!d.scadenza);
    b = LM.aggiungiBacklog('Progetto in agenda', 'studio'); LM.aggiungiPasso(b.id, 'solo'); st = S().backlog.find((x) => x.id === b.id).steps[0].id; const ap = LM.prossimoPassoInOggi(b.id); const az = S().azioni.find((x) => x.passoDi && x.passoDi.b === b.id); if (az) LM.completaAzione(az.id); void ap; void st;
    uno('progetto finito spuntando l’ultimo passo in Oggi', arch('backlog', b.id), 'completata'); out['  e il diario lo dice'] = S().registro.some((x) => /Progetto completato: «Progetto in agenda»/.test(x.testo)) ? '' : 'non c’è';
    b = LM.aggiungiBacklog('Diventa abitudine', 'studio'); LM.backlogInAbitudine(b.id, [1]); uno('attività diventata abitudine', arch('backlog', b.id), 'abitudine');
    b = LM.aggiungiBacklog('Portata in Oggi', 'studio'); LM.backlogInOggi(b.id); uno('attività portata in Oggi', arch('backlog', b.id), 'in-oggi');
    b = LM.aggiungiBacklog('Buttata', 'studio'); LM.rimuoviBacklog(b.id); uno('attività eliminata', arch('backlog', b.id), 'eliminata');
    b = LM.aggiungiBacklog('Con passi', 'studio'); LM.aggiungiPasso(b.id, 'uno'); LM.aggiungiPasso(b.id, 'due'); LM.rimuoviPasso(b.id, S().backlog.find((x) => x.id === b.id).steps[0].id); uno('passo eliminato', arch('backlog', b.id, 'steps'), 'riscritta', (d) => d.length === 2);
    const h = LM.aggiungiAbitudine('Correre', 'salute', [0, 1, 2, 3, 4, 5, 6], {}); const hh = S().abitudini.find((x) => x.id === h.id); for (let i = 0; i < 200; i++) hh.fatti[g(i)] = true; LM.save(); LM.rimuoviAbitudine(h.id);
    uno('abitudine eliminata: 200 giorni fatti', arch('abitudini', h.id), 'eliminata', (d) => Object.keys(d.fatti).length === 200);
    const id = arch('abitudini', h.id)[0].id; out['  e si ripristina con tutti i giorni'] = LM.ripristinaArchivio(id) && Object.keys((S().abitudini.find((x) => x.id === h.id) || { fatti: {} }).fatti).length === 200 && !LM.ripristinaArchivio(id) ? '' : 'no';
    const z = LM.aggiungiArea('Musica', 'bulb'); const a1 = LM.aggiungiAzione('Suonare', z); LM.rimuoviArea(z); uno('area eliminata', arch('aree', z), 'eliminata'); uno('  e le sue cose ricordano di quale area erano', arch('azioni', a1.id, 'areaId'), 'riscritta', (d) => d === z); out['  col suo nome'] = (LM.areaDiAllora(z) || {}).nome === 'Musica' ? '' : 'no';
    const a2 = LM.aggiungiAzione('Spostata', 'studio'); LM.spostaAzione(a2.id, g(-1)); uno('attività spostata: il giorno di prima', arch('azioni', a2.id, 'data'), 'riscritta', (d) => d === t);
    LM.modificaAzione(a2.id, 'Nuovo nome'); uno('attività rinominata', arch('azioni', a2.id, 'testo'), 'riscritta', (d) => d === 'Spostata'); LM.rimuoviAzione(a2.id); uno('attività tolta', arch('azioni', a2.id), 'eliminata');
    const a3 = LM.aggiungiAzione('Non riuscita', 'studio'); LM.segnaMancata(a3.id, 'tempo', 'nota mia', 'meta'); LM.togliMancata(a3.id); uno('il perché di una cosa non riuscita', arch('azioni', a3.id, 'mancata'), 'riscritta', (d) => d.nota === 'nota mia');
    LM.cattura('Nota buttata'); const n = S().inbox.find((x) => x.testo === 'Nota buttata'); LM.triageInbox(n.id, 'scarta', 'altro'); uno('nota scartata, con la sua ora', arch('inbox', n.id), 'scartata', (d) => d.creata > 0);
    ['Prima versione', 'Seconda versione', 'Terza versione'].forEach((v) => LM.salvaReviewSera({ vittoria: v, blocco: '', shutdown: true })); uno('riflessione riscritta: tutte le versioni', S().archivio.filter((x) => x.da === 'reviewSera'), 'riscritta', (d, l) => l.length === 2 && l[0].dato.vittoria === 'Prima versione');
    LM.salvaPianoMattina('Uno'); LM.salvaPianoMattina('Due'); uno('piano riscritto', S().archivio.filter((x) => x.da === 'pianoMattina'), 'riscritta'); LM.annullaRecord('sera', t); uno('riflessione annullata dal diario', S().archivio.filter((x) => x.da === 'reviewSera' && !x.campo), 'eliminata', (d) => d.vittoria === 'Terza versione');
    LM.aggiungiLezione('Scoperta tolta', 'si', { forza: 'notato' }); const l = S().lezioni.find((x) => x.testo === 'Scoperta tolta'); LM.rimuoviLezione(l.id); uno('scoperta tolta', arch('lezioni', l.id), 'eliminata');
    LM.registraSessione({ id: 'ses-9', areaId: 'studio', azioneId: null, testo: 'x', tipo: 'blocco', inizio: Date.now(), minuti: 25 }); LM.modificaSessione('ses-9', { minuti: 5 }); uno('minuti corretti', arch('sessioni', 'ses-9', 'minuti'), 'riscritta', (d) => d === 25); LM.togliSessione('ses-9'); uno('sessione tolta', arch('sessioni', 'ses-9'), 'eliminata');
    LM.registraCheckin(4, 4, 4); LM.annullaRecord('checkin', String(S().checkins[S().checkins.length - 1].ts)); uno('check-in annullato', S().archivio.filter((x) => x.da === 'checkins'), 'eliminata');
    const a4 = LM.aggiungiAzione('Di ieri', 'studio', { data: g(1) }); LM.completaAzione(a4.id); const f = S().azioni.find((x) => x.id === a4.id); out['una cosa di ieri spuntata oggi tiene l’ora vera'] = f.spuntata > Date.now() - 60000 && f.doneAt < f.spuntata ? '' : JSON.stringify(f);
    out['quello che si aggiunge e basta non riempie l’archivio'] = (() => { const q = S().archivio.length; const x = LM.aggiungiAzione('Normale', 'studio'); LM.completaAzione(x.id); LM.valutaArea('studio', 4); LM.valutaArea('salute', 3); return S().archivio.length === q ? '' : JSON.stringify(S().archivio.slice(q)); })();
    out['e nessun doppione'] = new Set(S().archivio.map((x) => x.id)).size === S().archivio.length ? '' : 'doppioni';
    return out;
  });
  for (const k in A) ok(k, !A[k], A[k]);
  { const r = await p.evaluate(() => { LM.backup('prima'); const a = LM.aggiungiAzione('Dopo la copia', 'studio'), n = LM.load().archivio.length; LM.restoreBackup(LM.listBackups()[0].ts); const s = LM.load(); return { c: s.azioni.some((x) => x.id === a.id), ar: s.archivio.some((x) => x.riga === 'i' + a.id && x.perche === 'sostituita'), tiene: s.archivio.length >= n }; }); ok('ripristinando una copia, quello che c’era dopo va in archivio', !r.c && r.ar && r.tiene, JSON.stringify(r)); }
  { const r = await p.evaluate(() => { const qui = JSON.parse(JSON.stringify(LM.load())), la = JSON.parse(JSON.stringify(qui)), x = la.azioni.find((q) => q.testo === 'Normale'); la.azioni = la.azioni.filter((q) => q !== x); la.cancellati.push({ k: 'azioni', chiave: 'i' + x.id, ts: (x.aggiornata || Date.now()) + 1, vivo: false }); la.updatedAt = Date.now() + 5; LM.hydrate(la, false); const s = LM.load(); LM.hydrate(la, false); return [s.azioni.some((q) => q.id === x.id), LM.load().archivio.filter((q) => q.riga === 'i' + x.id && !q.campo).length]; }); ok('tolta su un altro dispositivo: via dagli elenchi, una volta sola in archivio', r[0] === false && r[1] === 1, r.join()); }
  { const r = await p.evaluate(() => { for (let i = 0; i < 2500; i++) { const b = LM.aggiungiBacklog('Cosa numero ' + i, 'studio'); LM.load().backlog.pop(); void b; if (i % 50 === 49) LM.save(); } LM.save(); const s = LM.load(); for (let i = 0; i < 2500; i++) s.lezioni.push({ id: 'z' + i, testo: 'Riga ' + i + ' da archiviare', verso: 'si', creata: 1, aggiornata: 1 }); LM.save(); s.lezioni = []; LM.save(); return s.archivio.length; }); const pr = await p.evaluate(() => localStorage.getItem('lifemax.v2').length); await apri(); const d = await p.evaluate(() => LM.load().archivio.length); ok('migliaia di voci: compresse, e tutte ancora lì dopo un riavvio', d === r && d > 2500, r + ' ' + d + ' ' + pr); }
  { const r = await p.evaluate(() => { LM.reset(true); return LM.load().archivio.length; }); await apri(); ok('solo «Azzera tutto» lo svuota', r === 0 && await p.evaluate(() => LM.load().archivio.length) === 0, String(r)); }
  /* il codice: l'archivio si salta in due posti soli (azzerare, togliere
     l'esempio), e nessuno taglia più il diario o l'archivio */
  { const t = fs.readFileSync(path.join(__dirname, '..', 'src', 'dati', 'dati.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    ok('nel codice: l’archivio si salta solo azzerando o togliendo l’esempio', (t.match(/senzaArchivio\+\+/g) || []).length === 2 && (t.match(/buttaDiario\(\);/g) || []).length === 3, 'senzaArchivio ×' + (t.match(/senzaArchivio\+\+/g) || []).length + ', buttaDiario ×' + (t.match(/buttaDiario\(\);/g) || []).length);
    ok('  e nessuno accorcia il diario', !/(registro|archivio)\s*=\s*[^;]*\.slice\(/.test(t) && !/(registro|archivio)\.(splice|shift|pop)\(/.test(t)); }
  ok('nessun errore in pagina', !err.length, err.slice(0, 2).join(' · '));
  await b.close(); srv.close(); console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO'); process.exit(guai ? 1 : 0);
})();
