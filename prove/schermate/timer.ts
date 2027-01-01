/* IL TIMER: quattro tipi, e continua a girare quando non lo guardi.

   Nasce da «se io prendo e faccio partire un timer, allora se chiudo il
   telefono deve continuare ad andare e se apro qualsiasi dispositivo deve
   andare in tempo reale».

   Prima il timer viveva in una variabile della pagina: chiudevi il telefono
   e non era mai esistito, e su un altro dispositivo non c'era. Adesso sta nei
   dati come tutto il resto, e quello che si salva è l'ORA DI FINE, non i
   minuti che restano — un istante assoluto lo legge uguale qualunque
   dispositivo in qualunque momento, mentre un conto alla rovescia salvato
   invecchia appena lo scrivi. Da lì tutto il resto viene gratis: sopravvive
   a un ricaricamento, e arriva agli altri dispositivi per la strada che c'è
   già (la stessa che porta tutto il resto).

   L'altro dispositivo, qui, è una seconda scheda del browser: due pagine che
   condividono lo stesso `localStorage` sono la stessa cosa che due telefoni
   che condividono lo stesso documento nella nuvola — quello che si vuole
   sapere è se l'app RILEGGE quello stato invece di fidarsi della sua memoria.

   E la modalità concentrazione: che si apra, che dica la cosa giusta anche in
   pausa, che uscendo NON fermi il timer (uscire dallo schermo e smettere sono
   due cose diverse, e confonderle costa il lavoro fatto), e che si riapra da
   sola se il telefono si è chiuso mentre eri dentro.

   node prove/schermate/timer.ts        (CHROMIUM=/percorso/di/chrome se serve)  */
/* ALTRO DA SAPERE

   Controlla anche i quattro tipi (e che quello per partire sia il più corto), che il
   pomodoro vada in pausa da solo e che **lo dica** (una pausa che non sai di avere è
   solo tempo perso), che uscire dallo schermo pieno non fermi il timer, che ci si torni
   dentro se il telefono si è chiuso mentre eri lì, e che un timer finito da quaranta
   ore non salti addosso a chi apre l'app la mattina dopo.

   Controlla anche i cinque minuti che NON si fermano: «solo per partire» esiste per
   superare l'avvio, e quando ci riesce fermarsi allo scadere è la cosa peggiore che
   possa succedere — per continuare bisognerebbe tirare fuori il telefono, e tirare
   fuori il telefono mentre stai finalmente lavorando è il modo più affidabile di
   smettere.

   Quindi registra i cinque minuti fatti e riparte da solo con un blocco intero,
   dicendolo. E «quanto ne hai fatto davvero»: quattro gradini invece di due caselle,
   con gli XP in proporzione al pezzo fatto — dare zero a chi ha lavorato mezz'ora
   insegna che vale la pena solo finire. */
import { guai as fail, ok } from '../comune/conto.ts';
import { servi } from '../comune/servi.ts';
import lancia from '../comune/lancia.ts';
const PORTA = 8773;

(async () => {
  const srv = await servi(PORTA);
  const b = await lancia();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const err = []; p.on('pageerror', (e) => err.push('' + e));
  const vai = async (pag) => { await pag.evaluate(() => { location.hash = '#/oggi'; }); await pag.reload(); await pag.waitForTimeout(1200); };

  await p.goto('http://localhost:' + PORTA + '/index.html'); await p.waitForTimeout(300);
  await p.evaluate(() => { localStorage.clear(); LM.seedDemo(); });
  await vai(p);

  console.log('\nQUATTRO TIPI, NON QUATTRO NUMERI');
  await p.evaluate(() => document.getElementById('btn-timer').click());
  await p.waitForTimeout(600);
  const scelte = await p.evaluate(() => [...document.querySelectorAll('[data-timer-tipo]')].map((x) => ({
    tipo: x.getAttribute('data-timer-tipo'), min: +x.getAttribute('data-min'),
    nome: (x.querySelector('.lista-tit') || {}).textContent,
    dice: (x.querySelector('.lista-sub') || {}).textContent
  })));
  ok('ce ne sono quattro', scelte.length === 4, scelte.map((x) => x.tipo).join(', '));
  /* il nome dice a cosa serve: la riga di spiegazione sotto è stata tolta */
  ok('e ognuno ha un nome', scelte.every((x) => x.nome), scelte.map((x) => x.nome).join(' | '));
  ok('quello per partire è il più corto di tutti',
    scelte.find((x) => x.tipo === 'avvio').min <= 5 &&
    scelte.find((x) => x.tipo === 'avvio').min < scelte.find((x) => x.tipo === 'blocco').min,
    'avvio ' + scelte.find((x) => x.tipo === 'avvio').min + '′ contro blocco ' + scelte.find((x) => x.tipo === 'blocco').min + '′');

  console.log('\nTUTTI E QUATTRO PARTONO DAVVERO');
  /* Questa sezione nasce da «il timer senza fine non funziona, clicco e non
     succede nulla». Il difetto: «senza fine» salva `fine: 0` — è così che si
     dice che un traguardo non c'è — e `timerVivo()` leggeva quello zero come
     un timer rotto e lo buttava via. Partiva, si salvava, e l'app non lo
     vedeva più.
     La prova di prima guardava che i quattro tipi ci FOSSERO nell'elenco, e
     poi ne premeva uno solo. Un elenco giusto con dentro un tasto morto
     passava. Qui si premono tutti e quattro, uno per uno. */
  for (const tipo of ['avvio', 'blocco', 'pomodoro', 'libero']) {
    await p.evaluate(() => { LM.fermaTimerDati(); });
    await p.reload(); await p.waitForTimeout(900);
    await p.evaluate(() => document.getElementById('btn-timer').click());
    await p.waitForTimeout(500);
    await p.evaluate((k) => document.querySelector('[data-timer-tipo="' + k + '"]').click(), tipo);
    await p.waitForTimeout(600);
    const q = await p.evaluate(() => {
      const t = LM.timerVivo();
      const c = document.querySelector('[data-timer-cifre]');
      return { vivo: !!t, tipo: t && t.tipo, schermo: document.body.classList.contains('in-concentrazione'),
        cifre: c ? c.textContent.trim() : '' };
    });
    ok('«' + tipo + '» parte, e l’app lo vede', q.vivo && q.tipo === tipo,
      q.vivo ? q.tipo : 'salvato ma timerVivo() dice di no');
    ok('  e lo schermo pieno si apre col tempo scritto sopra',
      q.schermo && /\d/.test(q.cifre), q.schermo ? q.cifre : 'lo schermo non si è aperto');
  }
  /* e quello senza fine conta all'INSÙ: è l'unico che non ha un traguardo,
     e se contasse alla rovescia partirebbe da zero e resterebbe lì */
  {
    const a = await p.evaluate(() => document.querySelector('[data-timer-cifre]').textContent.trim());
    await p.waitForTimeout(2300);
    const b2 = await p.evaluate(() => document.querySelector('[data-timer-cifre]').textContent.trim());
    ok('e «senza fine» conta in avanti', b2 > a, a + ' → ' + b2);
  }
  /* dodici ore dopo è un telefono rimasto chiuso, non una sessione */
  await p.evaluate(() => {
    const s = LM.load();
    s.timer.inizio = Date.now() - 13 * 3600000;
    LM.save();
  });
  ok('ma dopo mezza giornata non è più vivo nemmeno lui',
    await p.evaluate(() => !LM.timerVivo()), 'tredici ore');
  await p.evaluate(() => { LM.fermaTimerDati(); });
  await p.reload(); await p.waitForTimeout(900);

  console.log('\nPARTE, E VA AVANTI ANCHE QUANDO NON LO GUARDI');
  /* il pannello va riaperto: la sezione qui sopra l'ha chiuso premendo */
  await p.evaluate(() => document.getElementById('btn-timer').click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-timer-tipo="blocco"]').click());
  await p.waitForTimeout(700);
  ok('la concentrazione si apre da sola', await p.evaluate(() => document.body.classList.contains('in-concentrazione')));
  const dati = await p.evaluate(() => { const t = LM.load().timer; return t && { tipo: t.tipo, haFine: !!t.fine, salvaResto: 'resta' in t }; });
  ok('il timer sta nei DATI, non in una variabile', !!dati && dati.tipo === 'blocco', JSON.stringify(dati));
  ok('e quello che salva è l’ora di fine, non i minuti che restano',
    dati.haFine && !dati.salvaResto, 'fine: sì, resto salvato: no');

  const primaRic = await p.evaluate(() => document.querySelector('[data-timer-cifre]').textContent);
  await p.waitForTimeout(2200);
  await p.reload(); await p.waitForTimeout(1400);
  const dopoRic = await p.evaluate(() => { const e = document.querySelector('[data-timer-cifre]'); return e ? e.textContent : ''; });
  ok('sopravvive a un ricaricamento', await p.evaluate(() => !!LM.timerVivo()));
  ok('e nel frattempo è andato avanti da solo', dopoRic && dopoRic < primaRic, primaRic + ' → ' + dopoRic);
  ok('se eri dentro alla concentrazione, ci torni',
    await p.evaluate(() => document.body.classList.contains('in-concentrazione')));

  console.log('\nUN ALTRO DISPOSITIVO LO VEDE UGUALE');
  {
    /* una seconda pagina sullo stesso stato: è la stessa situazione di due
       telefoni sullo stesso documento nella nuvola */
    const p2 = await ctx.newPage();
    await p2.goto('http://localhost:' + PORTA + '/index.html');
    await p2.waitForTimeout(1300);
    const q = await p2.evaluate(() => { const t = LM.timerVivo(); return t && { tipo: t.tipo, fine: t.fine }; });
    const q1 = await p.evaluate(() => { const t = LM.timerVivo(); return t && t.fine; });
    ok('la seconda pagina trova lo stesso timer', !!q && q.fine === q1, 'stessa ora di fine: ' + (q && q.fine === q1));
    const cifre2 = await p2.evaluate(() => { const e = document.querySelector('[data-timer-cifre]'); return e ? e.textContent : '(niente)'; });
    ok('e conta anche lei, senza che nessuno gliel’abbia detto', /^\d+:\d\d$/.test(cifre2), cifre2);
    await p2.close();
  }

  console.log('\nUSCIRE DALLO SCHERMO NON È FERMARE');
  await p.evaluate(() => document.getElementById('conc-esci').click());
  await p.waitForTimeout(400);
  ok('uscendo, il timer continua', await p.evaluate(() => !!LM.timerVivo()));
  ok('e la scheda offre di tornarci',
    await p.evaluate(() => { const x = document.getElementById('btn-concentra'); return !!x && /timer/i.test(x.textContent + ' ' + (x.getAttribute('aria-label') || '')); }));
  await p.reload(); await p.waitForTimeout(1300);
  ok('e uscito resta uscito anche dopo un ricaricamento',
    await p.evaluate(() => !document.body.classList.contains('in-concentrazione')));

  console.log('\nIL POMODORO SA DI AVERE UNA PAUSA DENTRO');
  await p.evaluate(() => { LM.fermaTimerDati(); });
  await vai(p);
  await p.evaluate(() => document.getElementById('btn-timer').click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-timer-tipo="pomodoro"]').click());
  await p.waitForTimeout(700);
  await p.evaluate(() => { const s = LM.load(); s.timer.fine = Date.now() + 250; LM.save(); });
  await p.waitForTimeout(1500);
  const inPausa = await p.evaluate(() => { const t = LM.timerVivo(); return t && { inPausa: t.inPausa, ciclo: t.ciclo }; });
  ok('finito il blocco, va in pausa da solo', !!inPausa && inPausa.inPausa === true, JSON.stringify(inPausa));
  ok('e lo schermo lo DICE (se no è una pausa che non sai di avere)',
    /pausa/i.test(await p.evaluate(() => { const e = document.querySelector('.conc-tipo'); return e ? e.textContent : ''; })),
    await p.evaluate(() => { const e = document.querySelector('.conc-tipo'); return e ? e.textContent.trim() : '(chiuso)'; }));
  await p.evaluate(() => { const s = LM.load(); s.timer.pausaFine = Date.now() + 250; LM.save(); });
  await p.waitForTimeout(1500);
  const ripreso = await p.evaluate(() => { const t = LM.timerVivo(); return t && { inPausa: t.inPausa, ciclo: t.ciclo }; });
  ok('finita la pausa riparte, e il blocco è il secondo',
    !!ripreso && ripreso.inPausa === false && ripreso.ciclo === 2, JSON.stringify(ripreso));

  console.log('\nA SCADENZA REGISTRA I MINUTI E SI CHIUDE');
  await p.evaluate(() => { LM.fermaTimerDati(); });
  await vai(p);
  const areaPrima = await p.evaluate(() => {
    const s = LM.load(); const k = LM.todayKey();
    /* oggi e ieri: dopo mezzanotte una sessione partita venti minuti fa è di ieri */
    return JSON.stringify([LM.minutiDi(k), LM.minutiDi(LM.addDays(k, -1))]);
  });
  await p.evaluate(() => document.getElementById('btn-timer').click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-timer-tipo="blocco"]').click());
  await p.waitForTimeout(600);
  /* lo faccio scadere dopo aver finto che sia partito venti minuti fa */
  await p.evaluate(() => {
    const s = LM.load();
    s.timer.inizio = Date.now() - 20 * 60000;
    s.timer.fine = Date.now() + 250;
    s.timer.durata = 20;
    LM.save();
  });
  await p.waitForTimeout(1600);
  ok('a scadenza il timer sparisce', await p.evaluate(() => !LM.timerVivo()));
  const areaDopo = await p.evaluate(() => {
    const s = LM.load(); const k = LM.todayKey();
    return JSON.stringify([LM.minutiDi(k), LM.minutiDi(LM.addDays(k, -1))]);
  });
  ok('e i minuti finiscono nel conto dell’area', areaDopo !== areaPrima, areaPrima + ' → ' + areaDopo);
  ok('e la concentrazione si chiude da sé',
    await p.evaluate(() => !document.body.classList.contains('in-concentrazione')));

  console.log('\nI CINQUE MINUTI NON SI FERMANO: VANNO AVANTI DA SOLI');
  await p.evaluate(() => { LM.fermaTimerDati(); });
  await vai(p);
  await p.evaluate(() => document.getElementById('btn-timer').click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-timer-tipo="avvio"]').click());
  await p.waitForTimeout(700);
  const cinque = await p.evaluate(() => { const t = LM.timerVivo(); return t && { tipo: t.tipo, durata: t.durata }; });
  ok('parte da cinque minuti', !!cinque && cinque.tipo === 'avvio' && cinque.durata === 5, JSON.stringify(cinque));
  await p.evaluate(() => { const s = LM.load(); s.timer.inizio = Date.now() - 5 * 60000; s.timer.fine = Date.now() + 250; LM.save(); });
  await p.waitForTimeout(1600);
  const dopo5 = await p.evaluate(() => { const t = LM.timerVivo(); return t && { tipo: t.tipo, durata: t.durata, daAvvio: !!t.daAvvio }; });
  ok('allo scadere NON si ferma', !!dopo5, dopo5 ? JSON.stringify(dopo5) : 'fermato');
  ok('riparte da solo con un blocco intero', !!dopo5 && dopo5.tipo === 'blocco' && dopo5.durata >= 20, JSON.stringify(dopo5));
  ok('e lo schermo dice che è una sessione',
    /sessione/i.test(await p.evaluate(() => { const e = document.querySelector('.conc-tipo'); return e ? e.textContent : ''; })),
    await p.evaluate(() => { const e = document.querySelector('.conc-tipo'); return e ? e.textContent.trim() : '(chiuso)'; }));
  ok('e il comando per smettere dice «Termina»',
    /termina/i.test(await p.evaluate(() => { const e = document.getElementById('conc-ferma'); return e ? e.textContent : ''; })),
    await p.evaluate(() => { const e = document.getElementById('conc-ferma'); return e ? e.textContent.trim() : '(niente)'; }));
  ok('e i cinque minuti fatti sono già stati contati',
    await p.evaluate(() => { const m = LM.minutiDi(LM.todayKey()); return Object.values<any>(m).some((v) => v >= 5); }),
    JSON.stringify(await p.evaluate(() => LM.minutiDi(LM.todayKey()))));

  console.log('\nQUANTO NE HAI FATTO DAVVERO');
  await p.evaluate(() => { LM.fermaTimerDati(); });
  /* una cosa di oggi, non un'abitudine: un'abitudine ha «Salta oggi», che è
     la stessa cosa detta nel modo giusto per una cosa che torna */
  await p.evaluate(() => {
    const s = LM.load();
    s.azioni.forEach((a) => { if (a.data === LM.todayKey()) a.done = true; });
    s.abitudini.forEach((h) => { h.fatti[LM.todayKey()] = true; });
    LM.save();
    LM.aggiungiAzione('Una cosa lasciata a metà', 'studio', {});
  });
  await vai(p);
  {
    const r = await p.evaluate(async () => {
      const xpPrima = LM.load().xp;
      const b = document.getElementById('btn-mancata');
      if (!b) return { saltata: true };
      b.click();
      await new Promise((r2) => setTimeout(r2, 700));
      const quanti = [...document.querySelectorAll('[data-quanto]')].map((x) => x.textContent.trim());
      const perche = [...document.querySelectorAll('[data-perche]')].map((x) => x.textContent.trim());
      const q = document.querySelector('[data-quanto="meta"]');
      if (q) q.click();
      const w = document.querySelector('[data-perche="tempo"]');
      if (w) w.click();
      document.getElementById('mancata-ok').click();
      await new Promise((r2) => setTimeout(r2, 700));
      const a = LM.load().azioni.find((x) => x.mancata);
      return { quanti: quanti, perche: perche, xpPrima: xpPrima, xpDopo: LM.load().xp,
        quanto: a && a.mancata.quanto, quota: a && a.mancata.quota, chiusa: !a.done };
    });
    if (r.saltata) ok('c’è il tasto per dirlo', false, 'nessun tasto');
    else {
      ok('la prima domanda è QUANTO, con quattro gradini', r.quanti.length === 4, r.quanti.join(' · '));
      ok('e poi il perché, facoltativo', r.perche.length >= 4, r.perche.join(' · '));
      ok('quello che hai fatto viene registrato', r.quanto === 'meta' && r.quota === 0.5,
        r.quanto + ' (' + r.quota + ')');
      ok('e il pezzo fatto vale i suoi punti', r.xpDopo > r.xpPrima, r.xpPrima + ' → ' + r.xpDopo);
      ok('ma la cosa non risulta finita', r.chiusa === true);
    }
  }

  console.log('\nUN TIMER DI IERI NON TI SALTA ADDOSSO STAMATTINA');
  await p.evaluate(() => {
    const s: any = LM.load();
    s.timer = { azioneId: 'x', tipo: 'blocco', inizio: Date.now() - 40 * 3600000,
      fine: Date.now() - 39 * 3600000, durata: 60, ciclo: 1, inPausa: false, concentrato: true };
    LM.save();
  });
  await p.reload(); await p.waitForTimeout(1300);
  ok('un timer finito da ore non riappare', await p.evaluate(() => !LM.timerVivo()));
  ok('e non riapre lo schermo pieno in faccia a nessuno',
    await p.evaluate(() => !document.body.classList.contains('in-concentrazione')));

  /* ==================================================================
     NESSUNA SESSIONE SI PERDE (23 dicembre 2026). «Mi ricordo di averlo
     fatto molte volte e non vedo i salvataggi»: un timer finito con l'app
     chiusa, riaperta dopo sei ore, veniva dichiarato vecchio e i suoi minuti
     non li scriveva nessuno; e il pannello guardava solo quattordici giorni.
     ================================================================== */
  console.log('\nNESSUNA SESSIONE SI PERDE');
  const H = 3600000;
  const conTimer = async (t) => { await p.evaluate((x) => { const s = LM.load(); s.sessioni = []; s.minuti = {}; s.timer = Object.assign({ azioneId: null, areaId: 'studio', testo: 'Prova', ciclo: 1, inPausa: false, fermatoA: 0, concentrato: false }, x); LM.save(); }, t); await p.reload(); await p.waitForTimeout(900); return p.evaluate(() => ({ ses: LM.load().sessioni, timer: LM.load().timer, vivo: !!LM.timerVivo(), conc: document.body.classList.contains('in-concentrazione') })); };
  const adesso = await p.evaluate(() => Date.now());
  for (const [n, ore] of [['7 ore', 7], ['3 giorni', 72]]) {
    const i = +adesso - Number(ore) * H - 25 * 60000;
    const r = await conTimer({ tipo: 'blocco', inizio: i, fine: i + 25 * 60000, durata: 25 });
    ok('25 minuti finiti con l’app chiusa, riaperta dopo ' + n + ': la sessione c’è', r.ses.length === 1 && r.ses[0].minuti === 25, JSON.stringify(r.ses.map((x) => x.minuti)));
    ok('  nel giorno in cui è partita, e il timer è chiuso', r.ses.length === 1 && r.ses[0].giorno === await p.evaluate((x) => { const d = new Date(x); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, i) && !r.timer && !r.conc, r.ses[0] && r.ses[0].giorno);
    await p.reload(); await p.waitForTimeout(700);
    ok('  e riaprendo ancora resta una sola', await p.evaluate(() => LM.load().sessioni.length) === 1);
  }
  { const i = adesso - 20 * H; const r = await conTimer({ tipo: 'blocco', inizio: i, fine: i + 25 * 60000, durata: 25, fermoDa: i + 10 * 60000 });
    ok('messo in pausa a 10 minuti e dimenticato: restano i 10 minuti', r.ses.length === 1 && r.ses[0].minuti === 10, JSON.stringify(r.ses.map((x) => x.minuti))); }
  { const i = adesso - 30 * H; const r = await conTimer({ tipo: 'libero', inizio: i, fine: 0, durata: 0 });
    ok('«senza fine» dimenticato: resta da confermare, senza un numero inventato', r.ses.length === 1 && r.ses[0].daConfermare === true && r.ses[0].minuti === 0 && !r.timer, JSON.stringify(r.ses));
    const m = await p.evaluate(() => { const x = LM.load().sessioni[0]; if (!x) return null; LM.modificaSessione(x.id, { minuti: 40 }); const y = LM.load().sessioni[0]; return [y.minuti, !!y.daConfermare]; });
    ok('  e scritti i minuti vale come le altre', !!m && m[0] === 40 && m[1] === false, JSON.stringify(m)); }
  { const f = adesso - 50 * H; const r = await conTimer({ tipo: 'pomodoro', inizio: f - 25 * 60000, fine: f, durata: 25, inPausa: true, pausaDa: f, pausaFine: f + 300000 });
    ok('un pomodoro in pausa da giorni non riparte da solo', !r.vivo && !r.timer && r.ses.length === 0, JSON.stringify(r.timer)); }
  { const r = await p.evaluate(async () => { const s = LM.load(); s.sessioni = []; s.timer = { azioneId: null, areaId: 'studio', tipo: 'blocco', testo: 'Vecchio', inizio: Date.now() - 9 * 3600000, fine: Date.now() - 8.5 * 3600000, durata: 30, ciclo: 1, inPausa: false, fermatoA: 0 }; LM.avviaTimerDati({ azioneId: null, areaId: null, tipo: 'blocco', testo: 'Nuovo', inizio: Date.now(), fine: Date.now() + 60000, durata: 1, ciclo: 1, inPausa: false, fermatoA: 0 }); const o = LM.load().sessioni.map((x) => x.testo + x.minuti); LM.fermaTimerDati(); return o; });
    ok('farne partire un altro non scrive sopra a quello mai chiuso', r.join() === 'Vecchio30', r.join()); }
  for (const [tasto, nome] of [['btn-nonora', 'Più tardi'], ['btn-salta', 'Salta oggi']]) {
    const r = await p.evaluate(async (id) => {
      const s = LM.load(); s.sessioni = []; s.timer = null; const t = LM.todayKey(); const ab = id === 'btn-salta';
      s.azioni = s.azioni.filter((a) => a.data !== t); s.abitudini = ab ? [Object.assign({}, s.abitudini[0], { fatti: {}, salti: {}, ora: null, oreGiorno: {}, giorni: [0, 1, 2, 3, 4, 5, 6], a: null })] : [];
      LM.save(); if (!ab) LM.aggiungiAzione('Da rimandare', 'studio');
      location.hash = '#/rituali'; await new Promise((q) => setTimeout(q, 300)); location.hash = '#/oggi'; await new Promise((q) => setTimeout(q, 700));
      const b = document.getElementById(id); if (!b) return 'manca il tasto';
      const v = document.querySelector('.focus-scena'); const chi = ab ? LM.load().abitudini.map((h) => h.id) : LM.load().azioni.filter((a) => a.data === t).map((a) => a.id);
      const az = LM.azioneAdesso().azione; const i = Date.now() - 12 * 60000; void v; void chi;
      LM.avviaTimerDati({ azioneId: az.id, areaId: 'studio', tipo: 'blocco', testo: 'x', inizio: i, fine: i + 25 * 60000, durata: 25, ciclo: 1, inPausa: false, fermatoA: 0 });
      b.click(); await new Promise((q) => setTimeout(q, 300)); return LM.load().sessioni.map((x) => x.minuti).join();
    }, tasto);
    ok('«' + nome + '» con il timer a 12 minuti: i 12 minuti restano', r === '12', r || 'persi');
  }
  { await p.evaluate(() => { const s = LM.load(); s.timer = null; const g = (n) => LM.addDays(LM.todayKey(), -n); const r: any = (n, m) => ({ id: 'ses-' + n, giorno: g(n), areaId: 'studio', azioneId: null, testo: 'Vecchia ' + n, tipo: 'blocco', inizio: Date.now() - n * 86400000, minuti: m, creata: 1, aggiornata: 1 }); s.sessioni = [r(1, 25), r(40, 33)]; s.minuti = { [g(60)]: { studio: 47 } }; LM.save(); location.hash = '#/plancia'; });
    await p.waitForTimeout(700); await p.evaluate(() => document.getElementById('riep-tempo').click()); await p.waitForTimeout(700);
    const testo = await p.evaluate(() => document.getElementById('sheet-corpo').textContent);
    ok('il pannello mostra anche quella di quaranta giorni fa', /Vecchia 40/.test(testo), testo.slice(0, 80));
    ok('e i minuti della prima versione, che erano un totale', /47 ?min/.test(testo), testo.slice(-120)); }

  ok('nessun errore in pagina', err.length === 0, err.slice(0, 2).join(' · '));
  await b.close(); srv.close();
  console.log(fail ? '\n>>> ' + fail + ' GUAI' : '\n>>> TUTTO A POSTO');
  process.exit(fail ? 1 : 0);
})();
