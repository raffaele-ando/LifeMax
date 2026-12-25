/* L'ARCHIVIO — niente si cancella.

   «Non voglio che cancelli niente, ma NIENTE. Un diario mica lo bruci» (23
   dicembre 2026). Si fa OGNI gesto che toglie o riscrive qualcosa e si guarda
   che la cosa sia intera in archivio, col suo perché; che si possa rimettere;
   che quello che si aggiunge e basta non ci finisca; che un altro dispositivo,
   una copia ripristinata e un riavvio non ne perdano una. In fondo si legge il
   codice: chi toglie righe dallo stato deve farlo passando da save().

   node prove/dati/archivio.ts */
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
  /* NIENTE SI CANCELLA: ogni gesto che toglie o riscrive lascia la cosa intera
     in archivio, con la sua storia. */
  console.log('\nL’ARCHIVIO');
  await p.evaluate(() => { localStorage.clear(); }); await apri();
  const A = await p.evaluate(() => {
    LM.reset(); const s0 = LM.load(); s0.onboarded = true; LM.save(); const t = LM.todayKey(), out = {}, g = (n) => LM.addDays(t, -n), S = () => LM.load();
    const arch = (da, id, campo?: any) => S().archivio.filter((x) => x.da === da && x.riga === (id && /^\d{4}-/.test(id) ? id : 'i' + id) && (campo ? x.campo === campo : !x.campo));
    const uno = (n, l, perche, prova?: any) => { out[n] = l.length >= 1 && (!perche || l[l.length - 1].perche === perche) && (!prova || prova(l[l.length - 1].dato, l)) ? '' : JSON.stringify(l).slice(0, 300) || 'niente'; };
    let b = LM.aggiungiBacklog('Progetto finito', 'studio'); LM.impostaScadenzaBacklog(b.id, g(-9)); LM.aggiungiPasso(b.id, 'primo'); LM.aggiungiPasso(b.id, 'secondo'); let st: any = S().backlog.find((x) => x.id === b.id).steps.map((x) => x.id); st.forEach((x) => LM.togglePasso(b.id, x));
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
    out['aggiungere un passo non è riscrivere'] = (() => { const x = LM.aggiungiBacklog('Tre passi', 'studio'); LM.aggiungiPasso(x.id, 'a'); LM.aggiungiPasso(x.id, 'b'); return arch('backlog', x.id, 'steps').length ? 'archiviato' : ''; })();
    out['e nessun doppione'] = new Set(S().archivio.map((x) => x.id)).size === S().archivio.length ? '' : 'doppioni';
    return out;
  });
  for (const k in A) ok(k, !A[k], A[k]);
  { const r = await p.evaluate(() => { LM.backup('prima'); const a = LM.aggiungiAzione('Dopo la copia', 'studio'), n = LM.load().archivio.length; LM.restoreBackup(LM.listBackups()[0].ts); const s = LM.load(); return { c: s.azioni.some((x) => x.id === a.id), ar: s.archivio.some((x) => x.riga === 'i' + a.id && x.perche === 'sostituita'), tiene: s.archivio.length >= n }; }); ok('ripristinando una copia, quello che c’era dopo va in archivio', !r.c && r.ar && r.tiene, JSON.stringify(r)); }
  { const r = await p.evaluate(() => { const qui = JSON.parse(JSON.stringify(LM.load())), la = JSON.parse(JSON.stringify(qui)), x = la.azioni.find((q) => q.testo === 'Normale'); la.azioni = la.azioni.filter((q) => q !== x); la.cancellati.push({ k: 'azioni', chiave: 'i' + x.id, ts: (x.aggiornata || Date.now()) + 1, vivo: false }); la.updatedAt = Date.now() + 5; LM.hydrate(la, false); const s = LM.load(); LM.hydrate(la, false); return [s.azioni.some((q) => q.id === x.id), LM.load().archivio.filter((q) => q.riga === 'i' + x.id && !q.campo).length]; }); ok('tolta su un altro dispositivo: via dagli elenchi, una volta sola in archivio', r[0] === false && r[1] === 1, r.join()); }
  { const r = await p.evaluate(() => { for (let i = 0; i < 2500; i++) { const b = LM.aggiungiBacklog('Cosa numero ' + i, 'studio'); LM.load().backlog.pop(); void b; if (i % 50 === 49) LM.save(); } LM.save(); const s = LM.load(); for (let i = 0; i < 2500; i++) s.lezioni.push({ id: 'z' + i, testo: 'Riga ' + i + ' da archiviare', verso: 'si', creata: 1, aggiornata: 1 }); LM.save(); s.lezioni = []; LM.save(); return s.archivio.length; }); const pr = await p.evaluate(() => localStorage.getItem('lifemax.v2').length); await apri(); const d = await p.evaluate(() => LM.load().archivio.length); ok('migliaia di voci: compresse, e tutte ancora lì dopo un riavvio', d === r && d > 2500, r + ' ' + d + ' ' + pr); }
  { const r = await p.evaluate(() => { LM.reset(true); return LM.load().archivio.length; }); await apri(); ok('solo «Azzera tutto» lo svuota', r === 0 && await p.evaluate(() => LM.load().archivio.length) === 0, String(r)); }
  /* LE PAROLE SONO CAMBIATE (dicembre 2026), il diario no: una riga scritta
     prima e una scritta adesso si riconoscono tutte e due, e nessuna esce due volte */
  { await p.evaluate(() => localStorage.clear()); await apri();
    const r = await p.evaluate(() => {
      LM.reset(); const s = LM.load(), t = Date.now() - 3 * 86400000; s.onboarded = true;
      const voce: any = (n, i) => ({ id: 'x' + i, ts: t + i, da: 'inbox', riga: 'i' + n, perche: 'smistata', dato: { id: n, testo: n, creata: t } });
      s.archivio.push(voce('Nota vecchia', 1), voce('Nota nuova', 2));
      s.registro.push({ ts: t + 1, cat: 'inbox', testo: 'Smistata in Oggi: «Nota vecchia»', imp: true }, { ts: t + 2, cat: 'inbox', testo: 'Nota spostata in Oggi: «Nota nuova»', imp: true }, { ts: t + 3, cat: 'dati', testo: 'Annullata la review della sera', imp: true });
      LM.save();
      const ev = LM.diario(0, true).flatMap((g) => g.eventi), quante = (n) => ev.filter((e) => String(e.testo || '').includes(n)).length;
      return [quante('Nota vecchia'), quante('Nota nuova'), quante('Annullata la review della sera')];
    });
    ok('righe scritte con le parole di prima e di adesso: ognuna una volta sola', r.join() === '1,1,1', r.join()); }
  { const r = await p.evaluate(() => {
      const V = { studio: 'Studio / Università', salute: 'Salute & Sport', altro: 'Altro / Esplorazione' }, esiti = [];
      LM.reset(); const base = JSON.stringify(LM.load());
      const stato = (vecchi, dt) => { const s = JSON.parse(base); s.updatedAt = Date.now() + dt; if (vecchi) s.aree.forEach((a) => { if (V[a.id]) a.nome = V[a.id]; }); return s; };
      [-1e6, 1e6].forEach((dt) => { LM.hydrate(JSON.parse(base), true); LM.hydrate(stato(true, dt), false); esiti.push(LM.load().aree[0].nome); LM.hydrate(stato(true, 0), true); LM.hydrate(stato(false, dt), false); esiti.push(LM.load().aree[0].nome); });
      return esiti;
    });
    ok('un dispositivo nuovo non rinomina le aree di chi c’era già', r.every((x) => x === 'Studio / Università'), r.join(' · ')); }
  /* IL DIARIO dal primo giorno: ogni cosa al suo giorno, e in fretta anche dopo anni */
  { await p.evaluate(() => localStorage.clear()); await apri();
    const r: any = await p.evaluate(() => { LM.reset(); const s = LM.load(), t = LM.todayKey(), g = (n) => LM.addDays(t, -n), ms = (n) => new Date(g(n) + 'T10:00:00').getTime(); s.onboarded = true;
      const h: any = { id: 'hh', testo: 'Leggere', areaId: 'studio', giorni: [0, 1, 2, 3, 4, 5, 6], ora: null, durata: null, creata: ms(1095), da: g(1095), a: null, fatti: {}, salti: {} };
      for (let i = 1; i <= 1095; i++) { const k = g(i); h.fatti[k] = true; s.azioni.push({ id: 'a' + i, testo: 'Cosa ' + i, areaId: 'studio', data: k, done: true, doneAt: ms(i), creata: ms(i), mit: false, steps: [] }, { id: 'm' + i, testo: 'Mancata ' + i, areaId: 'studio', data: k, done: false, creata: ms(i), mancata: { ts: ms(i), perche: 'tempo', nota: '', quanto: 'niente', quota: 0 } }); s.sessioni.push({ id: 'ses-' + i, giorno: k, areaId: 'studio', azioneId: null, testo: 'Timer ' + i, tipo: 'blocco', inizio: ms(i), minuti: 25, creata: ms(i), aggiornata: ms(i) }); s.valutazioni[k] = { studio: 4 }; s.reviewSera[k] = { vittoria: 'Vittoria ' + i, blocco: '', shutdown: true, ts: ms(i) }; s.checkins.push({ data: k, ts: ms(i), energia: 3, focus: 3, umore: 3 }); s.ritmoGiorno[k] = { sveglia: '07:00', sonno: '23:00' }; }
      s.abitudini.push(h); LM.save(); const t0 = performance.now(), d = LM.diario(0, false), dt = performance.now() - t0, u = d[d.length - 1]; const f = u.eventi.map((e) => e.tipo === 'cosa' ? e.titolo : e.tipo).sort().join(); LM.rimuoviAbitudine('hh'); const d2 = LM.diario(0, false); return { giorni: d.length, primo: u.data === g(1095), f, dt: Math.round(dt), dopo: d2[d2.length - 1].eventi.some((e) => e.titolo === 'Abitudini' && /Leggere/.test(e.testo)), cerca: LM.diario(0, true, 'vittoria 1095').length, kb: Math.round(localStorage.getItem('lifemax.v2').length / 1024) }; });
    ok('tre anni di storia: il diario arriva al primo giorno', r.giorni >= 1095 && r.primo, JSON.stringify(r));
    ok('  con dentro tutto: attività, abitudini, timer, voti, sonno, check-in, riflessioni, non riuscite', ['Abitudini', 'Sonno', 'Timer', 'Voti', 'azione', 'checkin', 'sera'].every((x) => r.f.includes(x)) && r.f.split(',').length === 8, r.f);
    ok('  un’abitudine eliminata resta nei giorni in cui l’hai fatta', r.dopo); ok('  la ricerca trova anche il primo giorno', r.cerca === 1, String(r.cerca)); ok('  e si calcola in fretta (' + r.dt + ' ms, stato ' + r.kb + ' KB)', r.dt < 600, String(r.dt)); }
  /* il codice: l'archivio si salta in due posti soli (azzerare, togliere
     l'esempio), e nessuno taglia più il diario o l'archivio */
  { const t = fs.readdirSync(path.join(import.meta.dirname, '..', '..', 'src', 'dati')).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'src', 'dati', f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    ok('nel codice: l’archivio si salta solo azzerando o togliendo l’esempio', (t.match(/mettiSenzaArchivio\(senzaArchivio \+ 1\)/g) || []).length === 2 && (t.match(/buttaDiario\(\);/g) || []).length === 3, 'senzaArchivio ×' + (t.match(/mettiSenzaArchivio\(senzaArchivio \+ 1\)/g) || []).length + ', buttaDiario ×' + (t.match(/buttaDiario\(\);/g) || []).length);
    ok('  e nessuno accorcia il diario', !/(registro|archivio)\s*=\s*[^;]*\.slice\(/.test(t) && !/(registro|archivio)\.(splice|shift|pop)\(/.test(t)); }
  ok('nessun errore in pagina', !err.length, err.slice(0, 2).join(' · '));
  await b.close(); srv.close(); console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO'); process.exit(guai ? 1 : 0);
})();
