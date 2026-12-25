/* LA SINCRONIZZAZIONE CHE NON SI FA NOTARE (dicembre 2026).
   Nasce da una lamentela precisa: «apro l'app e trovo venti notifiche che mi
   dicono che sta parlando col cloud; la apro sull'altro dispositivo e mi
   chiede cose a cui ho già risposto; avvio un timer e sull'altro non
   compare subito, e prima di lui arrivano venti cose diverse». Keep, Notion,
   Note di Apple non fanno niente di tutto questo: funzionano senza farsi
   notare. Questa prova lo pretende, con tre dispositivi veri sullo stesso
   account, contro l'emulatore di Firebase, e una rete da telefono (ogni
   richiesta al cloud ci mette 150 ms in più).
   Su ogni dispositivo un registratore annota tutto quello che compare
   (messaggini, strisce, avvisi, fogli, coriandoli, XP che volano, suoni,
   vibrazioni, notifiche, l'app sbiadita) e la prova pretende:
     chiacchiere  nessuna comparsa sul cloud in una sessione normale fra più
                  dispositivi: accesso, modifiche che vanno e vengono, rete
                  che cade e torna, il cloud che rifiuta per qualche secondo
                  (l'ascolto che cade e si riattacca)
     domande      nessuna domanda già risolta altrove: il check-in chiuso
                  sul computer non si ripropone sul telefono, la notte
                  raccontata sul computer non si richiede; e una domanda già
                  aperta si chiude da sola quando la risposta arriva
     feste        niente festa per le cose fatte altrove: la giornata chiusa
                  su un altro dispositivo, il timer di un altro dispositivo
                  finito mentre questo era chiuso
     timer        un timer avviato (e fermato) su un dispositivo compare
                  (e sparisce) su quello aperto in meno di due secondi
     apertura     un dispositivo che si apre vede subito i suoi dati, poi
                  quelli di adesso col timer che gira: due stati, non una
                  sfilata di stati intermedi
   Su a0eaefc (prima della sync silenziosa) è rossa.
   node prove/cloud/silenzio.ts     (CHROMIUM=/percorso/di/chrome se serve) */
import * as em from '../comune/emulatore.ts';
const { ok, guai } = em.conto();

/* il registratore: gira in ogni pagina prima del codice dell'app */
const REGISTRATORE = `(function(){
  const T = () => Math.round(performance.timeOrigin + performance.now());
  const ev = window.__eventi = [];
  const rec = (tipo, testo) => ev.push({ t: T(), tipo, testo: String(testo || '').replace(/\\s+/g, ' ').trim().slice(0, 160) });
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        const id = n.id || '', c = typeof n.className === 'string' ? n.className : '';
        if (/(^| )toast( |$)/.test(c)) rec('toast', n.textContent);
        else if (id.indexOf('lm-') === 0 && !/stile$/.test(id)) rec('striscia #' + id, n.textContent);
        else if (c === 'avviso-ovl') rec('avviso', n.textContent);
        else if (c === 'festa') rec('festa', 'coriandoli');
        else if (c === 'vola-xp') rec('xp', n.textContent);
      });
      else if (m.type === 'attributes') {
        const el = m.target;
        if (el.id === 'sheet-overlay' && !el.hidden) { const tt = document.getElementById('sheet-titolo'); rec('foglio', tt && tt.textContent); }
        if (el.classList && el.classList.contains('tela-festa') && el.style.display === 'block') rec('festa', 'pioggia');
        if (el === document.documentElement && el.classList.contains('lm-aggiornando')) rec('sbiadito', 'html.lm-aggiornando');
      }
    }
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
  try { const AC = window.AudioContext; if (AC) { const o = AC.prototype.createOscillator; let ult = 0; AC.prototype.createOscillator = function () { const t = T(); if (t - ult > 300) rec('suono', ''); ult = t; return o.apply(this, arguments); }; } } catch (e) {}
  try { navigator.vibrate = function (q) { rec('vibrazione', JSON.stringify(q)); return true; }; } catch (e) {}
  try { const N = function (t, o) { rec('notifica', t + ' ' + ((o && o.body) || '')); }; N.permission = 'granted'; N.requestPermission = () => Promise.resolve('granted'); window.Notification = N; } catch (e) {}
  try { if (window.ServiceWorkerRegistration) ServiceWorkerRegistration.prototype.showNotification = function (t, o) { rec('notifica', t + ' ' + ((o && o.body) || '')); return Promise.resolve(); }; } catch (e) {}
})();`;

(async () => {
  const E = await em.accendi(9400);
  const srv: any = await em.servi(E.P.sito, process.env.LIFEMAX_SITO);
  const B = em.banco(E), N = em.nuvola(E);
  await B.avvia();
  /* le sette del mattino a Roma per tutti: è l'ora del check-in, e la
     notte si può chiedere fino alle due del pomeriggio */
  const d = new Date();
  const skew = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 6, 0, 0) - Date.now();
  const RITARDO = 150;
  const contesto = async (tipo) => {
    const c = await B.contesto({ tipo, skew, init: REGISTRATORE });
    await c.route('http://127.0.0.1:' + E.P.firestore + '/**', (r) => setTimeout(() => r.continue().catch(() => {}), RITARDO));
    return c;
  };
  const eventi = async (p, da) => (await p.evaluate(() => window.__eventi || []).catch(() => [])).filter((e) => e.t >= (da || 0));
  const ora = () => Date.now();
  const pagina = async (ctx, hash) => {
    const p = await ctx.newPage();
    p.__err = []; p.on('pageerror', (e) => p.__err.push(String(e)));
    await p.goto('http://127.0.0.1:' + E.P.sito + '/index.html' + (hash || ''));
    return p;
  };
  const timerVisto = (p) => p.evaluate(() => { const e = document.querySelector('[data-timer-cifre]'); return !!(e && e.getClientRects().length); }).catch(() => false);
  const errori = [];
  try {
    await N.pulisci();
    /* ------------------------------------------------- tre dispositivi */
    const cA = await contesto('pc'), cB = await contesto('iphone'), cC = await contesto('ipad');
    const A = await B.dispositivo('computer', { ctx: cA });
    await B.accedi(A, 'mario', 'mario@prova.it');
    await A.evaluate(() => { const s = LM.load(); s.onboarded = true; s.profilo.nome = 'Mario'; LM.save(); for (let i = 0; i < 4; i++) LM.aggiungiAzione('Cosa ' + i, null); });
    await B.calma(A, 1500);
    /* il telefono: nuovo, si accede dall'inizio */
    let T = await B.dispositivo('telefono', { ctx: cB });
    const tAccesso = ora();
    await B.accedi(T, 'mario', 'mario@prova.it');
    await B.calma(T, 2500);
    /* il tablet: entra una volta e si chiude (lo si riapre fra giorni) */
    let I = await B.dispositivo('tablet', { ctx: cC });
    await B.accedi(I, 'mario', 'mario@prova.it');
    await B.calma(I, 2000);
    await I.evaluate(() => { localStorage.setItem('__ultima-vera', localStorage.getItem('lm-ultima-sincronia') || ''); });
    await I.close();
    const sulTelefono = [];
    const raccogli = async (p, da, fase, tranne?: any) => { (await eventi(p, da)).forEach((e) => { if (e.tipo !== tranne) sulTelefono.push(Object.assign({ fase }, e)); }); };
    await raccogli(T, tAccesso, 'accesso da un dispositivo nuovo');

    /* --------------------------------------- 1. modifiche che vanno e vengono */
    let t0 = ora();
    await A.evaluate(() => { LM.aggiungiAzione('Dal computer', null); });
    await T.evaluate(() => { LM.aggiungiAzione('Dal telefono', null); });
    await B.calmaTutti([A, T], 1500);
    /* la giornata chiusa sul computer: niente festa sul telefono */
    await A.evaluate(() => { LM.azioniDiOggi().forEach((a) => { if (!a.done) LM.completaAzione(a.id); }); });
    await B.calmaTutti([A, T], 2500);
    const arrivate = await T.evaluate(() => LM.azioniDiOggi().every((a) => a.done) && LM.azioniDiOggi().length >= 6);
    ok('(preparazione) la giornata chiusa sul computer arriva sul telefono', arrivate);
    await raccogli(T, t0, 'modifiche dagli altri e giornata chiusa altrove');

    /* -------------------------------------- 2. la rete che cade e torna */
    t0 = ora();
    for (let k = 0; k < 3; k++) {
      await cB.setOffline(true); await T.evaluate(() => window.dispatchEvent(new Event('offline')));
      await T.evaluate((k) => LM.aggiungiAzione('Senza rete ' + k, null), k);
      await A.evaluate((k) => LM.aggiungiAzione('Mentre il telefono è giù ' + k, null), k);
      await T.waitForTimeout(7000);
      await cB.setOffline(false); await T.evaluate(() => window.dispatchEvent(new Event('online')));
      await T.waitForTimeout(3000);
    }
    /* il cloud che dice di no per qualche secondo: l'ascolto cade, i giri
       non riescono, poi tutto torna */
    await N.regole("rules_version = '2';\nservice cloud.firestore { match /databases/{database}/documents { match /{x=**} { allow read, write: if false; } } }");
    await T.evaluate(() => LM.aggiungiAzione('Mentre il cloud dice di no', null));
    await T.waitForTimeout(6000);
    await N.regole(E.regole);
    await T.waitForTimeout(5000);
    await T.evaluate(() => LM.aggiungiAzione('Dopo il no', null));
    await B.calmaTutti([A, T], 4000);
    const tutteSu = await A.evaluate(() => ['Senza rete 0', 'Senza rete 2', 'Mentre il cloud dice di no', 'Dopo il no'].every((x) => LM.load().azioni.some((a) => a.testo === x)));
    ok('(preparazione) dopo rete e rifiuti, quello scritto sul telefono è arrivato sul computer', tutteSu);
    await raccogli(T, t0, 'rete che cade e torna, cloud che rifiuta, ascolto che si riattacca');

    /* ------------------------------------- 3. il timer, col telefono aperto */
    /* il timer parte sulla cosa di adesso, quella che la schermata «Oggi»
       mostra grande: tutto il resto di oggi è già fatto */
    await A.evaluate(() => { LM.azioniDiOggi().forEach((a) => { if (!a.done) LM.completaAzione(a.id); }); LM.aggiungiAzione('Scrivere il capitolo', null); });
    await B.calmaTutti([A, T], 2000);
    await T.evaluate(() => { location.hash = '#/oggi'; }); await T.waitForTimeout(800);
    const latenze = [];
    t0 = ora();
    for (let k = 0; k < 3; k++) {
      /* subito dopo un'altra modifica: dentro una raffica */
      await A.evaluate((k) => LM.aggiungiBacklog('Raffica ' + k, null), k);
      const parti = ora();
      await A.evaluate(() => { const az = LM.load().azioni.find((x) => x.testo === 'Scrivere il capitolo'); const t = Date.now(); LM.avviaTimerDati({ azioneId: az.id, areaId: null, tipo: 'blocco', testo: '', inizio: t, fine: t + 25 * 60000, durata: 25, ciclo: 0, inPausa: false, fermatoA: 0, dispositivo: 'dcomputer' }); });
      const visto = await T.waitForFunction(() => { const e = document.querySelector('[data-timer-cifre]'); return !!(e && e.getClientRects().length); }, null, { timeout: 8000, polling: 20 }).then(() => ora() - parti, () => 8000);
      await A.waitForTimeout(1200);
      const ferma = ora();
      await A.evaluate(() => LM.fermaTimerDati());
      const sparito = await T.waitForFunction(() => !document.querySelector('[data-timer-cifre]'), null, { timeout: 8000, polling: 20 }).then(() => ora() - ferma, () => 8000);
      latenze.push({ avvio: visto, fermo: sparito });
      await A.waitForTimeout(2500);
    }
    const peggiore = Math.max(...latenze.map((l) => Math.max(l.avvio, l.fermo)));
    ok('timer: avviato o fermato sul computer, il telefono aperto lo mostra in meno di 2 s (rete da 150 ms)', peggiore < 2000, latenze);
    await raccogli(T, t0, 'timer dal computer');

    /* tornare sull'app: il telefono va in secondo piano e ne torna, e intanto
       il suo orologio va avanti di `ms` (più di un minuto: si riallinea) */
    const torna = async (p, ms) => {
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      await B.avanti(p, ms);
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    };
    const foglioAperto = (p, re) => p.waitForFunction((src) => !document.getElementById('sheet-overlay').hidden && new RegExp(src, 'i').test(document.getElementById('sheet-titolo').textContent), re.source, { timeout: 6000 }).then(() => true, () => false);

    /* ---------------- 4. il check-in chiuso sul computer non torna sul telefono */
    await A.reload(); await A.waitForFunction(() => window.LM, null, { timeout: 20000 });
    const ckA = await foglioAperto(A, /Check-in/);
    ok('(preparazione) sul computer, riaperto, il check-in si propone', ckA);
    await A.keyboard.press('Escape');
    await B.calmaTutti([A, T], 1500);
    t0 = ora();
    await torna(T, 61000);
    await T.waitForTimeout(4000);
    await raccogli(T, t0, 'il telefono torna sull’app dopo il check-in chiuso sul computer');
    await T.keyboard.press('Escape').catch(() => {}); await T.waitForTimeout(300);

    /* ----------- 5. la domanda aperta che trova la risposta altrove */
    /* il telefono torna sull'app cinque ore dopo: gli si chiede della notte
       (è giusto: nessuno l'ha ancora raccontata) */
    t0 = ora();
    await torna(T, 5 * 3600000);
    const aperta = await foglioAperto(T, /sonno/);
    ok('(preparazione) tornando sull’app dopo cinque ore, il telefono chiede della notte', aperta);
    /* e intanto la notte la si racconta sul computer */
    await A.evaluate(() => LM.registraNotte(LM.todayKey(), { sonno: '23:30', sveglia: '07:15', prec: 'circa' }));
    const chiusa = await T.waitForFunction(() => document.getElementById('sheet-overlay').hidden, null, { timeout: 6000, polling: 50 }).then(() => true, () => false);
    ok('domande: la notte raccontata sul computer chiude da sola la domanda aperta sul telefono', aperta && chiusa);
    if (!chiusa) await T.keyboard.press('Escape').catch(() => {});
    await B.calmaTutti([A, T], 1500);
    /* qui il foglio della notte era giusto: contano tutte le altre comparse */
    await raccogli(T, t0, 'la domanda della notte, risolta sul computer', 'foglio');

    /* -------------- 6. il telefono chiuso, riaperto: dati di adesso, niente domande */
    /* (il suo orologio torna quello degli altri: le cinque ore erano finte) */
    await B.avanti(T, -(5 * 3600000 + 61000));
    await T.close();
    await A.evaluate(() => {
      for (let i = 0; i < 20; i++) LM.aggiungiAzione('Mattina ' + i, null);
      LM.azioniDiOggi().forEach((a) => { if (!a.done) LM.completaAzione(a.id); });
      LM.aggiungiAzione('Timer della mattina', null);
      const az = LM.load().azioni.find((x) => x.testo === 'Timer della mattina');
      const t = Date.now(); LM.avviaTimerDati({ azioneId: az.id, areaId: null, tipo: 'blocco', testo: '', inizio: t, fine: t + 25 * 60000, durata: 25, ciclo: 0, inPausa: false, fermatoA: 0, dispositivo: 'dcomputer' });
    });
    await B.calma(A, 2500);
    const attese = await A.evaluate(() => LM.azioniDiOggi().filter((a) => a.done).length + '/' + LM.azioniDiOggi().length);
    t0 = ora();
    T = await pagina(cB, '#/oggi');
    const stati = [];
    while (ora() - t0 < 9000) {
      const c = await T.evaluate(() => window.LM ? JSON.stringify({ timer: !!document.querySelector('[data-timer-cifre]'), fatte: LM.azioniDiOggi().filter((a) => a.done).length + '/' + LM.azioniDiOggi().length }) : '').catch(() => '');
      if (c && (!stati.length || stati[stati.length - 1].k !== c)) stati.push({ t: ora() - t0, k: c });
      await T.waitForTimeout(30);
    }
    const ultimo = stati.length ? JSON.parse(stati[stati.length - 1].k) : {};
    const quandoTimer = (stati.find((s) => JSON.parse(s.k).timer) || {}).t;
    ok('apertura: il timer avviato sul computer è a vista sul telefono appena aperto', !!ultimo.timer && ultimo.fatte === attese, { stati, quandoTimer, attese });
    ok('apertura: dai dati di qui a quelli di adesso in un passo solo, senza stati intermedi', stati.length <= 2, stati);
    await raccogli(T, t0, 'riapertura del telefono dopo una mattina sul computer');

    /* ------------------- 7. il timer di un altro, finito mentre eri via */
    /* per il computer il timer è finito da trenta secondi (aspetta: tocca a
       chi l'ha avviato); per il telefono, il cui orologio va tre minuti
       avanti, da più di due minuti: lo prende in carico lui */
    await B.avanti(T, 3 * 60000);
    const t7 = ora();
    await A.evaluate(() => { const az = LM.load().azioni.find((x) => x.testo === 'Timer della mattina'); const t = Date.now(); LM.avviaTimerDati({ azioneId: az.id, areaId: null, tipo: 'blocco', testo: '', inizio: t - 25 * 60000 - 30000, fine: t - 30000, durata: 25, ciclo: 0, inPausa: false, fermatoA: 0, dispositivo: 'daltro' }); });
    await B.calmaTutti([A, T], 4000);
    t0 = ora();
    await T.waitForTimeout(3000);
    const chiuso = await T.evaluate(() => !LM.timerVivo());
    const preso = await T.evaluate(() => LM.load().sessioni ? JSON.stringify(LM.load().sessioni.slice(-1)) : '');
    ok('(preparazione) il timer finito altrove il telefono lo chiude da sé', chiuso, preso);
    await raccogli(T, t7, 'timer di un altro dispositivo, finito, preso in carico dal telefono');

    /* -------------------------- 8. il tablet, riaperto dopo tre giorni */
    await cC.addInitScript(() => { try { if (!sessionStorage.getItem('__fatto')) { sessionStorage.setItem('__fatto', '1'); localStorage.setItem('lm-ultima-sincronia', String(Date.now() - 3 * 86400000)); } } catch (e) {} });
    t0 = ora();
    I = await pagina(cC, '#/oggi');
    await I.waitForFunction(() => window.LM && LM.load().azioni.some((a) => a.testo === 'Timer della mattina'), null, { timeout: 15000 }).catch(() => {});
    await I.waitForTimeout(3000);
    const tablet = await eventi(I, t0);
    tablet.forEach((e) => sulTelefono.push(Object.assign({ fase: 'tablet riaperto dopo tre giorni' }, e)));

    /* ----------------------------------------------------------- i conti */
    const chiacchiere = sulTelefono.filter((e) => ['toast', 'avviso', 'sbiadito'].includes(e.tipo) || /^striscia/.test(e.tipo));
    ok('chiacchiere: nessun messaggio, striscia o avviso sul cloud in tutta la sessione', !chiacchiere.length, chiacchiere.map((e) => e.fase + ': ' + e.tipo + ' «' + e.testo + '»'));
    const domande = sulTelefono.filter((e) => e.tipo === 'foglio');
    ok('domande: nessuna domanda già risolta altrove (check-in chiuso sul computer, notte raccontata)', !domande.length, domande.map((e) => e.fase + ': «' + e.testo + '»'));
    const feste = sulTelefono.filter((e) => ['festa', 'xp', 'suono', 'vibrazione', 'notifica'].includes(e.tipo));
    ok('feste: niente coriandoli, XP, suoni, vibrazioni o notifiche per cose fatte altrove', !feste.length, feste.map((e) => e.fase + ': ' + e.tipo + ' ' + e.testo));
    for (const p of [A, T, I]) if (p.__err && p.__err.length) errori.push(p.__err.slice(0, 2));
    ok('nessun errore in pagina', !errori.length, errori);
  } catch (e) {
    ok('la prova è arrivata in fondo', false, String(e && e.stack || e));
  } finally {
    await B.chiudi(); srv.close(); await E.spegni();
  }
  console.log(guai() ? '\n' + guai() + ' problemi' : '\ntutto a posto');
  process.exit(guai() ? 1 : 0);
})();
