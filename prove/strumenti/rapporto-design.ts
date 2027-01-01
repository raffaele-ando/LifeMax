/* AUDIT DI DESIGN — su tutte le scene, tutte insieme.

   ATTENZIONE: sui numeri questa NON è una prova. Gerarchia, raggi, colori,
   righe lunghe: stampa un rapporto e non dice sì o no — quei numeri vanno
   letti da qualcuno. Le prove qui accanto tengono ferme cose già decise;
   questo serve a decidere.
   SU UNA COSA SOLA però fallisce, ed è su sé stessa: se una scena non si è
   aperta, esce con un errore invece di tacere. È già successo due volte —
   una con un ReferenceError che faceva morire ogni scena, una con quattro
   scene saltate — e tutt'e due le volte il rapporto è uscito verde.

   Si lancia con: node prove/strumenti/rapporto-design.ts   (CHROMIUM=… se serve)

   Non guarda il singolo caso (per quello ci sono già le prove): guarda se il
   SISTEMA è uno solo. Le voci vengono dal playbook «polish» di anti-ui-slop:
   gerarchia poco chiara, comandi principali in concorrenza, tipografia /
   colore / raggi incoerenti, testo che va a capo male, rumore decorativo.
   Spaziature e icone non si rifanno: le tengono già spazi.js e segni.js, e
   contrasto, stati e bordi stanno in colori.js, stati.js e bordi.js.

   UNA COSA IMPARATA SCRIVENDOLO, che vale più di metà del codice qui sotto:
   il primo giro dava «41 raggi diversi, sistema incoerente». Falso. Tutte e
   152 le regole del foglio usano un token (--r-1/2/3/tondo), e la dispersione
   la fa forma.ts, che riscrive il raggio al 99% perché l'arco resti dentro al
   ritaglio — più lo schiacciamento che fa il browser sugli elementi piccoli.
   Un numero grosso non è una diagnosi: prima di scrivere «incoerente» si va a
   vedere da dove viene. */
/* ALTRO DA SAPERE

   non dice sì o no, **stampa un rapporto**. Gira tutte le scene in chiaro e in scuro,
   su telefono e su desktop, e conta quanti valori diversi usa il sistema: corpi e pesi
   del testo, raggi, ombre, colori, superfici. Poi cerca le quattro cose che le prove
   non guardano — più di un comando principale visibile insieme, righe più lunghe di 78
   caratteri, ultime righe con una parola sola, testo che esce dal suo contenitore. Le
   voci vengono dal playbook «polish» di anti-ui-slop; spaziature, icone, contrasto,
   stati e bordi non si rifanno perché li tengono già le prove qui sopra. Il Design lab
   sta fuori dai conti: sono dieci interfacce diverse per scelta, e contarle vorrebbe
   dire chiamare «incoerenza» proprio la cosa che quella schermata esiste per mostrare —
   con dentro faceva il 70% del rumore. */
import { servi } from '../comune/servi.ts';
import lancia from '../comune/lancia.ts';
import fs from 'fs';
import path from 'path';
const PORTA = 8781;
/* Il Design lab sta fuori: sono dieci interfacce diverse per scelta, e
   contarle qui vorrebbe dire chiamare «incoerenza» proprio la cosa che quella
   schermata esiste per mostrare. Prima ci stava dentro e faceva il 70% del
   rumore. */
const SCENE = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'comune', 'scene.json'), 'utf8'))
  .filter((s) => !/^Design lab/.test(s.nome));

const RILEVA = `(function () {
  var out = { testo: [], raggi: [], ombre: [], colori: [], sfondi: [], primari: [],
              orfane: [], righeLunghe: [], fuori: [] };
  var vis = function (e) {
    var r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    var s = getComputedStyle(e);
    return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05;
  };
  var nome = function (e) {
    return e.tagName.toLowerCase() + (e.className && e.className.toString
      ? '.' + e.className.toString().trim().split(/\\s+/).slice(0, 2).join('.') : '');
  };
  var soloTesto = function (e) {
    for (var i = 0; i < e.childNodes.length; i++) {
      var n = e.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue.trim().length > 1) return true;
    }
    return false;
  };

  var tutti = document.querySelectorAll('#vista *, .sheet *, .tabbar *, .sidebar *, .pannello-cattura *');
  for (var i = 0; i < tutti.length; i++) {
    var e = tutti[i];
    if (!vis(e)) continue;
    var s = getComputedStyle(e);

    /* --- tipografia: solo dove c'è davvero del testo --- */
    if (soloTesto(e)) {
      var px = Math.round(parseFloat(s.fontSize) * 10) / 10;
      out.testo.push(px + '/' + s.fontWeight);
      out.colori.push(s.color);
      /* righe troppo lunghe: si contano i caratteri per riga, non i pixel */
      /* QUANTI CARATTERI STANNO SU UNA RIGA. Dividere il testo per l'altezza
         del blocco è una stima, e sbagliava: sul diario diceva 84 caratteri
         su un blocco largo 390px, dove ce ne stanno sessantasette. Le righe
         vere le dà un Range — un rettangolo per riga — e da lì il conto è
         una divisione onesta invece che una proporzione sperata. */
      var t = (e.textContent || '').trim();
      if (e.childNodes.length === 1 && e.firstChild.nodeType === 3 && t.length > 40) {
        try {
          var rgL = document.createRange();
          rgL.selectNodeContents(e);
          var rL = [].slice.call(rgL.getClientRects()).filter(function (x) { return x.width > 0; });
          if (rL.length && t.length / rL.length > 78) {
            out.righeLunghe.push(nome(e) + ' ' + Math.round(t.length / rL.length) + ' caratteri su ' +
              rL.length + ' righe, larghe ' + Math.round(rL[0].width) + 'px');
          }
        } catch (er) {}
      }
      /* orfane: l'ultima riga con una parola sola e corta */
      /* ORFANE, MISURATE. Contare le parole non basta: quasi ogni testo di
         più righe finisce con una parola corta, e così si segnalava tutto.
         L'unica domanda vera è se l'ULTIMA RIGA contiene una parola sola, e
         quella si legge dai rettangoli di un Range, non dal testo.
         QUI C'ERA UN CONTROLLO SU UNA VARIABILE CANCELLATA. Il conto delle
         righe era una stima — altezza diviso interlinea — ed e' stato tolto
         quando e' passato ai rettangoli del Range, che le righe le contano
         davvero. La condizione qui sotto la nominava ancora, quindi ogni
         scena moriva con un ReferenceError e lo strumento stampava
         «(saltata)» quaranta volte senza misurare niente, uscendo verde.
         Il conto adesso lo fa rects.length > 1, tre righe piu' giu': la
         stessa domanda, chiesta al posto giusto.
         NIENTE APICI ROVESCI QUI DENTRO: questo pezzo vive dentro a un
         template literal, e un apice rovescio lo chiude. */
      if (e.childNodes.length === 1 && e.firstChild.nodeType === 3 && t.length > 25) {
        try {
          var rg = document.createRange();
          rg.selectNodeContents(e);
          var rects = [].slice.call(rg.getClientRects()).filter(function (x) { return x.width > 0; });
          if (rects.length > 1) {
            var ult = rects[rects.length - 1];
            /* l'ultima riga è meno di un quinto della più larga: è una parola
               rimasta sola, e si vede */
            var largaMax = Math.max.apply(null, rects.map(function (x) { return x.width; }));
            if (ult.width < largaMax * 0.2 && s.textWrap !== 'balance' && s.textWrap !== 'pretty') {
              out.orfane.push(nome(e) + ' «…' + t.split(/\\s+/).pop().slice(0, 14) + '» ultima riga ' +
                Math.round(ult.width) + 'px su ' + Math.round(largaMax));
            }
          }
        } catch (er) {}
      }
    }

    /* --- raggi, ombre, superfici --- */
    var br = s.borderRadius;
    if (br && br !== '0px') out.raggi.push(br);
    if (s.boxShadow && s.boxShadow !== 'none') out.ombre.push(s.boxShadow);
    var bg = s.backgroundColor;
    if (bg && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(bg)) out.sfondi.push(bg);

    /* --- comandi principali visibili insieme --- */
    if (/\\bbtn-primario\\b/.test(e.className || '')) out.primari.push(nome(e) + ' «' + (e.textContent || '').trim().slice(0, 24) + '»');

    /* --- roba che esce dal suo contenitore in orizzontale --- */
    /* Traboccare conta solo se a traboccare è del TESTO. Un <svg> dentro uno
       span di 18px «esce» di undici pixel per come è disegnato il viewBox, e
       non si vede: segnalarlo su tutte le schermate seppelliva le due o tre
       volte in cui a uscire è una parola. */
    if (soloTesto(e) && e.scrollWidth > e.clientWidth + 4 && e.clientWidth > 20 &&
        s.overflowX === 'visible' && !/ellipsis|clip/.test(s.textOverflow)) {
      out.fuori.push(nome(e) + ' «' + (e.textContent || '').trim().slice(0, 30) + '» ' +
        e.scrollWidth + '>' + e.clientWidth);
    }
  }
  return out;
})()`;

(async () => {
  const srv = await servi(PORTA);
  const b = await lancia();

  const conto = { testo: new Map(), raggi: new Map(), ombre: new Map(), colori: new Map(), sfondi: new Map() };
  const trovate = { primari: [], orfane: [], righeLunghe: [], fuori: [] };
  const saltate = [];
  let viste = 0;
  const somma = (m, v, dove) => { if (!m.has(v)) m.set(v, { n: 0, dove: new Set() }); const x = m.get(v); x.n++; if (x.dove.size < 4) x.dove.add(dove); };

  const VIE = [[390, true, 'light'], [390, true, 'dark'], [1280, false, 'light']];
  for (const [largh, mob, tema] of VIE) {
    const ctx: any = await b.newContext({ viewport: { width: largh, height: 900 }, hasTouch: mob, isMobile: mob, colorScheme: tema } as any);
    for (const { nome, via, tab, poi, prova } of SCENE) {
      const p = await ctx.newPage();
      try {
        /* SI ASPETTA CHE L'APP CI SIA, non un quarto di secondo.
           Duecentocinquanta millisecondi bastano quasi sempre, e «quasi
           sempre» su centocinquanta caricamenti vuol dire tre o quattro
           volte no: la pagina non aveva ancora eseguito il modulo, `LM` non
           esisteva, e la scena finiva fra le saltate con un
           «LM is not defined» che sembrava un guasto dell'app. */
        await p.goto('http://localhost:' + PORTA + '/index.html');
        await p.waitForFunction(() => !!window.LM, null, { timeout: 15000 });
        await p.evaluate(() => { localStorage.clear(); LM.seedDemo(); });
        await p.evaluate((v) => { location.hash = '#/' + v; }, via);
        await p.reload();
        await p.waitForFunction(() => !!window.LM, null, { timeout: 15000 });
        await p.waitForTimeout(via === 'lab' ? 1300 : 650);
        if (tab !== null) {
          await p.evaluate((i) => { const s = document.querySelectorAll('#vista .segmenti button, #vista .sez-nav button'); if (s[i]) s[i].click(); }, tab);
          await p.waitForTimeout(400);
        }
        if (poi) { await p.evaluate(poi); await p.waitForTimeout(700); }
        if (prova && !(await p.evaluate((q) => document.querySelectorAll(q).length, prova))) throw new Error('scena non arrivata');
        const r: any = await p.evaluate(RILEVA);
        viste++;
        const dove = nome + ' [' + largh + '/' + tema + ']';
        r.testo.forEach((v) => somma(conto.testo, v, dove));
        r.raggi.forEach((v) => somma(conto.raggi, v, dove));
        r.ombre.forEach((v) => somma(conto.ombre, v, dove));
        r.colori.forEach((v) => somma(conto.colori, v, dove));
        r.sfondi.forEach((v) => somma(conto.sfondi, v, dove));
        if (r.primari.length > 1) trovate.primari.push(dove + ': ' + r.primari.join(' + '));
        r.orfane.forEach((x) => trovate.orfane.push(dove + ' · ' + x));
        r.righeLunghe.forEach((x) => trovate.righeLunghe.push(dove + ' · ' + x));
        r.fuori.forEach((x) => trovate.fuori.push(dove + ' · ' + x));
      } catch (e) {
        /* UNA SCENA SALTATA NON È UN DETTAGLIO: è una scena non misurata, e
           un rapporto che ne salta metà racconta la metà che ha guardato
           come se fosse tutto. Si contano, e in fondo si dice quante. */
        saltate.push(nome + ' — ' + e.message.split('\n')[0].slice(0, 70));
        console.log('  (saltata: ' + nome + ' — ' + e.message.split('\n')[0].slice(0, 60) + ')');
      }
      await p.close();
    }
    await ctx.close();
  }
  await b.close(); srv.close();

  const mostra = (titolo, m, quanti) => {
    const v = [...m.entries()].sort((a, c) => c[1].n - a[1].n);
    console.log('\n' + titolo + ' — ' + v.length + ' valori diversi');
    v.slice(0, quanti).forEach(([k, x]) => console.log('    ' + String(x.n).padStart(6) + '×  ' + k));
    if (v.length > quanti) {
      console.log('    --- la coda, quelli usati meno di dieci volte:');
      v.filter(([, x]) => x.n < 10).slice(0, 14).forEach(([k, x]) =>
        console.log('    ' + String(x.n).padStart(6) + '×  ' + k + '   ' + [...x.dove][0]));
    }
  };
  console.log('\n════ ' + viste + ' scene guardate (' + SCENE.length + ' × ' + VIE.length + ' condizioni) ════');
  mostra('TIPOGRAFIA  (corpo/peso)', conto.testo, 12);
  mostra('RAGGI', conto.raggi, 10);
  mostra('OMBRE', conto.ombre, 6);
  mostra('COLORI DEL TESTO', conto.colori, 10);
  mostra('SUPERFICI', conto.sfondi, 10);

  const elenca = (titolo, arr) => {
    const u = [...new Set(arr)];
    console.log('\n' + titolo + ' — ' + u.length);
    u.slice(0, 12).forEach((x) => console.log('    ' + x));
    if (u.length > 12) console.log('    …e altri ' + (u.length - 12));
  };
  elenca('PIÙ DI UN COMANDO PRINCIPALE INSIEME', trovate.primari);
  elenca('RIGHE TROPPO LUNGHE (oltre 78 caratteri)', trovate.righeLunghe);
  elenca('ULTIMA RIGA CON UNA PAROLA SOLA', trovate.orfane);
  elenca('CONTENUTO CHE ESCE DAL SUO CONTENITORE', trovate.fuori);

  /* QUESTO NON È UN NUMERO IN FONDO AL RAPPORTO: è la sola riga che dice se
     il rapporto vale qualcosa. Per un po' le scene saltate sono state tutte
     e quaranta — una riga che nominava una variabile cancellata — e lo
     strumento continuava a stampare i suoi elenchi, vuoti, come se avesse
     guardato. Un rapporto che non ha misurato niente deve dirlo forte, e
     uscire male: se no è peggio di uno che manca, perché rassicura. */
  if (saltate.length) {
    console.log('\n════ ' + saltate.length + ' SCENE SALTATE: IL RAPPORTO NON LE HA GUARDATE ════');
    saltate.slice(0, 8).forEach((x) => console.log('    ' + x));
    if (saltate.length > 8) console.log('    …e altre ' + (saltate.length - 8));
    process.exit(1);
  }
  console.log('\n════ nessuna scena saltata: il rapporto le ha guardate tutte ════');
})();
