/* I CAMPI CHE SI APRONO COL TOCCO: ora e data.

   Nasce da «non funziona il pulsante "a un'altra ora" quando indico i pasti
   della giornata in Rituali».

   Il tasto c'era, si premeva, e non succedeva niente. Sotto ci stava un
   `input[type=time]` largo un pixel, trasparente, ritagliato via e con
   `pointer-events: none`: il dito non poteva raggiungerlo in nessun modo, e
   l'unica strada era chiedere al browser di aprire l'orologio di sistema su
   un elemento che non si vede. Quella richiesta a volte non fa niente, non
   solleva un errore e non lascia traccia: da fuori il tasto sembra rotto.
   In più il campo nasceva già pieno dell'ora solita, quindi anche a orologio
   aperto riscegliere quella stessa ora non faceva scattare nessun evento.

   Adesso il campo dell'ora si vede, e il campo della data è steso su tutta
   la sua riga: in tutti e due i casi il tocco arriva a un elemento vero.

   Questa prova tiene ferme le tre cose che erano rotte: che il campo sia
   RAGGIUNGIBILE dal punto in cui si tocca, che il tocco lasci un SEGNO
   (la pastiglia si accende, il campo compare), e che quello che si sceglie
   si SALVI davvero.

   node prove/schermate/campi.ts        (CHROMIUM=/percorso/di/chrome se serve)  */
/* ALTRO DA SAPERE

   i campi che si aprono col tocco: l'ora di un pasto, la scadenza di un'attività. Nasce
   da «non funziona il pulsante "a un'altra ora" quando indico i pasti della giornata in
   Rituali», ed è finita in tre puntate, che raccontano tutte la stessa cosa. UNO. Il
   tasto c'era e si premeva; sotto ci stava un `input[type=time]` largo un pixel,
   trasparente, ritagliato via e con `pointer-events: none`.

   Due richieste in fila: sulla maggior parte dei telefoni il fuoco su un campo dell'ora
   apre già la ruota, quindi la seconda richiudeva quello che aveva aperto la prima.
   L'orologio compariva e spariva. TRE, quella buona: **la terza risposta È il campo
   dell'ora**, ed è un campo come tutti gli altri dell'app.

   Fra il dito e l'orologio non c'è più niente di nostro — nessun ridisegno, nessuna
   richiesta di fuoco, nessuna richiesta di aprire niente — e attorno al campo non c'è
   nemmeno un `<label>`: un'etichetta che avvolge il suo campo gli rimanda addosso un
   secondo tocco, perché è il suo compito, e un orologio che ne riceve due si apre col
   primo e si chiude col secondo.

   Le parole stanno accanto, non intorno. Il campo poi ha la stessa identica regola di
   stile di quelli dei promemoria e del ritmo di base — bordo suo, fondo suo, niente
   sopra — che è la ragione per cui quelli hanno sempre funzionato: la traccia che ha
   risolto il caso è stata «tutti gli altri orologi funzionano».

   Quello che sta in mezzo è la cosa che si rompe. La prova chiede al browser CHI RICEVE
   il tocco nel mezzo del campo — la domanda che tutte e tre le versioni hanno risposto
   diversamente — e poi che il campo parta VUOTO (con dentro l'ora solita, riscegliere
   quella stessa ora non fa scattare nessun evento e il tocco va perso), che toccarlo
   NON lo rifaccia da capo (un orologio appeso a un elemento che viene buttato via si
   chiude da solo: è la puntata due), che non abbia nessuna etichetta attorno, che abbia
   un bordo e un fondo suoi come i campi che funzionano, che l'ora scelta si salvi come
   precisa, e che «sì» resti l'ora solita più o meno.

   Sulla scadenza controlla anche che la ✕ resti sopra al campo steso sulla riga: sotto,
   togliere la scadenza avrebbe aperto il calendario. Un pop-up di sistema da fuori non
   si vede — nessun browser guidato lo disegna, nemmeno con uno schermo vero sotto:
   provato — e allora quella parte la prova la legge nel codice: chiedere l'orologio A
   MANO è la strada che si è rotta due volte, e l'app non la prende più da nessuna
   parte. */
import { orologioCheScorre } from '../comune/orologio.ts';
import { guai as fail, ok } from '../comune/conto.ts';
import { servi } from '../comune/servi.ts';
import { ferma, pronta } from '../comune/ferma.ts';
import lancia from '../comune/lancia.ts';
import { codiceVivo } from '../comune/dove.ts';

(async () => {
  const srv = await servi(8793);
  const b = await lancia();

  /* l'orologio fermo alle nove di sera: la review della sera è quella
     dell'ora, quindi è già aperta, e i tre pasti sono tutti passati */
  async function apri(W, dove, prepara?: any) {
    const ctx = await b.newContext({ viewport: { width: W, height: 900 }, hasTouch: W < 800, isMobile: W < 800 });
    const p = await ctx.newPage();
    const err = []; p.on('pageerror', e => err.push('' + e));
    await orologioCheScorre(p, '2026-08-25T21:10:00');
    await p.goto('http://localhost:8793/index.html'); await pronta(p);
    await p.evaluate((d) => { localStorage.clear(); LM.seedDemo(); location.hash = '#/' + d; }, dove);
    if (prepara) await p.evaluate(prepara);
    await p.reload(); await ferma(p);
    return { ctx, p, err };
  }

  /* chi riceve il tocco nel mezzo di un elemento: è la domanda che il tasto
     rotto sbagliava, e l'unica che conta davvero */
  const chiRiceve = (p, sel) => p.evaluate((s) => {
    const e = document.querySelector(s); if (!e) return null;
    /* prima si porta sotto gli occhi: `elementFromPoint` guarda le COORDINATE
       della finestra, e un campo che sta sotto il bordo dello schermo dà
       sempre «non lo riceve nessuno» — che è un guasto della prova, non
       dell'app. Se ne è accorto il giorno in cui i pasti si sono spostati in
       una sezione più lunga e la prima riga è finita fuori dalla vista. */
    e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect();
    const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    /* «suo» anche se il tocco cade su un figlio (l'icona dentro il tasto):
       quello che conta è che non ci sia SOPRA qualcun altro */
    const suo = !!t && (t === e || e.contains(t));
    return { suo: suo, largo: Math.round(r.width), alto: Math.round(r.height), chi: t ? t.tagName + '.' + t.className : null };
  }, sel);

  console.log('L’ORA DI UN PASTO');
  for (const W of [320, 390, 1280]) {
    const { ctx, p, err } = await apri(W, 'rituali');
    await p.evaluate(() => {
      /* i pasti stanno nel «Registro di oggi», non più dentro la review della
         sera: là non li trovava nessuno, ed è la ragione per cui hanno una
         riga loro */
      const s = document.querySelector('.rit-blocco[data-rit="registro"]');
      if (s && !s.classList.contains('aperto')) s.querySelector('.rit-riga').click();
    });
    await ferma(p);
    console.log('  — ' + W + 'px —');
    ok('ci sono le righe dei pasti', await p.evaluate(() => document.querySelectorAll('[data-pasto]').length) === 3);

    /* il campo c'è SEMPRE: la terza risposta è lui, non un tasto che lo apre */
    const c = await chiRiceve(p, '[data-pasto] [data-poraval]');
    ok('il campo dell’ora è già lì, e riceve il tocco', !!c && c.suo && c.largo > 60, JSON.stringify(c));
    const st = await p.evaluate(() => {
      const i = document.querySelector('[data-pasto] [data-poraval]');
      const cs = getComputedStyle(i), r = i.getBoundingClientRect();
      const pill = i.closest('label');
      return {
        opacita: cs.opacity, puntatore: cs.pointerEvents, valore: i.value,
        /* NESSUNA etichetta attorno: un `<label>` rimanda al campo un secondo
           tocco, e un orologio che ne riceve due si apre col primo e si
           chiude col secondo */
        dentroUnaEtichetta: !!pill,
        /* E SENZA CORNICE, come i campi dell'ora di «stanotte» — che sono gli
           unici che hanno sempre funzionato su Android. Qui la pretesa era
           l'opposta («un bordo suo, come gli altri campi»), ed era la pretesa
           sbagliata: un bordo vuol dire un angolo, un angolo vuol dire che
           forma.ts gli riscrive lo stile (colore spento, filo, ritaglio),
           e su Android l'orologio di sistema si richiude se l'elemento che
           l'ha aperto viene rimaneggiato mentre è aperto. Era la terza volta
           che questo campo si rompeva, e le prime due volte si era cercata la
           causa nel `<label>`. */
        bordo: parseFloat(cs.borderTopWidth), fondo: cs.backgroundColor,
        classi: i.className,
        /* e la forma non deve avergli RIDISEGNATO IL BORDO. Il ritaglio da
           solo è innocuo — ce l'ha anche quello di «stanotte», che funziona:
           è una forma, non una riscrittura continua. Quello che rompeva
           l'orologio è il resto del corredo che tocca a chi ha una cornice:
           colore del bordo spento, filo disegnato come immagine di sfondo,
           sei proprietà riscritte a ogni passata. */
        filo: cs.backgroundImage, coloreTenuto: i.dataset.formaBordo,
        dentro: r.right <= innerWidth + 1 && r.left >= -1,
        /* niente tasti che «aprono» il campo: la strada che si è rotta due volte */
        tastiCheAprono: document.querySelectorAll('[data-pasto] [data-pora]').length
      };
    });
    ok('si vede e si tocca', st.opacita === '1' && st.puntatore !== 'none', JSON.stringify(st));
    ok('non ha nessuna etichetta attorno che gli rimandi un secondo tocco',
      st.dentroUnaEtichetta === false, JSON.stringify(st.dentroUnaEtichetta));
    ok('è LO STESSO campo di «stanotte», senza cornice',
      /\bsc-inline\b/.test(st.classi) && !(st.bordo > 0), st.classi + ' · bordo ' + st.bordo + 'px');
    ok('e la forma non gli ridisegna il bordo, come a quello di «stanotte»',
      (st.filo === 'none' || !st.filo) && !st.coloreTenuto,
      'filo ' + String(st.filo).slice(0, 24) + ' · colore tenuto da parte «' + (st.coloreTenuto || '') + '»');
    /* pieno dell'ora solita, riscegliere quella stessa ora non farebbe
       scattare nessun evento: il tocco andrebbe perso */
    ok('parte vuoto', st.valore === '');
    ok('sta dentro lo schermo', st.dentro === true);
    ok('nessun tasto in mezzo fra il dito e l’orologio', st.tastiCheAprono === 0, '' + st.tastiCheAprono);

    /* IL PUNTO. Toccare la pastiglia non deve rifare niente: se il campo
       viene ributtato via e rifatto, l'orologio che il browser ha appena
       aperto resta appeso a un elemento che non c'è più, e si chiude da solo
       un istante dopo. È esattamente quello che succedeva. */
    await p.evaluate(() => { window.__stesso = document.querySelector('[data-pasto] [data-poraval]'); });
    await p.locator('[data-pasto] [data-poraval]').first().click();
    await ferma(p);
    const sopravvive = await p.evaluate(() => {
      const ora = document.querySelector('[data-pasto] [data-poraval]');
      return { stesso: window.__stesso === ora, fuoco: document.activeElement === ora };
    });
    ok('toccarlo non lo rifà da capo', sopravvive.stesso === true, JSON.stringify(sopravvive));
    ok('e il tocco ci arriva', sopravvive.fuoco === true, JSON.stringify(sopravvive));

    await p.evaluate(() => {
      const i = document.querySelector('[data-pasto] [data-poraval]');
      i.value = '08:45'; i.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await ferma(p);
    const s = await p.evaluate(() => {
      const pa: any = (LM.ritmoDi(LM.todayKey()).pasti || [])[0], riga = document.querySelector('[data-pasto]');
      return {
        fatto: pa.fatto, ora: pa.ora, prec: pa.prec,
        sotto: riga.querySelector('.rec-solito').textContent,
        vuoto: riga.querySelector('[data-poraval]').value === '',
        altra: riga.querySelector('.rec-alt').classList.contains('on'),
        si: riga.querySelector('[data-pfatto="si"]').classList.contains('on')
      };
    });
    ok('l’ora scelta si salva, e come ora precisa', s.fatto === true && s.ora === '08:45' && s.prec === 'preciso', JSON.stringify(s));
    ok('la riga lo dice', /alle 08:45/.test(s.sotto), s.sotto);
    ok('si accende «a un’altra ora», non «sì»', s.altra === true && s.si === false);
    ok('e il campo torna vuoto, pronto per un’altra correzione', s.vuoto === true);

    /* «sì» vuol dire all'ora solita, più o meno: non deve pretendere un'ora
       dal campo, che è vuoto */
    await p.locator('[data-pasto] [data-pfatto="si"]').first().click(); await ferma(p);
    const si = await p.evaluate(() => ({
      prec: (LM.ritmoDi(LM.todayKey()).pasti || [])[0].prec,
      ora: (LM.ritmoDi(LM.todayKey()).pasti || [])[0].ora,
      sotto: document.querySelector('[data-pasto] .rec-solito').textContent
    }));
    ok('«sì» tiene l’ora solita, più o meno', si.prec === 'circa' && !!si.ora && /verso le/.test(si.sotto), JSON.stringify(si));
    ok('nessun errore in pagina', err.length === 0, JSON.stringify(err));
    await ctx.close();
  }

  /* La seconda puntata dello stesso guaio: il campo si vedeva e si toccava,
     ma l'orologio si apriva e si richiudeva subito. Erano due richieste in
     fila — il fuoco, e poi `showPicker()` — e sulla maggior parte dei
     telefoni il fuoco su un campo dell'ora apre già la ruota: la seconda
     richiesta la richiudeva. Due modi di dire la stessa cosa non sono meglio
     di uno. Qui si legge il codice, perché un pop-up di sistema non si vede
     da fuori: nessun browser guidato lo disegna, quindi guardarlo non serve.
     Chiedere l'orologio A MANO è la strada che si è rotta due volte:
     l'app non la prende più, da nessuna parte. */
  console.log('UNA SOLA RICHIESTA, NON DUE');
  {
    /* TUTTO src, non un file: da quando le schermate sono componenti, un
       campo dell'ora sta anche in `fogli/Ritmo.tsx` e in `fogli/Scheda.tsx`.
       Guardare solo `app/` vorrebbe dire dire «a posto» avendo controllato
       il posto da cui la cosa è già stata tolta. */
    const vivo = codiceVivo();
    /* col mouse sì, e in un posto solo: un clic sulla data senza iconcina
       non apriva niente, e serviva ricliccare. Col dito mai. */
    /* due posti, e non di più: il clic del mouse sul campo stesso, e
       `apriCampo` per le righe che portano un campo velato */
    const chiamate = (vivo.match(/\.showPicker\(\)/g) || []).length;
    ok('l’orologio a mano lo si chiede in due posti soli, e sul campo stesso solo col mouse',
      chiamate === 2 && /pointer: fine/.test(vivo) && /function apriCampo/.test(vivo), chiamate + ' chiamate');
  }

  console.log('LA SCADENZA DI UN’ATTIVITÀ');
  for (const conScadenza of [false, true]) {
    const { ctx, p, err } = await apri(390, 'inbox', conScadenza
      ? () => { const s = LM.load(); s.backlog.forEach(x => { x.scadenza = LM.addDays(LM.todayKey(), 5); }); LM.save(); }
      : null);
    await p.evaluate(() => {
      const b = [...document.querySelectorAll('.segmenti button')].find(x => /da fare/i.test(x.textContent));
      if (b) b.click();
    });
    await ferma(p);
    await p.evaluate(() => { const x = document.querySelector('[data-bkapri]'); if (x) x.click(); });
    await ferma(p);
    await p.evaluate(() => { const i = document.querySelector('#sc-scad'); if (i) i.closest('.lista-riga').scrollIntoView({ block: 'center' }); });
    await ferma(p);
    console.log('  — ' + (conScadenza ? 'con una scadenza già messa' : 'senza scadenza') + ' —');
    /* LA RIGA INTERA APRE IL CALENDARIO, UNA VOLTA. Prima il campo era steso
       sopra la riga e non la copriva tutta: toccando «nessuna», a destra, non
       succedeva niente. Adesso il campo è velato e lo apre la riga: si tocca
       a sinistra, in mezzo e a destra, e ogni volta il calendario si chiede
       una volta sola. */
    await p.evaluate(() => { window.__aperti = []; HTMLInputElement.prototype.showPicker = function () { window.__aperti.push(this.id); }; });
    const punti = [];
    /* l'etichetta, il valore («nessuna» o la data) e la freccetta */
    for (const sel of ['.sc-eti', '.sc-val', '.lista-chev']) {
      const pt = await p.evaluate((sel) => { const r = document.querySelector('[data-apri-scad] ' + sel); if (!r) return null; const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);
      if (!pt) continue;
      await p.evaluate(() => { window.__aperti = []; });
      await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(150);
      punti.push(sel + ':' + await p.evaluate(() => window.__aperti.join(',')));
    }
    ok('toccando la riga in qualunque punto si apre il calendario, una volta', punti.length >= 2 && punti.every((x) => /:sc-scad$/.test(x)), JSON.stringify(punti));
    if (conScadenza) {
      const x = await chiRiceve(p, '#sc-scad-x');
      ok('la ✕ che toglie la scadenza si tocca', !!x && x.suo, JSON.stringify(x));
      const quale = await p.evaluate(() => document.querySelector('#sheet-corpo [data-bid], #sheet-corpo').getAttribute('data-bid'));
      const prima = await p.evaluate(() => document.querySelector('#sc-scad').value);
      await p.locator('#sc-scad-x').click(); await ferma(p);
      ok('e toglie la scadenza invece di aprire il calendario',
        await p.evaluate(() => !document.querySelector('#sc-scad').value) && !!prima, prima + ' → ' + (quale || ''));
    }
    ok('nessun errore in pagina', err.length === 0, JSON.stringify(err));
    await ctx.close();
  }

  await b.close(); srv.close();
  console.log(fail ? '\n>>> ' + fail + ' GUAI' : '\n>>> TUTTO A POSTO');
  process.exit(fail ? 1 : 0);
})();
