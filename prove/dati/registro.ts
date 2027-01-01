/* IL REGISTRO DI TUTTI I DISPOSITIVI, IN UNA COPIA SOLA.

   Nata da una richiesta precisa (dicembre 2026): chi incolla il registro
   in una chat deve far capire TUTTO quello che è successo, su OGNI
   dispositivo, senza che gli si debba chiedere niente. Prima il registro
   era la cronologia in frasi di un dispositivo solo, e il guasto visto sul
   telefono era nato sul computer. Col cloud vero in piccolo (emulatore).
     tre       tre dispositivi, ognuno coi suoi eventi: dopo il caricamento
               nel cloud, «Copia per assistenza» su uno qualunque li mette
               tutti su una cronologia sola, in ordine, con il nome di
               ciascuno, la sua salute e le sue sessioni
     cambi     i salvataggi e le fusioni dicono cosa è cambiato: la riga,
               il titolo, il campo, com'era → com'è, e da quale dispositivo
     perdite   una cosa tolta altrove (con la lapide) è «sparita (lapide)»;
               una sparita senza ragione è detta come tale, e il rapporto la
               grida
     export    48 ore di uso intenso: la copia per assistenza resta sotto i
               150 KB, col dettaglio recente e il più vecchio riassunto; il
               file completo ha tutto
     segreti   gettoni, chiavi, codici di accesso e biscotti non escono mai,
               né nella copia né nel file; i titoli sì
     spia      il cloud irraggiungibile (o le modifiche ferme) per più di
               due minuti: compare il segno piccolo, toccandolo dice com'è, e
               se ne va da solo quando il cloud ha tutto; prima dei due
               minuti non c'è
   node prove/dati/registro.ts [parte…]   (CHROMIUM=/percorso/di/chrome se serve) */
import * as em from '../comune/emulatore.ts';
const { ok, guai } = em.conto();
const scelte = process.argv.slice(2);
const parte = (n) => !scelte.length || scelte.indexOf(n) >= 0;

(async () => {
  const E = await em.accendi(8400);
  const srv: any = await em.servi(E.P.sito);
  const B = em.banco(E), N = em.nuvola(E);
  await B.avvia();
  const FS = 'http://127.0.0.1:' + E.P.firestore + '/**';
  const nascondi = (p) => p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const mostra = (p) => p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  /* gli eventi di questo dispositivo salgono nel cloud: si va in secondo piano e si torna */
  const carica = async (p) => { await nascondi(p); await p.waitForTimeout(2500); await mostra(p); await p.waitForTimeout(500); };
  const assistenza = (p) => p.evaluate(() => window.LMLog && window.LMLog.perAssistenza ? window.LMLog.perAssistenza() : Promise.resolve(''));
  const locali = (p) => p.evaluate(() => window.LMLog && window.LMLog.eventiLocali ? window.LMLog.eventiLocali(0) : Promise.resolve([]));
  try {
    let A, T, I, uid;
    if (parte('tre') || parte('cambi') || parte('perdite')) {
      await N.pulisci();
      A = await B.dispositivo('pc'); T = await B.dispositivo('telefono', { tipo: 'iphone' }); I = await B.dispositivo('tablet', { tipo: 'ipad' });
      for (const d of [A, T, I]) await B.accedi(d, 'ugo', 'ugo@prova.it');
      uid = await B.uidDi(A);
      await A.evaluate(() => { const s = LM.load(); s.onboarded = true; LM.save(); LM.aggiungiAzione('Bozza relazione', null); LM.aggiungiAzione('Pagare la bolletta', null); });
      await B.calmaTutti([A, T, I], 2500);
      await T.evaluate(() => LM.aggiungiAzione('Scritta sul telefono', null));
      await B.calmaTutti([A, T, I], 2000);
      await I.evaluate(() => LM.aggiungiAzione('Scritta sul tablet', null));
      await B.calmaTutti([A, T, I], 2000);
      /* sul telefono: una rinomina e una cosa tolta */
      await T.evaluate(() => {
        const b = LM.load().azioni.find((x) => x.testo === 'Bozza relazione'); LM.modificaAzione(b.id, 'Relazione finale');
        const c = LM.load().azioni.find((x) => x.testo === 'Pagare la bolletta'); LM.rimuoviAzione(c.id);
      });
      await B.calmaTutti([A, T, I], 3000); await B.calmaTutti([A, T, I], 1500);
      for (const d of [T, I, A]) await carica(d);
    }
    /* ============================================================= tre */
    if (parte('tre')) {
      const testo = await assistenza(A);
      const dev: any = {}; for (const [n, d] of [['pc', A], ['telefono', T], ['tablet', I]]) dev[n] = await d.evaluate(() => window.LMLog.dispositivo ? window.LMLog.dispositivo() : {});
      const cron = (testo.split('CRONOLOGIA')[1] || '').split('\nNDJSON')[0];
      const righe = cron.split('\n').filter((r) => /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d \[/.test(r));
      const ore = righe.map((r) => r.slice(0, 19));
      const inOrdine = ore.every((x, i) => i === 0 || ore[i - 1] <= x);
      const di = (d) => righe.filter((r) => r.indexOf('·' + String(d.dev || '?').slice(-4) + ']') >= 0).length;
      ok('tre la copia per assistenza fatta sul PC ha una cronologia sola con tutti e tre i dispositivi', ['pc', 'telefono', 'tablet'].every((n) => di(dev[n]) > 0) && inOrdine,
        { pc: di(dev.pc), telefono: di(dev.telefono), tablet: di(dev.tablet), inOrdine, righe: righe.length, testa: testo.slice(0, 600) });
      ok('tre …e per ognuno il nome, la versione, l’ultima volta visto e la salute (✓/✗)', ['pc', 'telefono', 'tablet'].every((n) => new RegExp('■ ' + (dev[n].de || '?').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\(' + dev[n].dev + '\\) · versione [^·]+ · visto l’ultima volta \\d{4}-').test(testo)) &&
        /✓ cloud: ultima sincronizzazione riuscita/.test(testo) && /iPhone/.test(testo) && /iPad/.test(testo) && /PC Chrome/.test(testo), dev);
      ok('tre …con le date intere e l’inizio delle sessioni', /── .+ · sessione s\w+ · versione /.test(cron) && righe.length > 10, cron.slice(0, 400));
      const cloud = await N.elenco('users/' + uid + '/registro');
      ok('tre …e nel cloud il registro sta per conto suo: un documento per dispositivo e giorno, fuori dai dati', cloud.length >= 3 && cloud.every((d) => /^d\w+_\d{4}-\d\d-\d\d(_\d+)?$/.test(d.__id) && Array.isArray(d.lotti) && d.__byte < 500 * 1024) &&
        !((await N.stato(uid)) || {}).registroEventi, cloud.map((d) => d.__id + ' ' + d.__byte));
      /* se il segno di dove era arrivato non si salva, ogni giro rimanda su tutto */
      const mandati = cloud.flatMap((d) => d.lotti.flatMap((l) => JSON.parse(l).map((e) => d.dev + JSON.stringify(e))));
      ok('tre …e ogni evento è salito una volta sola', mandati.length > 20 && new Set(mandati).size === mandati.length, { mandati: mandati.length, diversi: new Set(mandati).size });
    }
    /* =========================================================== cambi */
    if (parte('cambi')) {
      const evT = await locali(T), evA = await locali(A);
      const salvT = evT.filter((e) => e.tipo === 'save.local').flatMap((e) => e.cambi || []);
      const rin = salvT.find((c) => c.campo === 'testo' && /Bozza relazione/.test(c.da) && /Relazione finale/.test(c.a));
      ok('cambi il salvataggio sul telefono dice la rinomina: riga, titolo, campo, com’era → com’è', !!rin && !!rin.id && rin.k === 'azioni' && /Relazione finale/.test(rin.tit || ''), salvT.slice(-6));
      const dalT = await T.evaluate(() => window.LMLog.dispositivo().de);
      const fus = evA.filter((e) => e.tipo === 'merge');
      const fRin = fus.find((e) => (e.cambi || []).some((c) => c.campo === 'testo' && /Bozza relazione/.test(c.da) && /Relazione finale/.test(c.a)));
      ok('cambi …e la fusione sul PC dice la stessa cosa, e da quale dispositivo arriva', !!fRin && fRin.fonte === dalT && fRin.origine === 'remoto', fus.slice(-3).map((e) => ({ fonte: e.fonte, cambi: e.cambi })));
      const nuova = fus.some((e) => (e.cambi || []).some((c) => c.op === '+' && /Scritta sul tablet/.test(c.tit || '')));
      ok('cambi …e le righe nate altrove compaiono come «+» col titolo', nuova, fus.map((e) => e.cambi).slice(-4));
      const testo = await assistenza(A);
      ok('cambi …e nel testo per l’assistenza si leggono così', /~ azioni \S+ «Relazione finale»: testo Bozza relazione → Relazione finale/.test(testo) && /\+ azioni \S+ «Scritta sul tablet»/.test(testo), (testo.match(/.*Relazione finale.*/g) || []).slice(0, 4));
    }
    /* ========================================================= perdite */
    if (parte('perdite')) {
      const evA = await locali(A);
      const persa = evA.filter((e) => e.tipo === 'merge').flatMap((e) => e.perse || []).find((x) => /Pagare la bolletta/.test(x.tit || ''));
      ok('perdite la cosa tolta sul telefono è, sul PC, «sparita (lapide)» con id e titolo', !!persa && persa.perche === 'lapide' && !!persa.id && !evA.some((e) => e.tipo === 'merge' && e.liv === 'errore'), persa);
      const vera = await A.evaluate(() => {
        const prima = JSON.parse(JSON.stringify(LM.load()));
        const dopo = JSON.parse(JSON.stringify(prima));
        const via = dopo.azioni.splice(0, 1)[0];
        const p = LM.perdite(prima, dopo);
        /* com'è scritta nel registro quando succede in una fusione */
        window.LMLog.evento('merge', { origine: 'remoto', tolte: p.tolte, spiegate: p.spiegate, ignote: p.ignote, perse: p.elenco }, 'dopo la fusione mancano ' + p.ignote + ' elementi senza lapide', 'errore');
        return { p, via: via.testo };
      });
      ok('perdite una sparita senza lapide è «inspiegata», con id e titolo', vera.p.ignote === 1 && vera.p.elenco[0].perche === 'inspiegata' && vera.p.elenco[0].tit === vera.via, vera);
      const testo = await assistenza(A);
      ok('perdite …e il rapporto la grida: ✗ nella salute, nei problemi, e nella cronologia', /✗ fusioni: 1 con cose sparite SENZA lapide/.test(testo) && /!! SPARITA SENZA RAGIONE azioni \S+ «/.test(testo) && /sparita \(lapide\) azioni \S+ «Pagare la bolletta»/.test(testo),
        (testo.match(/.*(SPARITA|sparita|fusioni:).*/g) || []).slice(0, 6));
    }
    for (const d of [A, T, I]) if (d) await d.ctx.close();
    /* ========================================================== export */
    if (parte('export')) {
      const P = await B.dispositivo('pc');
      await P.evaluate(() => { const s = LM.load(); s.onboarded = true; LM.save(); });
      const n = await P.evaluate(() => {
        /* 48 ore di uso intenso: ogni minuto qualcosa (un salvataggio con dieci
           cambi, un giro, ogni tanto il rumore del cloud che non risponde) */
        const ora = Date.now(); let quanti = 0;
        for (let m = 48 * 60; m > 0; m--) {
          const t = ora - m * 60000;
          const cambi = []; for (let i = 0; i < 10; i++) cambi.push({ op: '~', k: 'azioni', id: 'id' + m + '_' + i, tit: 'Una cosa con un titolo normale ' + i, campo: 'testo', da: 'Prima versione del testo numero ' + i, a: 'Seconda versione del testo numero ' + i });
          window.LMLog.evento('save.local', { t, cambi, ncambi: 10 }); quanti++;
          window.LMLog.evento('sync.end', { t: t + 2000, esito: 'ok', motivo: 'modifica', ms: 400, rev: m, scritti: 2, tot: 15 }); quanti++;
          if (m % 30 === 0) { window.LMLog.evento('fs.warn', { t: t + 3000 }, "Firestore (12.16.0): WebChannelConnection RPC 'Write' stream 0x" + m.toString(16) + ' transport errored', 'avviso'); quanti++; }
        }
        return quanti;
      });
      const r = await P.evaluate(async () => { const t = await window.LMLog.perAssistenza(); const c = await window.LMLog.completo(); return { n: t.length, c: c.length, righeC: c.split('\n').length, testa: t.slice(0, 300), rias: /è riassunto: eventi per ora e dispositivo/.test(t), recente: (t.match(/save\.local/g) || []).length, ndjson: /```ndjson\n\{/.test(t), coda: t.slice(-200) }; });
      ok('export 48 ore di uso intenso (' + n + ' eventi): la copia per assistenza sta sotto i 150 KB (' + Math.round(r.n / 1024) + ' KB)', r.n > 30000 && r.n <= 150 * 1024, r);
      ok('export …col dettaglio recente, il più vecchio riassunto per ora, e il blocco NDJSON', r.rias && r.recente > 50 && r.ndjson, r);
      /* il file completo ha tutto quello che il dispositivo tiene: l'IndexedDB
         è a giro, al più ~6 MB (qui gli eventi sono grossi, dieci cambi l'uno) */
      ok('export …e il file completo ha tutto quello che il dispositivo tiene (' + Math.round(r.c / 1024) + ' KB, ' + r.righeC + ' righe, una per evento)', r.righeC >= Math.min(n, 4500) && r.c > 4 * r.n && r.c < 7e6, { righe: r.righeC, n, c: r.c });
      await P.ctx.close();
    }
    /* ========================================================= segreti */
    if (parte('segreti')) {
      const P = await B.dispositivo('pc');
      const SEGRETI = ['ya29.a0AfH6SMBfintoFINTOfinto1234567890', 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.ZmlybWFmaW50YWZpbnRh', 'AIzaSyFINTAfintaFINTA1234567890abcdEF', '4/0AfintoCODICEoauth1234567890', 'SIDfintoBISCOTTO998877'];
      await P.evaluate((S) => {
        LM.aggiungiAzione('Titolo che deve restare', null);
        console.warn('richiesta con Authorization: Bearer ' + S[0]);
        console.error('gettone ' + S[1] + ' e chiave https://firestore.googleapis.com/v1/x?key=' + S[2]);
        window.LMLog.evento('auth.in', { url: 'https://lifemax.theproject.world/?code=' + S[3] + '&state=abc123456', intestazioni: 'Cookie: SID=' + S[4] });
        window.LMLog.add('avviso', 'calendari', 'risposta {"access_token":"' + S[0] + '","refresh_token":"1//0fintoREFRESHfinto1234567"}');
      }, SEGRETI);
      await P.waitForTimeout(1200);
      const r = await P.evaluate(async () => ({ a: await window.LMLog.perAssistenza(), c: await window.LMLog.completo(), disco: localStorage.getItem('lifemax.log.v1') || '' }));
      const fuori = SEGRETI.filter((x) => r.a.includes(x) || r.c.includes(x) || r.disco.includes(x) || r.a.includes(x.slice(0, 18)));
      ok('segreti gettoni, chiavi, codici di accesso e biscotti non escono (né nella copia, né nel file, né sul disco)', fuori.length === 0 && /\[segreto\]|\[gettone\]|\[chiave\]/.test(r.a), { fuori, esempi: (r.a.match(/.*\[(segreto|gettone|chiave)\].*/g) || []).slice(0, 5) });
      ok('segreti …ma il titolo di quello che hai fatto c’è', /Titolo che deve restare/.test(r.a) && /Titolo che deve restare/.test(r.c));
      await P.ctx.close();
    }
    /* ============================================================ spia */
    if (parte('spia')) {
      await N.pulisci();
      const P = await B.dispositivo('pc');
      await B.accedi(P, 'ida', 'ida@prova.it');
      await P.evaluate(() => { const s = LM.load(); s.onboarded = true; LM.save(); });
      await B.calma(P, 1500);
      const c = (p) => p.evaluate(() => { const e = document.getElementById('lm-spia-cloud'); return e ? { c: 1, testo: (e.querySelector('span') || {}).textContent || '', aperto: !((e.querySelector('span') || {}).hidden) } : null; });
      await P.ctx.route(FS, (r) => r.abort('connectionrefused'));
      await P.evaluate(() => LM.aggiungiAzione('Scritta col cloud muto', null));
      await P.waitForTimeout(20000);
      ok('spia (prima dei due minuti) niente segno: le cadute brevi restano invisibili', !(await c(P)));
      await B.avanti(P, 130000);
      await P.waitForTimeout(7000);
      const vista = await c(P);
      ok('spia dopo due minuti senza cloud compare il segno piccolo', !!vista, vista);
      await P.evaluate(() => { const e = document.getElementById('lm-spia-cloud'); if (e) e.click(); });
      const aperta = await c(P);
      ok('spia …toccandolo dice com’è (cloud che non risponde, modifiche al sicuro qui)', !!aperta && aperta.aperto && /cloud/.test(aperta.testo) && /salvate su questo dispositivo/.test(aperta.testo), aperta);
      const messaggi = await P.evaluate(() => document.querySelectorAll('.toast, .avviso-ovl, [role="alertdialog"]').length);
      ok('spia …senza messaggi né finestre', messaggi === 0, messaggi);
      await P.ctx.unroute(FS);
      const t0 = Date.now(); let via = -1;
      while (Date.now() - t0 < 60000) { if (!(await c(P))) { via = Math.round((Date.now() - t0) / 1000); break; } await P.waitForTimeout(1000); }
      /* sparita la spia la modifica è nel cloud; se in quell'istante è partito un altro giro lo stato dice «saving» per un attimo */
      const arrivata = ((await N.stato(await B.uidDi(P))) || {}).azioni || [];
      await P.waitForFunction(() => window.LM_SYNC && window.LM_SYNC.state === 'saved', null, { timeout: 10000 }).catch(() => {});
      ok('spia …e se ne va da sola quando il cloud ha tutto (' + via + ' s)', via >= 0 && arrivata.some((a) => a.testo === 'Scritta col cloud muto') && await P.evaluate(() => window.LM_SYNC && window.LM_SYNC.state) === 'saved', { via, arrivata: arrivata.length, stato: await P.evaluate(() => window.LM_SYNC) });
      await P.ctx.close();
    }
  } catch (e) { ok('eccezione', false, String(e && e.stack || e)); }
  await B.chiudi(); srv.close(); await E.spegni();
  console.log(guai() ? '\n>>> ' + guai() + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  process.exit(guai() ? 1 : 0);
})();
