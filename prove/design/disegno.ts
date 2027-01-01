/* QUANTO COSTA STARE FERMI, e le scritte mozzate per il lungo.

   Nasce da «su android ci sono lag e bug continui rispetto all'iPad» e dalle
   foto con dei rettangoli grigi o neri a spigolo vivo in mezzo alle
   schermate e ai pannelli.

   Erano la stessa cosa. Il fondo dell'app — l'aurora, tre aloni colorati che
   si muovono piano — aveva `filter: blur(70px)` sul contenitore e le
   animazioni sui tre figli dentro. Un `filter` sul padre impedisce al
   browser di far correre sulla scheda grafica le animazioni di chi sta
   dentro: il risultato sfocato va rifatto da capo ogni volta che qualcosa si
   muove là sotto. E qualcosa si muoveva sempre, perché quelle animazioni
   sono `infinite`. Risultato: un rettangolo di 140vw x 140vh ridisegnato e
   risfocato dal thread principale sessanta volte al secondo, a schermo
   fermo, su ogni pagina, anche con un pannello aperto sopra.

   Misurato a 390x844 con la CPU rallentata sei volte: 18,7 fotogrammi al
   secondo con l'aurora accesa, 60,8 con l'aurora nascosta. Su un telefono
   che deve anche tenere in memoria gli strati sfocati dei pannelli, quando
   la memoria della scheda grafica finisce le tessere non disegnate restano
   del colore di riempimento: i rettangoli grigi delle foto.

   E il blur non si vedeva nemmeno. Sfocare di settanta pixel una sfumatura
   radiale che gia' svanisce nel nulla al 68% non la cambia: le due immagini
   a confronto, pixel per pixel, differiscono al massimo di 3 su 255 e non
   c'e' un solo pixel sopra 3, ne' a 390 ne' a 1280.

   Tre reti, qui:
     1. niente che si muove dentro un `filter` — la regola strutturale, che
        non dipende da quanto e' veloce la macchina che fa girare la prova;
     2. i fotogrammi a schermo fermo, con la CPU rallentata sei volte;
     3. nessuna scritta tagliata per il lungo nei blocchi della giornata.
        `justify-content: center` con dentro un testo piu' alto del blocco lo
        fa uscire da sopra E da sotto: si vedeva la meta' bassa delle lettere
        della prima riga e la meta' alta di quelle dell'ultima.

   node prove/design/disegno.ts      (CHROMIUM=/percorso/di/chrome se serve)  */
/* ALTRO DA SAPERE

   QUANTO COSTA STARE FERMI. Nasce da «su android ci sono lag e bug continui rispetto
   all'iPad» e dalle foto con rettangoli grigi o neri a spigolo vivo in mezzo alle
   schermate e ai pannelli: erano la stessa cosa. Il fondo di una volta — l'aurora, tre
   aloni che si muovevano piano — aveva il blur sul contenitore e le animazioni sui
   figli. Un `filter` sul padre toglie ai figli la scheda grafica: il risultato sfocato
   va rifatto da capo ogni volta che dentro si muove qualcosa, e lì dentro qualcosa si
   muove sempre. Un rettangolo di 140vw x 140vh risfocato dal thread principale sessanta
   volte al secondo, a schermo fermo, su ogni pagina. Quando la memoria della scheda
   grafica finisce, le tessere non disegnate restano del colore di riempimento: i
   rettangoli delle foto. Tre reti: che niente si muova dentro un `filter` (la regola
   strutturale, che non dipende da quanto è veloce la macchina che fa girare la prova);
   che a schermo fermo, con la CPU rallentata sei volte, si stia sopra i 45 fotogrammi
   al secondo; e che nessun titolo esca dal suo blocco nella giornata e nella settimana
   — il blocco è alto quanto DURA l'impegno, e tre righe fisse in trenta pixel
   tagliavano la seconda a metà altezza. I tre gradini degli effetti hanno fatto il loro
   mestiere: su un telefono vero, con le immagini generate il disturbo c'era e senza
   spariva. Da lì è nato l'ANELLO — il bordo disegnato con un secondo ritaglio invece
   che con un SVG costruito al volo — e adesso l'app non genera nessuna immagine a
   nessun gradino. Il confronto pixel per pixel con la vecchia strada dice che il nuovo
   bordo è anche più nitido: l'SVG veniva rasterizzato alla risoluzione CSS e poi
   ingrandito, quindi il colore del bordo non arrivava mai pieno.

   Da oggi guarda anche LA FESTA e I SUONI. I coriandoli erano trentaquattro elementi
   animati aggiunti tutti insieme — cioè trentaquattro strati nuovi sulla scheda
   grafica, creati proprio nell'istante in cui l'app deve sembrare svelta. Misurato con
   la CPU rallentata sei volte: 601 ms al primo fotogramma e 33 fps con gli elementi,
   360 ms e 54 fps con una tela sola. La controprova rimette i trentaquattro elementi e
   scende a 22 fps. E i suoni: ogni cosa che si preme ne ha uno, e devono essere DIVERSI
   — un ritorno uguale per gesti diversi non dice niente in più di quanto già si vede,
   mentre diverso diventa una conferma che arriva prima dello sguardo. La prova non fa
   rumore: intercetta l'oscillatore quando parte e legge le frequenze, quindi non
   dipende dalla scheda audio della macchina.

   Le controprove sono tre, e una è nata da un errore: rimettere i due difetti del testo
   INSIEME nascondeva il secondo, perché `center` spartisce lo sbordo fra sopra e sotto
   e ogni lato restava sotto la tolleranza. Rimessi uno per volta: 18,1 fotogrammi al
   secondo col filtro, 1,13px di titolo tagliato con le tre righe fisse, 0,56px di
   sbordo in cima togliendo il `safe` al centro. (La seconda metà di quella storia sta
   in **design/bordi.ts**: i rettangoli grigi non erano solo l'aurora. Un `clip-path` è
   una maschera, cioè una texture grande quanto l'elemento per la densità dello schermo,
   e la scheda della Giornata su un telefono arrivava a 1074x4188 pixel veri — oltre il
   limite di 4096 di quasi tutte le schede grafiche dei telefoni. Sopra mezzo schermo di
   altezza il ritaglio non si mette più: le maschere di una schermata sono passate da 40
   MB a 8, e `design/bordi.ts` adesso controlla l'esenzione nei due versi e conta quanti
   elementi la usano, se no i due controlli sono muti.) */
/* si divide in 2 parti (comune/parti.ts), e gira da sola la parte 1: misura i fotogrammi, e col computer carico direbbe il falso */
import { guai as fail, ok } from '../comune/conto.ts';
import { servi } from '../comune/servi.ts';
import { ferma } from '../comune/ferma.ts';
import { mio, SPOSTA } from '../comune/parti.ts';
import lancia from '../comune/lancia.ts';
const PORTA = 8771 + SPOSTA;
/* fotogrammi al secondo, CPU rallentata 6x. Sta in mezzo fra i due mondi: su quaranta
   misure l'app sana non è mai scesa sotto 59,5, e col difetto rimesso non è mai salita
   sopra 48,3. Era 45, e a computer libero il difetto ci passava sopra: la controprova
   cadeva a caso, e un difetto vero sarebbe passato */
const PAVIMENTO = 54;
/* un terzo di pixel: sotto ci sono solo gli arrotondamenti dei rettangoli,
   sopra c'e' una riga di testo che il ritaglio mangia davvero */
const TOLL = 0.3;

/* ---- 1. chi si muove dentro un filtro ------------------------------- */
function cercaMossiNeiFiltri() {
  const nome = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') +
    (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const filtrati = [];
  document.querySelectorAll('*').forEach((e) => {
    const f = getComputedStyle(e).filter;
    if (f && f !== 'none') filtrati.push(e);
  });
  const guai = [];
  filtrati.forEach((e) => {
    e.querySelectorAll('*').forEach((d) => {
      d.getAnimations().forEach((a) => {
        if (a.playState !== 'running') return;
        const inf = a.effect && a.effect.getTiming && a.effect.getTiming().iterations;
        guai.push(nome(e) + ' [' + f2(e) + '] contiene ' + nome(d) +
          ' che anima ' + (a.animationName || a.transitionProperty || '?') +
          (inf === Infinity ? ' per sempre' : ''));
      });
    });
  });
  function f2(e) { return getComputedStyle(e).filter.slice(0, 40); }
  return { quantiFiltri: filtrati.length, guai: guai };
}

/* ---- 3. scritte che escono dal loro blocco --------------------------- */
function cercaScritteFuori(toll) {
  const fuori = [];
  let visti = 0, peggioSopra = 0, peggioSotto = 0;
  document.querySelectorAll('.tl-blk').forEach((blk) => {
    const t = blk.querySelector('.tl-blk-t');
    if (!t) return;
    const rb = blk.getBoundingClientRect(), rt = t.getBoundingClientRect();
    if (rb.height < 1 || rt.height < 1) return;
    visti++;
    const s = getComputedStyle(blk);
    const alto = rb.top + parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth);
    const basso = rb.bottom - parseFloat(s.paddingBottom) - parseFloat(s.borderBottomWidth);
    const sopra = alto - rt.top, sotto = rt.bottom - basso;
    if (sopra > peggioSopra) peggioSopra = sopra;
    if (sotto > peggioSotto) peggioSotto = sotto;
    if (sopra > toll || sotto > toll) {
      fuori.push((t.textContent || '').trim().slice(0, 22) +
        ' esce di ' + sopra.toFixed(1) + ' sopra e ' + sotto.toFixed(1) + ' sotto' +
        ' (blocco ' + rb.height.toFixed(0) + 'px, righe=' + (blk.style.getPropertyValue('--righe') || 'non messe') + ')');
    }
  });
  return { visti: visti, fuori: fuori,
           peggioSopra: +peggioSopra.toFixed(2), peggioSotto: +peggioSotto.toFixed(2) };
}

/* IL FONDO DI UNA VOLTA, RIMESSO APPOSTA. L'aurora non c'è più nell'app: qui
   resta com'era, misure e tempi compresi, col filtro che la faceva andare a
   18 fotogrammi. Una copia alleggerita non rallentava niente, e la controprova
   non provava più niente. */
const AURORA = '.aurora { position: fixed; inset: 0; z-index: 0; pointer-events: none; opacity: .55; } .aurora i { position: absolute; border-radius: var(--r-tondo); display: block; } .aurora i:nth-child(1) { width: 44vw; height: 44vw; left: -26vw; top: -30vh; background: radial-gradient(circle at 40% 40%, color-mix(in srgb, #8fb0ff 60%, transparent), transparent 68%); animation: deriva1 46s ease-in-out infinite alternate; } .aurora i:nth-child(2) { width: 40vw; height: 40vw; right: -28vw; top: -16vh; background: radial-gradient(circle at 60% 40%, color-mix(in srgb, #ffd27a 60%, transparent), transparent 68%); animation: deriva2 58s ease-in-out infinite alternate; } .aurora i:nth-child(3) { width: 36vw; height: 36vw; left: 8vw; bottom: -38vh; background: radial-gradient(circle at 50% 50%, color-mix(in srgb, #7fd6c0 60%, transparent), transparent 70%); animation: deriva1 64s ease-in-out infinite alternate-reverse; } @keyframes deriva1 { to { transform: translate(6vw, 8vh) scale(1.12); } } @keyframes deriva2 { to { transform: translate(-7vw, 10vh) scale(.94); } } .aurora { filter: blur(70px) saturate(1.15); }';
function rimettiAurora(css) {
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  document.body.insertAdjacentHTML('afterbegin', '<div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>');
}

(async () => {
  const srv = await servi(PORTA);
  const b = await lancia();

  /* `largo`: la settimana a griglia c'è solo sullo schermo largo; sul telefono
     è un'agenda, e i blocchi da misurare non ci sono */
  async function apri(via, dopo, largo?: any) {
    const ctx = await b.newContext(largo
      ? { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 }
      : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    await p.goto('http://localhost:' + PORTA + '/index.html?forma=motore'); await p.waitForTimeout(300);
    await p.evaluate((v) => { localStorage.clear(); LM.seedDemo(); location.hash = '#/' + v; }, via);
    await p.reload(); await ferma(p);
    if (dopo) { await p.evaluate(dopo); await p.waitForTimeout(900); }
    await p.bringToFront();
    return { ctx, p };
  }

  const fps = (p) => p.evaluate(() => new Promise((fine) => {
    let n = 0; const t0 = performance.now();
    (function giro() {
      n++;
      if (performance.now() - t0 < 2500) requestAnimationFrame(giro);
      else fine(+(n / ((performance.now() - t0) / 1000)).toFixed(1));
    })();
  }));

  const SCENE = [
    ['Oggi', 'oggi', null],
    ['La giornata', 'giornata', null],
    ['La settimana', 'giornata', () => { const x = document.querySelector('[data-orizz="settimana"]'); if (x) x.click(); }],
    ['Andamento', 'plancia', null],
    ['Attività', 'inbox', null]
  ];

  /* ============ 1. NIENTE SI MUOVE DENTRO UN FILTRO ============ */
  console.log('\nNIENTE CHE SI MUOVE DENTRO UN «filter»');
  console.log('  (un filter sul padre toglie ai figli la scheda grafica: ogni');
  console.log('   loro fotogramma diventa un ridisegno del padre, sfocatura compresa)');
  let filtriVisti = 0;
  if (mio(2)) for (const [nome, via, dopo] of SCENE) {
    const { ctx, p } = await apri(via, dopo);
    const r = await p.evaluate(cercaMossiNeiFiltri);
    filtriVisti += r.quantiFiltri;
    ok(nome + ': niente si muove dentro un filtro', r.guai.length === 0, r.guai.join(' · '));
    await ctx.close();
  }

  /* la controprova: rimetto l'aurora com'era e pretendo il rosso */
  if (mio(2)) {
    const { ctx, p } = await apri('oggi', null);
    await p.evaluate(rimettiAurora, AURORA);
    await p.waitForTimeout(300);
    const r = await p.evaluate(cercaMossiNeiFiltri);
    ok('controprova: rimettendo il filtro sull’aurora, il controllo si accorge',
      r.guai.length >= 3, r.guai.length + ' segnalazioni');
    await ctx.close();
  }

  /* ============ 2. I FOTOGRAMMI A SCHERMO FERMO ============ */
  console.log('\nI FOTOGRAMMI A SCHERMO FERMO, CON LA CPU RALLENTATA SEI VOLTE');
  console.log('  (nessuno tocca niente: è quello che l’app consuma solo per esistere)');
  const misure = [];
  if (mio(1)) for (const [nome, via, dopo] of SCENE) {
    const { ctx, p } = await apri(via, dopo);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await p.waitForTimeout(400);
    const f = await fps(p);
    misure.push(f);
    ok(nome + ': almeno ' + PAVIMENTO + ' fotogrammi al secondo', f >= PAVIMENTO, f + ' fps');
    await ctx.close();
  }

  if (mio(1)) {
    const { ctx, p } = await apri('oggi', null);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await p.evaluate(rimettiAurora, AURORA);
    await p.waitForTimeout(600);
    const f = await fps(p);
    ok('controprova: col filtro rimesso, i fotogrammi crollano sotto il pavimento',
      f < PAVIMENTO, f + ' fps contro i ' + misure[0] + ' di adesso');
    await ctx.close();
  }

  /* ============ 3. NESSUNA SCRITTA MOZZATA PER IL LUNGO ============ */
  console.log('\nNESSUNA SCRITTA TAGLIATA PER IL LUNGO NEI BLOCCHI');
  console.log('  (il blocco è alto quanto DURA l’impegno: il titolo deve stare dentro,');
  console.log('   e quello che non ci sta deve sparire per righe intere, non a metà lettera)');
  let blocchiVisti = 0;
  if (mio(2)) for (const [nome, via, dopo] of SCENE.filter(s => s[1] === 'giornata')) {
    const { ctx, p } = await apri(via, dopo, nome === 'La settimana');
    const r = await p.evaluate(cercaScritteFuori, TOLL);
    blocchiVisti += r.visti;
    ok(nome + ': i titoli stanno dentro il loro blocco (' + r.visti + ' guardati, il peggiore sborda di '
      + Math.max(r.peggioSopra, r.peggioSotto) + 'px)',
      r.fuori.length === 0, r.fuori.slice(0, 4).join(' · '));
    await ctx.close();
  }

  /* Due controprove, una per difetto. Rimetterli tutti e due insieme sarebbe
     stato piu' comodo e avrebbe nascosto il secondo: `center` spartisce lo
     sbordo fra sopra e sotto, quindi con le tre righe fisse E il centro non
     protetto ogni lato sbordava di poco piu' di mezzo pixel — meno della
     tolleranza — e la prova passava verde su un'app rotta in due punti.
     E' successo davvero, scrivendola. */
  if (mio(2)) {
    const settimana = () => { const x = document.querySelector('[data-orizz="settimana"]'); if (x) x.click(); };
    const conStile = async (css) => {
      const { ctx, p } = await apri('giornata', settimana, true);
      await p.evaluate((c) => {
        const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st);
      }, css);
      await ferma(p);
      const r = await p.evaluate(cercaScritteFuori, TOLL);
      await ctx.close();
      return r;
    };
    const TRE = '.tl-grid-mini .tl-blk-t { -webkit-line-clamp: 3 !important; line-clamp: 3 !important; } .tl-blk-att { border: 1px solid red !important; border-left: 3px solid red !important; }';
    const conSafe = await conStile(TRE);
    ok('controprova 1: rimettendo le tre righe fisse per tutti, il controllo si accorge',
      conSafe.fuori.length > 0 && conSafe.peggioSotto > TOLL,
      conSafe.visti + ' blocchi, ' + conSafe.fuori.length + ' titoli fuori, il peggiore di ' + conSafe.peggioSotto + 'px sotto');
    const senzaSafe = await conStile(TRE + ' .tl-blk { justify-content: center !important; }');
    ok('controprova 2: togliendo il «safe» al centro, lo sbordo passa anche di sopra',
      senzaSafe.peggioSopra > TOLL && conSafe.peggioSopra <= TOLL,
      'col safe ' + conSafe.peggioSopra + 'px sopra, senza safe ' + senzaSafe.peggioSopra + 'px sopra');
  }

  /* ============ I TRE GRADINI DEGLI EFFETTI ============ */
  console.log('\nGLI EFFETTI: PIENI · RIDOTTI · MINIMI');
  console.log('  (uno strumento di misura, non una preferenza: serve a sapere da che cosa');
  console.log('   dipendono i rettangoli di memoria sporca su un telefono che non ho)');
  if (mio(2)) {
    const misura = async (liv) => {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
      const p = await ctx.newPage();
      const err = []; p.on('pageerror', (e) => err.push('' + e));
      await p.goto('http://localhost:' + PORTA + '/index.html?forma=motore'); await p.waitForTimeout(300);
      await p.evaluate((l) => { localStorage.clear(); LM.seedDemo(); const s = LM.load(); s.profilo.effetti = l; LM.save(); location.hash = '#/giornata'; }, liv);
      await p.reload(); await ferma(p); await p.bringToFront();
      const r = await p.evaluate(() => {
        let sfoc = 0, masc = 0, fili = 0;
        document.querySelectorAll('*').forEach((e) => {
          const s = getComputedStyle(e);
          if (s.backdropFilter && s.backdropFilter !== 'none') sfoc++;
          if (s.clipPath && s.clipPath.indexOf('path(') === 0) masc++;
          if (e.dataset.formaBordo !== undefined && (s.backgroundImage || '').indexOf('data:image/svg') >= 0) fili++;
        });
        const raggi = [...document.querySelectorAll('.card')].map((c) => parseFloat(getComputedStyle(c).borderTopLeftRadius) || 0);
        return { sfoc: sfoc, masc: masc, fili: fili,
          fondo: getComputedStyle(document.querySelector('.fondo')).animationName,
          raggio: raggi.length ? Math.max.apply(null, raggi) : 0 };
      });
      await ctx.close();
      return { r: r, err: err };
    };
    const A = await misura('pieni'), B = await misura('ridotti'), C = await misura('minimi');
    ok('a effetti PIENI ci sono sfocature e maschere (se no il resto è muto)',
      A.r.sfoc > 0 && A.r.masc > 0, A.r.sfoc + ' sfocature, ' + A.r.masc + ' maschere');
    ok('e NESSUNA immagine generata, a nessun gradino: il bordo è un anello ritagliato',
      A.r.fili === 0 && B.r.fili === 0 && C.r.fili === 0,
      A.r.fili + ' / ' + B.r.fili + ' / ' + C.r.fili);
    ok('RIDOTTI toglie le sfocature e lascia la forma',
      B.r.sfoc === 0 && B.r.masc === A.r.masc,
      B.r.sfoc + ' sfocature, ' + B.r.masc + ' maschere');
    ok('MINIMI spegne tutto: maschere, immagini, sfocature, aurora',
      C.r.sfoc === 0 && C.r.masc === 0 && C.r.fili === 0 && C.r.fondo === 'none',
      C.r.sfoc + ' sfocature, ' + C.r.masc + ' maschere, ' + C.r.fili + ' fili, fondo che si muove: ' + C.r.fondo);
    ok('e a MINIMI le schede restano schede (il raggio non sparisce)',
      C.r.raggio > 4, 'raggio ' + C.r.raggio + 'px');
    ok('nessun errore in pagina a nessuno dei tre gradini',
      !A.err.length && !B.err.length && !C.err.length,
      [].concat(A.err, B.err, C.err).slice(0, 2).join(' · '));
  }

  /* ============ LA FESTA NON DEVE COSTARE PIÙ DELLA COSA FESTEGGIATA ==== */
  console.log('\nI CORIANDOLI');
  console.log('  (trentaquattro elementi animati sono trentaquattro strati nuovi sulla');
  console.log('   scheda grafica, creati proprio nell\u2019istante in cui l\u2019app deve sembrare svelta)');
  if (mio(1)) {
    const { ctx, p } = await apri('oggi', null);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await p.waitForTimeout(400);
    /* tre volte e si prende quella di mezzo: una macchina condivisa ha dei
       momenti storti, e una prova che cade su un momento storto dice una cosa
       falsa su un codice giusto */
    const giro = () => p.evaluate(() => new Promise((fine) => {
      const b = document.getElementById('btn-fatto');
      if (!b) return fine({ saltata: true });
      b.click();
      /* si misura MENTRE CADONO, non mentre la pagina si rifà: premere
         «Fatto» ridisegna tutta la schermata, e quel costo è già misurato
         altrove. Qui la domanda è se la festa da sola regge. */
      setTimeout(() => {
        let n = 0; const t1 = performance.now();
        (function g() {
          n++;
          if (performance.now() - t1 < 1200) requestAnimationFrame(g);
          else fine({
            fps: +(n / ((performance.now() - t1) / 1000)).toFixed(1),
            tele: document.querySelectorAll('.tela-festa').length,
            elementi: document.querySelectorAll('.coriandolo').length
          });
        })();
      }, 350);
    }));
    const tre = [];
    for (let g = 0; g < 3; g++) { tre.push(await giro()); await p.waitForTimeout(900); }
    const r = tre[0].saltata ? tre[0] : tre.slice().sort((a, b2) => a.fps - b2.fps)[1];
    ok('c\u2019era un tasto da premere', !r.saltata, r.saltata ? 'nessun Fatto' : '');
    if (!r.saltata) {
      ok('la festa sta su UNA tela sola', r.tele === 1, r.tele + ' tele');
      ok('e non aggiunge elementi alla pagina', r.elementi === 0, r.elementi + ' elementi');
      ok('e mentre cade si resta sopra i ' + PAVIMENTO + ' fotogrammi', r.fps >= PAVIMENTO,
        tre.map((x) => x.fps).join(' · ') + ' fps, quella di mezzo ' + r.fps);
    }
    await ctx.close();
  }

  /* controprova: la vecchia strada, trentaquattro elementi, deve andare peggio */
  if (mio(1)) {
    const { ctx, p } = await apri('oggi', null);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const v2: any = await p.evaluate(() => new Promise((fine) => {
      const st = document.createElement('style');
      st.textContent = '.vc{position:fixed;z-index:400;pointer-events:none;width:7px;height:13px;border-radius:3px;animation:vc 1.6s cubic-bezier(.3,.1,.5,1) forwards}'
        + '@keyframes vc{0%{opacity:1}85%{opacity:1}to{transform:translate(var(--dx),var(--dy)) rotate(var(--rot));opacity:0}}';
      document.head.appendChild(st);
      for (let i = 0; i < 34; i++) {
        const e = document.createElement('i');
        e.className = 'vc';
        e.style.left = (Math.random() * 100).toFixed(1) + 'vw'; e.style.top = '-16px';
        e.style.background = '#7c5df0';
        e.style.setProperty('--dx', (Math.random() * 90 - 45).toFixed(0) + 'px');
        e.style.setProperty('--dy', (innerHeight + 60) + 'px');
        e.style.setProperty('--rot', (Math.random() * 900 - 450).toFixed(0) + 'deg');
        document.body.appendChild(e);
        setTimeout(() => e.remove(), 2300);
      }
      let n = 0; const t1 = performance.now();
      (function g() {
        n++;
        if (performance.now() - t1 < 1200) requestAnimationFrame(g);
        else fine(+(n / ((performance.now() - t1) / 1000)).toFixed(1));
      })();
    }));
    ok('controprova: con trentaquattro elementi i fotogrammi crollano', v2 < PAVIMENTO, v2 + ' fps');
    await ctx.close();
  }

  /* ============ OGNI COSA CHE SI PREME HA IL SUO SUONO ============ */
  console.log('\nOGNI COSA CHE SI PREME HA IL SUO SUONO, E NON LO STESSO');
  console.log('  (un ritorno uguale per gesti diversi non dice niente in piu\u0300 di quanto');
  console.log('   gia\u0300 si vede; diverso diventa una conferma che arriva prima dello sguardo)');
  if (mio(2)) {
    /* Attività · da fare: ha sempre spunte, porte e linguette, e non dipende
       dall'ora del giorno — su «Oggi» le altre cose ci sono solo se ce ne
       sono, e una prova che dipende da che ore sono non è una prova */
    const { ctx, p } = await apri('inbox', () => {
      const b = [...document.querySelectorAll('.segmenti button')].find((x) => /da fare/i.test(x.textContent));
      if (b) b.click();
    });
    /* si intercetta l'oscillatore al momento in cui parte, che e' quando la
       frequenza e' gia' stata scritta: cosi' si sa che cosa suonerebbe senza
       far rumore e senza dipendere dalla scheda audio della macchina */
    await p.evaluate(() => {
      window.__note = [];
      const P = (window.AudioContext || window.webkitAudioContext).prototype;
      const creaVero = P.createOscillator;
      P.createOscillator = function () {
        const o = creaVero.call(this);
        const partiVero = o.start.bind(o);
        o.start = function (q) { try { window.__note.push(Math.round(o.frequency.value)); } catch (e) {} return partiVero(q); };
        return o;
      };
    });
    const suonaSu = (sel) => p.evaluate((s2) => {
      window.__note = [];
      const el = document.querySelector(s2);
      if (!el) return null;
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true }));
      return window.__note.slice();
    }, sel);
    /* quali comandi ci sono dipende dalla schermata e da cosa c'è dentro:
       si prova quello che c'è, e si pretende che almeno quattro specie
       diverse abbiano risposto con voci diverse */
    const casi = [
      ['la spunta di una riga', '.spunta, [data-fa-fatto], [data-steptoggle]'],
      ['il tasto pieno', '#vista .btn-primario, #vista .btn-tinta, #vista .btn-ok'],
      ['una linguetta', '#vista .segmenti a, #vista .segmenti button'],
      ['un tasto smorzato', '#vista .btn-ghost, #vista .icona-btn'],
      ['una porta che apre', '.lista-eti-btn, [data-bkapri], .sc-porta'],
      ['una pastiglia', '#vista .q-chip, #vista .att-chip']
    ];
    const voci = {};
    for (const [nome, sel] of casi) {
      const n2 = await suonaSu(sel);
      if (n2 === null) { console.log('  ·   ' + nome + ': non c\u2019e\u0300 in questa schermata'); continue; }
      voci[nome] = n2.join('-');
      ok(nome + ' suona', n2.length > 0, n2.join(' + ') + ' Hz');
    }
    ok('almeno quattro specie di comando provate', Object.keys(voci).length >= 4,
      Object.keys(voci).length + ' provate');
    const distinte = new Set(Object.values(voci));
    /* una pastiglia e una linguetta condividono la voce APPOSTA: sono lo
       stesso gesto, «scegli una di queste». Quello che deve differire sono
       le specie diverse di comando. */
    ok('e le voci sono davvero diverse fra loro (pastiglia e linguetta a parte, che sono lo stesso gesto)',
      distinte.size >= 3,
      Object.keys(voci).map((k) => k + ': ' + voci[k]).join('  |  '));
    /* da spento non deve suonare niente */
    await p.evaluate(() => { const st = LM.load(); st.profilo.suono = 'no'; LM.save(); });
    const muto = await suonaSu('#vista .btn-primario, #vista .btn-tinta');
    ok('e da spento non suona niente', muto && muto.length === 0, (muto || []).join(', ') || 'silenzio');
    await ctx.close();
  }

  /* ============ LE RETI: se non ho guardato niente, non ho provato niente ==== */
  console.log('\nLE PROVE HANNO GUARDATO QUALCOSA DAVVERO');
  /* Zero filtri non è un fallimento: è il caso migliore. Questa rete c'è per
     un motivo preciso — il controllo «niente si anima dentro a un filtro» su
     zero filtri direbbe «tutto a posto» senza aver guardato niente, ed è così
     che una prova diventa una bugia. Ma se i filtri non ci sono PER DAVVERO,
     quel controllo non ha più niente da difendere e va detto, non nascosto.
     La rete si sposta di conseguenza: si pretende che il conto sia zero
     oppure che ci sia stato qualcosa da misurare. Il giorno che qualcuno
     rimette un `filter` sotto a una cosa che si muove, filtriVisti torna
     positivo e il controllo di sopra riprende a fare il suo lavoro. */
  const reti = mio(2);
  if (reti && filtriVisti === 0) {
    console.log('  ok  nessun filtro in tutta l’app  → non c’è niente da animare dentro a un filtro, ed è il caso migliore');
  } else if (reti) {
    ok('ho trovato elementi con un filtro su cui misurarmi', filtriVisti > 0, filtriVisti + ' elementi');
  }
  if (reti) ok('ho trovato blocchi con un titolo dentro', blocchiVisti >= 10, blocchiVisti + ' blocchi');

  await b.close(); srv.close();
  console.log(fail ? '\n>>> ' + fail + ' GUAI' : '\n>>> TUTTO A POSTO');
  process.exit(fail ? 1 : 0);
})();
