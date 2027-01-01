/* TRASCINARE IL FOGLIO PER CONGEDARLO
   Su TOUCH, e con gli eventi touch: non è un dettaglio di gusto. Con gli
   eventi pointer il browser, appena capisce che il dito si muove dentro
   qualcosa che può scorrere, si prende il gesto e manda `pointercancel` —
   e da lì il foglio non si trascina più, torna su e basta. L'unico modo per
   dirgli «questo gesto è mio» è `preventDefault()` su `touchmove`, che
   funziona solo se l'ascoltatore NON è passivo. Per questo si ascolta
   `touchstart/touchmove/touchend` e non `pointerdown/pointermove`.
   Come si comporta, come su iOS:
     · dalla maniglia e dalla testata si trascina sempre;
     · dal corpo si trascina se il contenuto è già in cima e il dito va in
       giù — cioè esattamente quando in quella direzione non c'è niente da
       scorrere. In tutti gli altri casi il dito scorre, e non si tocca
       niente di quello che fa il browser;
     · il foglio resta opaco: si schiarisce solo il velo dietro;
     · si decide dopo sei pixel, così un tocco resta un tocco;
     · al rilascio: oltre cento pixel o con un colpo secco si congeda
       scivolando giù, altrimenti torna al suo posto con una molla;
     · un gesto ANNULLATO torna sempre al suo posto: annullato non è finito.
   Col mouse il gesto non esiste (c'è la x), e il limite è lo stesso del
   foglio-dal-basso in CSS: 860px. */
import { presa } from '../tipi/presa';

/* come gli altri gesti, non conosce l'app: gli si dice qual è il foglio e come si chiude */
export function avviaChiudiTrascinando(foglio: HTMLElement, pannello: HTMLElement | null, scorre: HTMLElement | null, chiudi: () => void): void {
  const SOGLIA = 6;          /* pixel prima di decidere: sotto, è un tocco */
  const CHIUDE = 100;        /* oltre questo, congeda */
  const VELOCE = 0.5;        /* px/ms: un colpo secco congeda comunque */
  /* dov'era il dito quando è scesso, e da che parte l'ha preso. `dallaPresa`
     e non `presa`: `presa()` in questo progetto è l'affermazione «questo
     c'è», e un nome uguale a due passi di distanza è il modo di leggere la
     riga sbagliata. */
  interface Giu { y: number; x: number; top: number; dallaPresa: boolean }
  let giu: Giu | null = null;
  let modo: null | 'trascina' | 'scorri' = null;
  let dy = 0;
  let campioni: { t: number; y: number }[] = [];
  /* QUANDO è finito un trascinamento, non SE è finito. Con un interruttore
     («ho trascinato: sì») il clic da non far passare era il prossimo che
     arrivava, e dopo un trascinamento il clic non arriva: l'interruttore
     restava armato e si mangiava il tocco DOPO, quello vero. Se capitava
     sulla x o sulla maniglia il foglio non si chiudeva più e l'app restava
     inerte. Adesso è un istante, e vale un decimo di secondo. */
  let finitoIl = 0;
  const VALE = 120;          /* ms: solo il clic che nasce da QUEL gesto */

  function dalBasso(): boolean {
    return !!window.matchMedia && window.matchMedia('(max-width: 860px)').matches;
  }
  /* IL VELO E LA SFOCATURA SCENDONO INSIEME.
     Prima si schiariva solo il velo: tirando giù il foglio la pagina dietro
     diventava più chiara ma restava sfocata fino all'ultimo istante, e poi
     tornava a fuoco di colpo alla chiusura. Da fuori sembrava che il foglio
     non stesse davvero andando via — il gesto diceva «sto tornando alla
     pagina» e la pagina restava illeggibile.
     Adesso la sfocatura scala con lo stesso numero: a metà gesto la pagina
     dietro è a metà strada, e quello che stai per raggiungere si legge già.
     È il gesto che mostra la sua destinazione mentre lo fai — la stessa
     cosa che fa il pinch per chiudere un'app su iOS. */
  /* IL VELO È UN ELEMENTO SUO. Era una variabile CSS sul contenitore: a
     ogni fotogramma del gesto il browser ricalcolava lo stile di TUTTO
     quello che c'è nel foglio, ed era quello a farlo andare a scatti. */
  function scriviVelo(k: number): void {
    const v = foglio.querySelector<HTMLElement>('.sheet-velo');
    if (v) v.style.opacity = String(k);
  }

  /* qualunque cosa sia rimasta di un gesto interrotto */
  function pulisci(): void {
    if (!pannello) return;
    /* `sheet-entra` compresa: se il dito arriva mentre il foglio sta ancora
       salendo, l'ingresso finisce lì e non riparte dopo */
    pannello.classList.remove('sheet-trascina', 'sheet-molla', 'sheet-via', 'sheet-entra');
    pannello.style.transform = '';
    scriviVelo(1);
  }

  function partenza(e: TouchEvent): void {
    giu = null; modo = null; dy = 0; campioni = [];
    /* un gesto interrotto (dito uscito dallo schermo, foglio chiuso da
       codice a metà trascinamento) lasciava il foglio spostato e il velo
       schiarito: si riparte sempre da pulito */
    pulisci();
    if (!dalBasso() || !pannello || foglio.hidden) return;
    if (e.touches.length !== 1) return;          /* due dita non sono questo gesto */
    const t = presa(e.touches[0]);
    const bersaglio = e.target as HTMLElement | null;
    /* dentro un campo il dito seleziona il testo, non trascina il foglio */
    if (bersaglio && bersaglio.closest && bersaglio.closest('input, textarea, select, [contenteditable="true"]')) return;
    const dallaPresa = !!(bersaglio && bersaglio.closest && bersaglio.closest('.sheet-maniglia, .sheet-testa'));
    giu = { y: t.clientY, x: t.clientX, top: scorre ? scorre.scrollTop : 0, dallaPresa: dallaPresa };
    campioni = [{ t: e.timeStamp, y: t.clientY }];
  }

  function muovi(e: TouchEvent): void {
    const g = giu;
    if (!g || !pannello) return;
    if (e.touches.length !== 1) { annullaGesto(); return; }
    const t = presa(e.touches[0]);
    const d = t.clientY - g.y;
    if (modo === null) {
      if (Math.abs(d) < SOGLIA && Math.abs(t.clientX - g.x) < SOGLIA) return;
      /* in orizzontale non è il nostro gesto */
      if (Math.abs(t.clientX - g.x) > Math.abs(d)) { modo = 'scorri'; return; }
      /* si trascina dalla presa, oppure dal corpo quando il contenuto è già
         in cima e il dito va in giù: lì sotto non c'è nulla da scorrere */
      modo = (g.dallaPresa || (d > 0 && g.top <= 0)) ? 'trascina' : 'scorri';
    }
    if (modo !== 'trascina') return;
    /* tirando in SU dalla maniglia il foglio non si muove: non c'è niente
       da spegnere e niente da rimettere a posto dopo */
    if (d <= 0 && !pannello.classList.contains('sheet-trascina')) return;
    pannello.classList.add('sheet-trascina');
    /* «questo gesto è mio»: senza questo il browser lo prende per uno
       scorrimento e lo annulla, e il foglio non scende di un pixel */
    if (e.cancelable) e.preventDefault();
    dy = Math.max(0, d);
    pannello.style.transform = 'translateY(' + dy.toFixed(1) + 'px)';
    /* il velo e la sfocatura si schiariscono, il foglio no */
    scriviVelo(Math.max(0.06, 1 - dy / 420));
    campioni.push({ t: e.timeStamp, y: t.clientY });
    if (campioni.length > 6) campioni.shift();
  }

  function fine(): void {
    if (!giu || !pannello) return;
    const eraTrascina = modo === 'trascina';
    giu = null; modo = null;
    if (!eraTrascina) return;
    /* `performance.now()` e non `Date.now()`: serve un tempo che scorre
       sempre in avanti e che non si possa fermare da fuori (le prove
       fermano `Date` per avere schermate identiche, e con quello il
       confronto valeva sempre zero: il clic veniva mangiato per sempre) */
    if (dy > SOGLIA) finitoIl = performance.now();
    /* velocità sugli ultimi campioni, non su tutto il gesto: chi rallenta
       prima di lasciare non vuole chiudere */
    let v = 0;
    if (campioni.length > 1) {
      const a = presa(campioni[0]), b = presa(campioni[campioni.length - 1]);
      v = (b.y - a.y) / Math.max(1, b.t - a.t);
    }
    pannello.classList.remove('sheet-trascina');
    if (dy > CHIUDE || v > VELOCE) { congedaScivolando(); return; }
    molla();
  }

  function molla(): void {
    if (!pannello) return;
    pannello.classList.add('sheet-molla');
    pannello.style.transform = '';
    scriviVelo(1);
    setTimeout(function () { if (pannello) pannello.classList.remove('sheet-molla'); }, 320);
  }

  /* Annullato non è finito. `touchcancel` vuol dire che il sistema si è
     preso il gesto (una telefonata, il palmo appoggiato): il foglio torna
     al suo posto, sempre. Trattandolo come un rilascio, un gesto
     interrotto a novanta pixel veniva letto come un colpo secco e
     congedava il foglio da sotto le mani. */
  function annullaGesto(): void {
    if (!giu || !pannello) return;
    const eraTrascina = modo === 'trascina';
    giu = null; modo = null; dy = 0; finitoIl = 0;
    if (!eraTrascina) return;
    pannello.classList.remove('sheet-trascina');
    molla();
  }

  function congedaScivolando(): void {
    const pan = pannello;
    if (!pan) return;
    pan.classList.add('sheet-via');
    pan.style.transform = 'translateY(100%)';
    scriviVelo(0);
    let fatto = false;
    function poi() {
      if (fatto) return; fatto = true;
      if (!pan) return;
      pan.classList.remove('sheet-via');
      pan.style.transform = '';
      scriviVelo(1);
      chiudi();
    }
    pan.addEventListener('transitionend', poi, { once: true });
    setTimeout(poi, 300);
  }

  foglio.addEventListener('touchstart', partenza, { passive: true });
  /* NON passivo: è la sola condizione in cui `preventDefault()` conta */
  foglio.addEventListener('touchmove', muovi, { passive: false });
  foglio.addEventListener('touchend', fine);
  foglio.addEventListener('touchcancel', annullaGesto);
  /* un trascinamento che finisce sopra un pulsante non lo preme: si mangia
     solo il clic che arriva subito dopo, non il prossimo che capita */
  foglio.addEventListener('click', function (e) {
    if (!finitoIl || performance.now() - finitoIl > VALE) return;
    finitoIl = 0;
    e.stopPropagation(); e.preventDefault();
  }, true);
  /* se il foglio si chiude mentre il dito lo teneva, niente resta appeso */
  document.addEventListener('lm:sheet-chiuso', function () {
    giu = null; modo = null; dy = 0; finitoIl = 0; pulisci();
  });
}
