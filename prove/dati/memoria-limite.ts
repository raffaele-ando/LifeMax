/* LA MEMORIA DEL BROWSER PIENA, E IL REGISTRO CHE PARLAVA TROPPO.

   Nata da un registro tecnico vero (4 dicembre 2026, un PC con Windows,
   l'app installata, versione 2fb90a2): «localStorage: 5015 KB in totale,
   5013 KB di LifeMax», cioè la memoria del sito piena fino all'orlo, con
   dati da un mese scarso. E nello stesso registro, copiato parola per
   parola, l'avviso di Firestore per una scrittura non riuscita: dentro c'era
   il CORPO della richiesta — 190 KB di attività, calendario, diario.
   Ogni parte falliva su 2fb90a2.

     pieno     una vita normale — mesi di dati, un calendario con tanti
               eventi, le copie di sicurezza, i punti dell'annulla, una
               copia messa da parte — non supera il budget di LifeMax nella
               memoria del browser (2,5 milioni di caratteri, metà della
               quota), e niente di quello che conta si perde per starci
     avvio     una memoria GIÀ piena com'era quella (copie vecchie non
               compresse, dodici punti grossi, un registro con un corpo di
               richiesta dentro) rientra da sola alla prima apertura: lo
               stato intatto, la copia più nuova e quelle senza proprietario
               al loro posto, la copia da parte ancora leggibile, e una
               copia di sicurezza si scrive ancora (V4-02)
     registro  quello che la console dice entra nel registro tagliato (al
               più 600 caratteri) e SENZA il corpo delle richieste; una riga
               enorme non supera il tetto del registro; l'intestazione dice
               quali chiavi pesano di più
     meno      le cose tolte sull'altro dispositivo (con la loro lapide) non
               fanno gridare «ci sono meno elementi»; una perdita senza
               lapide sì; e la fusione arrivata da fuori non diventa una
               modifica da rimandare su (niente eco)
     muto      il cloud irraggiungibile con la rete «accesa»: quando torna,
               la modifica parte entro pochi secondi, senza aspettare che
               l'app vada in secondo piano e torni

   node prove/dati/memoria-limite.ts [parte…]   (CHROMIUM=/percorso/di/chrome se serve) */
/* si divide in 5 parti (comune/parti.ts) */
import { mio, SPOSTA } from '../comune/parti.ts';
import * as em from '../comune/emulatore.ts';
const { ok, guai } = em.conto();
const scelte = process.argv.slice(2);
const parte = (n) => (!scelte.length || scelte.indexOf(n) >= 0) && mio();
const BUDGET = 2500000;

/* MESI DI VITA NORMALE, scritti nello stato (in pagina): sette cose al
   giorno, le abitudini, il check-in, il voto, la review, il diario; e un
   calendario collegato, i cui eventi diventano attività. Le parole sono
   inventate e ripetitive, come nelle altre prove: niente di nessuno. */
function genera(giorni, eventi, seme) {
  const s = LM.load();
  s.onboarded = true; s.profilo.nome = 'Pia';
  const aree = s.aree.map((a) => a.id);
  const ora = Date.now();
  let n = 0; const rid = () => seme + (n++).toString(36) + Math.random().toString(36).slice(2, 6);
  const dk = (t) => LM.dayKey(new Date(t));
  for (let h = 0; h < 8; h++) s.abitudini.push({ id: seme + 'h' + h, testo: 'Abitudine ' + h + ' con un nome normale', areaId: aree[h % aree.length], giorni: [0, 1, 2, 3, 4, 5, 6], ora: null, durata: null, creata: ora - giorni * 86400000, fatti: {}, da: dk(ora - giorni * 86400000), a: null, salti: {} });
  for (let g = giorni; g >= 0; g--) {
    const t = ora - g * 86400000, k = dk(t);
    for (let i = 0; i < 7; i++) {
      const fatta = i % 3 !== 0;
      s.azioni.push({ id: rid(), areaId: aree[i % aree.length], testo: 'Cosa da fare numero ' + i + ' del giorno, scritta in modo normale', ifThen: '', mit: i === 0, done: fatta, data: k, doneAt: fatta ? t + i * 3600000 : null, creata: t, ora: i < 3 ? '09:00' : null, durata: i < 3 ? 30 : null, passoDi: null });
    }
    s.abitudini.forEach((h, j) => { if ((g + j) % 3) h.fatti[k] = true; });
    s.checkins.push({ id: seme + 'c' + g, data: k, ts: t + 1000, energia: 3, focus: 4, umore: 3, contesto: 'casa' });
    s.valutazioni[k] = {}; aree.forEach((a) => { s.valutazioni[k][a] = 3 + (g % 3); });
    s.reviewSera[k] = { ts: t, vittoria: 'ho finito la cosa principale della giornata', blocco: 'troppe notifiche', shutdown: true };
    for (let r = 0; r < 6; r++) s.registro.push({ ts: t + r * 1000, cat: 'azione', testo: 'Completata «Cosa da fare numero ' + r + ' del giorno» (+10 XP)', imp: false });
  }
  for (let e = 0; e < eventi; e++) {
    const t = ora + (e % 120 - 30) * 86400000;
    s.azioni.push({ id: rid(), areaId: aree[0], testo: 'Riunione di progetto numero ' + e + ' con il gruppo', ifThen: '', mit: false, done: false, data: dk(t), doneAt: null, creata: ora, ora: '10:00', durata: 60, passoDi: null, cal: { p: 'google', c: 'lavoro@gruppo', id: 'ev' + e, v: 'v1' } });
  }
  LM.save();
  return localStorage.getItem('lifemax.v2').length;
}

/* quanto occupa LifeMax nella memoria del browser, e le chiavi più grosse */
function misura() {
  let mio = 0, tot = 0; const per = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i) || ''; const n = k.length + (localStorage.getItem(k) || '').length;
    tot += n;
    if (/^(lifemax|lm-)/.test(k)) {
      mio += n;
      const g = k.replace(/^(lifemax\.(?:annulla\.p|recupero|daparte|lab3))\..*$/, '$1.*');
      per[g] = (per[g] || 0) + n;
    }
  }
  return { mio, tot, per: Object.keys(per).sort((a, b) => per[b] - per[a]).slice(0, 6).map((k) => k + ' ' + Math.round(per[k] / 1024) + 'K').join(' · ') };
}

/* lo specchio del calendario come lo scrive src/calendari/server.ts */
function specchio(uid, quanti) {
  const ev = {};
  for (let e = 0; e < quanti; e++) {
    const i = Date.now() + (e - 200) * 3 * 3600000;
    ev['google|lavoro@gruppo|ev' + e] = { p: 'google', c: 'lavoro@gruppo', id: 'ev' + e, t: 'Riunione di progetto numero ' + e + ' con il gruppo', i: i, f: i + 3600000, v: 'v' + e, org: true, altri: true };
  }
  localStorage.setItem('lifemax.calendari.specchio', JSON.stringify({ uid: uid, seq: quanti, accesi: '{"google":["lavoro@gruppo"]}', ev: ev, conti: {}, finestra: 400 * 86400000 }));
}

(async () => {
  const E = await em.accendi(8300 + SPOSTA);
  const srv: any = await em.servi(E.P.sito);
  const B = em.banco(E), N = em.nuvola(E);
  await B.avvia();
  const FS = 'http://127.0.0.1:' + E.P.firestore + '/**';
  const righe = (p, re) => p.evaluate((s) => window.LMLog.righe().filter((r) => new RegExp(s).test(r.msg + ' ' + r.dati)).map((r) => ({ t: r.t, liv: r.liv, msg: r.msg.slice(0, 160), dati: r.dati.slice(0, 160) })), re.source);
  try {
    /* ============================================================ pieno */
    if (parte('pieno')) {
      const P = await B.dispositivo('pc');
      const dim = await P.evaluate('(' + genera.toString() + ')(90, 600, "a")');
      /* tutto quello che una vita normale ci mette accanto, per le strade
         vere dell'app */
      const fatto = await P.evaluate(() => {
        /* le copie di sicurezza: venticinque operazioni che ne prendono una */
        let copie = 0;
        for (let n = 0; n < 25; n++) { LM.aggiungiAzione('Una cosa in più ' + n, null); if (LM.backup('prima-import')) copie++; }
        /* il calendario che si riallinea: centinaia di eventi rinominati in
           un gesto, dodici volte — i punti dell'annulla */
        for (let g = 0; g < 12; g++) {
          const s = LM.load();
          s.azioni.forEach((a: any) => { if (a.cal) a.testo = 'Riunione rinominata ' + g + ' ' + a.id; });
          LM.save();
        }
        /* una copia messa da parte per un account uscito senza rete */
        const daParte = LM.mettiDaParte('acc-assente');
        return { copie, daParte, punti: LM.puntiDiRitorno().length, azioni: LM.load().azioni.length };
      });
      await P.evaluate('(' + specchio.toString() + ')("", 1500)');
      /* un salvataggio che non si leggeva, messo da parte da `load` */
      await P.evaluate(() => { localStorage.setItem('lifemax.recupero.' + (Date.now() - 86400000), localStorage.getItem('lifemax.v2').slice(0, -7)); });
      /* e il cloud che non risponde: l'SDK dice nella console la scrittura
         non riuscita, col corpo della richiesta (quattro volte) */
      await P.evaluate(() => {
        for (let i = 0; i < 4; i++) {
          console.warn('[2026-12-04T17:4' + i + ':00.000Z]  @firebase/firestore:', "Firestore (12.16.0): RestConnection RPC 'Commit' 0x" + i + ' failed with error: ', { code: 'unavailable', name: 'FirebaseError' }, 'url: ', 'https://firestore.googleapis.com/v1/projects/x/databases/(default)/documents:commit', 'request:', { writes: [{ update: { fields: { data: { stringValue: JSON.stringify(LM.snapshotPerCloud()) } } } }] });
        }
      });
      await P.waitForTimeout(1200);
      const prima = await P.evaluate(misura);
      ok('pieno una vita normale (stato ' + Math.round(dim / 1024) + ' KB) resta dentro il budget di ' + (BUDGET / 1e6) + ' M caratteri (adesso ' + Math.round(prima.mio / 1024) + ' KB: ' + prima.per + ')', prima.mio <= BUDGET, { prima, fatto });
      await P.reload(); await P.waitForFunction(() => window.LM && window.LM_AUTH, null, { timeout: 20000 }); await P.waitForTimeout(1500);
      const dopo = await P.evaluate(misura);
      const tiene = await P.evaluate(() => {
        const st = LM.copiaDaParte('acc-assente');
        return { azioni: LM.load().azioni.length, copie: LM.listBackups().length, nuova: (LM.listBackups()[0] || {}).motivo, daParte: st ? st.azioni.length : -1,
          recupero: LM.recuperi().some((r) => (r.testo || '').length > 100000 && /Riunione rinominata/.test(r.testo || '')), punti: LM.puntiDiRitorno().length };
      });
      ok('pieno …e riaprendo resta dentro (' + Math.round(dopo.mio / 1024) + ' KB: ' + dopo.per + ')', dopo.mio <= BUDGET, dopo);
      ok('pieno …e niente di quello che conta si è perso: lo stato, la copia più nuova, la copia da parte, il salvataggio illeggibile', tiene.azioni === fatto.azioni && tiene.copie >= 1 && tiene.nuova === 'prima-import' && tiene.daParte > 0 && tiene.recupero, tiene);
      const unaCopia = await P.evaluate(() => { const n = LM.listBackups().length; LM.aggiungiAzione('Prima di importare', null); return { fatta: LM.backup('prima-import'), n0: n, n1: LM.listBackups().length, punto: (() => { LM.aggiungiAzione('E una per l’annulla', null); return LM.puntiDiRitorno().length; })() }; });
      ok('pieno …e una copia di sicurezza si scrive ancora, come i punti dell’annulla', unaCopia.fatta === true && unaCopia.n1 >= 1 && unaCopia.punto >= 1, unaCopia);
      ok('pieno …e dopo, ancora dentro il budget', (await P.evaluate(misura)).mio <= BUDGET);
      await P.ctx.close();
    }
    /* ============================================================ avvio */
    if (parte('avvio')) {
      /* LA MEMORIA COM'ERA QUEL GIORNO, scritta a mano: lo stato vero di
         mesi; sei copie di prima della compressione (intere) e una senza
         proprietario di un'altra vita; dodici punti grossi; una copia da
         parte non compressa; lo specchio del calendario; e il registro con
         dentro il corpo di una richiesta */
      const P = await B.dispositivo('pc');
      const pieno = await P.evaluate('(' + genera.toString() + ')(60, 300, "b")');
      await P.evaluate('(' + specchio.toString() + ')("", 1200)');
      const preparato = await P.evaluate(([gen]) => {
        const stato = localStorage.getItem('lifemax.v2');
        /* un'altra vita: gli stessi numeri, altri id */
        const altra = stato.replace(/"id":"b/g, '"id":"z');
        const ora = Date.now();
        const copie = [];
        for (let i = 0; i < 6; i++) copie.push({ ts: ora - i * 3600000, motivo: i === 0 ? 'prima-del-ripristino' : 'prima-import', data: stato, chi: '' });
        copie.push({ ts: ora - 40 * 86400000, motivo: 'prima-import', data: altra, chi: '?' });
        localStorage.setItem('lifemax.backups.v1', JSON.stringify(copie));
        localStorage.setItem('lifemax.daparte.acc-assente', JSON.stringify({ ts: ora - 86400000, stato: JSON.parse(stato) }));
        const vecchie = JSON.parse(localStorage.getItem('lifemax.log.v1') || '[]');
        vecchie.push({ t: ora - 5000, ms: 1, liv: 'avviso', can: 'console', msg: "[2026-12-04T17:45:00.000Z]  @firebase/firestore: Firestore (12.16.0): RestConnection RPC 'Commit' 0x1a2b failed with error:  {\"code\":\"unavailable\",\"name\":\"FirebaseError\"} url:  https://firestore.googleapis.com/v1/projects/x/databases/(default)/documents:commit request: {\"writes\":[{\"update\":{\"fields\":{\"data\":{\"stringValue\":\"DATO-PERSONALE " + 'x'.repeat(190000) + '"}}}}]}', dati: '' });
        localStorage.setItem('lifemax.log.v1', JSON.stringify(vecchie));
        /* e i punti dell'annulla fin dove entrano, fino a dodici: la memoria
           resta piena */
        const indice = [];
        const tocco = { k: 'azioni', r: 'ix', p: ['testo'], a: 'R'.repeat(60), d: 'S'.repeat(60) };
        const t = []; while (JSON.stringify(t).length < 180000) t.push(tocco);
        const punto = JSON.stringify({ v: 2, t: t });
        for (let i = 0; i < 12; i++) {
          const id = 'pvecchio' + i;
          try { localStorage.setItem('lifemax.annulla.p.' + id, punto); } catch (e) { break; }
          indice.push({ id: id, da: ora - (i + 1) * 60000, fino: ora - i * 60000 });
        }
        localStorage.setItem('lifemax.annulla.v1', JSON.stringify(indice));
        void gen;
        return { azioni: JSON.parse(stato).azioni.length, stato: stato.length };
      }, [pieno]);
      const prima = await P.evaluate(misura);
      ok('avvio (preparazione) la memoria com’era: ' + Math.round(prima.mio / 1024) + ' KB di LifeMax (' + prima.per + ')', prima.mio > 4500000, prima);
      await P.reload(); await P.waitForFunction(() => window.LM && window.LM_AUTH, null, { timeout: 20000 }); await P.waitForTimeout(2500);
      const dopo = await P.evaluate(misura);
      ok('avvio alla prima apertura rientra da sola nel budget (' + Math.round(dopo.mio / 1024) + ' KB: ' + dopo.per + ')', dopo.mio <= BUDGET, dopo);
      const tiene = await P.evaluate(() => {
        const st = LM.copiaDaParte('acc-assente');
        const senza = LM.copieSenzaProprietario();
        const file = senza[0] ? LM.fileCopiaSenzaProprietario(senza[0].ts) : '';
        return { azioni: LM.load().azioni.length, copie: LM.listBackups().map((b) => b.motivo), senza: senza.length,
          fileSenza: !!file && /"id": "z/.test(file), daParte: st ? st.azioni.length : -1 };
      });
      ok('avvio …lo stato è intatto, la copia più nuova c’è, quella senza proprietario pure (e si scarica intera), la copia da parte si legge',
        tiene.azioni === preparato.azioni && tiene.copie[0] === 'prima-del-ripristino' && tiene.senza === 1 && tiene.fileSenza && tiene.daParte === preparato.azioni, tiene);
      const reg = await P.evaluate(() => ({ memoria: window.LMLog.righe().some((r) => /DATO-PERSONALE/.test(r.msg + r.dati)), disco: /DATO-PERSONALE/.test(localStorage.getItem('lifemax.log.v1') || ''), lungo: Math.max.apply(null, window.LMLog.righe().map((r) => r.msg.length)) }));
      ok('avvio …e il corpo della richiesta rimasto nel registro non c’è più, né in memoria né su disco', !reg.memoria && !reg.disco && reg.lungo <= 700, reg);
      const copia = await P.evaluate(() => { LM.aggiungiAzione('Dopo l’avvio', null); return { fatta: LM.backup('prima-import'), r: LM.restoreBackup(LM.listBackups()[1].ts), motivo: LM.motivoFermo() }; });
      ok('avvio …e le operazioni che sostituiscono i dati hanno ancora la loro copia (V4-02)', copia.fatta === true && copia.r === true, copia);
      ok('avvio …e dopo il ripristino, ancora dentro il budget', (await P.evaluate(misura)).mio <= BUDGET);
      await P.ctx.close();
    }
    /* ========================================================= registro */
    if (parte('registro')) {
      const P = await B.dispositivo('pc');
      const r = await P.evaluate(() => {
        const corpo = { writes: [{ update: { name: 'projects/x/databases/(default)/documents/users/u1', fields: { data: { stringValue: 'DATO-PERSONALE ' + 'a'.repeat(190000) } } } }] };
        /* come lo scrive l'SDK: il prefisso, l'errore, l'indirizzo, e il corpo */
        console.warn('[2026-12-04T17:45:00.000Z]  @firebase/firestore:', "Firestore (12.16.0): RestConnection RPC 'Commit' 0x1a2b3c4d failed with error: ", { code: 'unavailable', name: 'FirebaseError' }, 'url: ', 'https://firestore.googleapis.com/v1/projects/x/databases/(default)/documents:commit', 'request:', corpo);
        const a = window.LMLog.righe().slice(-1)[0];
        /* tutto in una stringa sola */
        console.error("RPC 'BatchGetDocuments' failed: request: " + JSON.stringify(corpo) + ' fine');
        const b = window.LMLog.righe().slice(-1)[0];
        /* e un messaggio enorme qualunque, senza corpo */
        console.warn('Z'.repeat(50000));
        const c = window.LMLog.righe().slice(-1)[0];
        window.LMLog.add('info', 'prova', 'Q'.repeat(300000), 'D'.repeat(300000));
        return { a: { n: a.msg.length, msg: a.msg.slice(0, 300) }, b: { n: b.msg.length, msg: b.msg.slice(0, 200) }, c: c.msg.length,
          personale: window.LMLog.righe().some((x) => /DATO-PERSONALE/.test(x.msg + x.dati)) };
      });
      ok('registro l’avviso di Firestore entra tagliato e senza il corpo della richiesta, ma con quello che serve (RPC, codice)', r.a.n <= 700 && /RPC 'Commit'/.test(r.a.msg) && /unavailable/.test(r.a.msg) && !r.personale, r);
      ok('registro …anche quando il corpo è dentro una stringa sola', r.b.n <= 700 && /BatchGetDocuments/.test(r.b.msg), r.b);
      ok('registro …e un messaggio enorme qualunque si taglia a 600 caratteri', r.c <= 610, r.c);
      await P.waitForTimeout(1500);
      const disco = await P.evaluate(() => { const v = localStorage.getItem('lifemax.log.v1') || ''; return { n: v.length, personale: /DATO-PERSONALE/.test(v) }; });
      ok('registro …su disco il registro resta sotto il suo tetto (24 000 caratteri), anche con una riga enorme', disco.n > 0 && disco.n <= 24000 && !disco.personale, disco);
      const testa = await P.evaluate(() => window.LMLog.ambiente());
      const riga = (testa.split('\n').find((l) => /chiavi più grosse/.test(l)) || '');
      ok('registro l’intestazione dice quali chiavi pesano di più', /lifemax\.v2 \d+ KB/.test(riga) && /lifemax\.log\.v1/.test(riga), riga);
      await P.ctx.close();
    }
    /* ============================================================ meno */
    if (parte('meno')) {
      await N.pulisci();
      const P = await B.dispositivo('pc'), T = await B.dispositivo('telefono', { tipo: 'iphone' });
      await B.accedi(P, 'ada', 'ada@prova.it'); await B.accedi(T, 'ada', 'ada@prova.it');
      await T.evaluate(() => { const s = LM.load(); s.onboarded = true; LM.save(); for (let i = 0; i < 10; i++) LM.aggiungiAzione('Cosa ' + i, null); });
      await B.calmaTutti([T, P], 3000); await B.calmaTutti([T, P], 1500);
      const n0 = await P.evaluate(() => LM.load().azioni.length);
      const t0 = await P.evaluate(() => Date.now());
      /* sul telefono si tolgono e si spuntano cose, una alla volta, come
         nel registro di quel giorno */
      for (let i = 0; i < 6; i++) {
        await T.evaluate((k) => { const a = LM.load().azioni.find((x) => x.testo === 'Cosa ' + k); LM.rimuoviAzione(a.id); }, i);
        await T.waitForTimeout(700);
      }
      await B.calmaTutti([T, P], 3000); await B.calmaTutti([T, P], 2000);
      await P.waitForTimeout(3000);
      const n1 = await P.evaluate(() => LM.load().azioni.length);
      const grida = (await righe(P, /MENO elementi|senza lapide/)).filter((x) => x.t >= t0 && x.liv === 'errore');
      const spiegate = (await righe(P, /tolt[ae] altrove, (con la sua|ognuna con la sua) lapide/)).filter((x) => x.t >= t0);
      ok('meno le cose tolte sul telefono arrivano sul PC (' + n0 + ' → ' + n1 + ') senza gridare «meno elementi»', n1 === n0 - 6 && grida.length === 0, { n0, n1, grida });
      ok('meno …e il registro dice che erano tolte, con la loro lapide (info)', spiegate.length > 0 && spiegate.every((x) => x.liv === 'info'), spiegate);
      /* una perdita vera, senza lapide, si grida ancora */
      const vera = await P.evaluate(() => {
        if (typeof LM.perdite !== 'function') return { manca: true };
        const prima = JSON.parse(JSON.stringify(LM.load()));
        prima.valutazioni['2026-11-30'] = { lavoro: 4 };
        const dopo = JSON.parse(JSON.stringify(prima));
        dopo.azioni.splice(0, 1);
        const k = Object.keys(dopo.valutazioni)[0]; if (k) delete dopo.valutazioni[k];
        const spiegata = JSON.parse(JSON.stringify(dopo));
        const tolta = prima.azioni[0];
        spiegata.cancellati.push({ k: 'azioni', chiave: 'i' + tolta.id, ts: Date.now(), vivo: false });
        if (k) spiegata.orologi['valutazioni/' + k] = Date.now();
        return { vera: LM.perdite(prima, dopo), spiegata: LM.perdite(prima, spiegata) };
      });
      ok('meno una cosa sparita senza lapide (una riga, un voto) è una perdita vera, e si dice; con la lapide e l’orologio no', !vera.manca && vera.vera.ignote === 2 && vera.spiegata.ignote === 0 && vera.spiegata.spiegate === 2, vera);
      /* e la fusione dal telefono non diventa una modifica del PC da rimandare su */
      const avviate = (await righe(P, /operazione avviata: sincronizzazione \(modifica\)/)).filter((x) => x.t >= t0);
      const eco = await P.evaluate(() => ({ sospeso: window.LMCloud.inSospeso(), marca: localStorage.getItem('lm-sospeso') }));
      ok('meno …e quello che arriva dall’altro dispositivo non torna su come una modifica del PC (nessuna eco)', avviate.length === 0 && eco.sospeso === false && !eco.marca, { avviate, eco });
      const parole = (await righe(P, /Modifica salvata sul dispositivo|modifiche salvate sul dispositivo/)).filter((x) => x.t >= t0);
      ok('meno …e il registro non chiama «modifica salvata» quello che è arrivato da fuori', parole.length === 0, parole);
      await P.ctx.close(); await T.ctx.close();
    }
    /* ============================================================= muto */
    if (parte('muto')) {
      await N.pulisci();
      const T = await B.dispositivo('pc');
      await B.accedi(T, 'eva', 'eva@prova.it');
      const uid = await B.uidDi(T);
      await T.evaluate(() => { const s = LM.load(); s.onboarded = true; LM.save(); LM.aggiungiAzione('Prima del silenzio', null); });
      await B.calma(T, 2500);
      /* il cloud non risponde più, e la rete resta «accesa»: nessun evento
         online/offline, come quel giorno. Le richieste partono e non tornano. */
      const appese = []; let appendi = true;
      await T.ctx.route(FS, (r) => { if (appendi) appese.push(r); else r.continue(); });
      await T.evaluate(() => LM.aggiungiAzione('Scritta nel silenzio', null));
      await T.waitForTimeout(140000);
      appendi = false;
      const t0 = Date.now(); let arrivata = -1;
      while (Date.now() - t0 < 200000) {
        const st: any = await N.stato(uid);
        if (st && (st.azioni || []).some((a) => a.testo === 'Scritta nel silenzio')) { arrivata = Math.round((Date.now() - t0) / 1000); break; }
        await T.waitForTimeout(1500);
      }
      ok('muto tornato il cloud, la modifica arriva entro 30 secondi, senza ricaricare né tornare sull’app (' + arrivata + ' s)', arrivata >= 0 && arrivata <= 30, { arrivata, appese: appese.length, stato: await T.evaluate(() => window.LM_SYNC && window.LM_SYNC.state) });
      await B.calma(T, 2000);
      ok('muto …e lo stato del cloud torna «salvato»', await T.evaluate(() => window.LM_SYNC && window.LM_SYNC.state) === 'saved');
      for (const r of appese) await r.abort().catch(() => {});
      await T.ctx.close();
    }
  } catch (e) { ok('eccezione', false, String(e && e.stack || e)); }
  await B.chiudi(); srv.close(); await E.spegni();
  console.log(guai() ? '\n>>> ' + guai() + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  process.exit(guai() ? 1 : 0);
})();
