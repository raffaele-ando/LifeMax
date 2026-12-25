/* I CAMPI: testo, date, segmenti. */

/* ---------- campi di testo ----------
   Su un telefono la tastiera cambia a seconda di cosa le si dice: il
   tasto Invio diventa «fine» invece di «vai a capo», la prima lettera si
   scrive maiuscola, il correttore si accende. Sono attributi, non
   comportamenti: metterli a mano su ogni campo significa dimenticarne
   metà, quindi li mette una volta sola chi guarda il DOM. */
function preparaCampi(radice: HTMLElement | null): void {
  if (!radice || !radice.querySelectorAll) return;
  const campi: HTMLElement[] = Array.prototype.slice.call(
    radice.querySelectorAll<HTMLElement>('input[type="text"], input:not([type]), textarea')
  ) as HTMLElement[];
  if (radice.matches && radice.matches('input, textarea')) campi.push(radice);
  campi.forEach(function (c) {
    const area = c.tagName === 'TEXTAREA';
    if (!c.hasAttribute('enterkeyhint')) c.setAttribute('enterkeyhint', area ? 'enter' : 'done');
    if (!c.hasAttribute('autocapitalize')) c.setAttribute('autocapitalize', 'sentences');
    if (!c.hasAttribute('autocorrect')) c.setAttribute('autocorrect', 'on');
  });
}
/* Le file di linguette si distinguono a occhio dal fondo bianco, ma per chi
   usa VoiceOver quella differenza non esiste: senza aria-pressed sono tre
   pulsanti identici e non si sa quale sia aperto. La classe .attivo è già
   l'unica convenzione in tutta l'app, quindi si traduce da sola. */
function marcaSegmenti(radice: ParentNode | null): void {
  if (!radice || !radice.querySelectorAll) return;
  radice.querySelectorAll<HTMLElement>('.segmenti button').forEach(function (b) {
    b.setAttribute('aria-pressed', b.classList.contains('attivo') ? 'true' : 'false');
  });
}
/* APRIRE IL CALENDARIO O L'OROLOGIO, OVUNQUE, CON UN TOCCO SOLO.
   Tre casi, e un'unica richiesta per tocco (due — il tocco nativo più una
   nostra — sul telefono si annullano: la ruota si apriva e si richiudeva).
   1. Il dito sul campo stesso: sul telefono ci pensa il sistema; col mouse
      un clic sul testo della data non apre niente, quindi lo apriamo noi.
   2. Il dito su una riga che porta un campo nascosto (`data-apri-campo`:
      la scadenza, «un altro giorno»): il campo non sta più steso sopra la
      riga — non la copriva tutta, e toccando «nessuna» non succedeva
      niente — e lo apriamo noi.
   3. Il dito sull'etichetta di un campo data/ora (le righe delle schede):
      si ferma l'attivazione dell'etichetta e lo apriamo noi, una volta. */
const CAMPO_DATA = 'input[type="date"], input[type="time"], input[type="datetime-local"], input[type="month"], input[type="week"]';
export function apriCampo(inp: HTMLInputElement): void {
  if (inp.disabled || inp.readOnly) return;
  const conPicker = inp as HTMLInputElement & { showPicker?: () => void };
  try {
    if (typeof conPicker.showPicker === 'function') { conPicker.showPicker(); return; }
  } catch (_e) { /* il browser non vuole: si prova a mano */ }
  try { inp.focus(); inp.click(); } catch (_e) { /* niente */ }
}

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaCampi(): void {
  /* LA PASTIGLIA ACCESA SI SPOSTA DA SÉ.
     Un segmento dice due cose insieme: fa una cosa, e dice quale delle sue
     scelte è quella in vigore. La seconda si scriveva a mano, ogni volta, in
     ogni punto dell'app che disegna un segmento — e dove non era scritta non
     succedeva. Su «Tema» (Auto · Chiaro · Scuro) e su «Aspetto» il colore del
     sito cambiava davvero e la pastiglia accesa restava su quella di prima:
     hai toccato «Scuro», il sito diventa scuro, e il comando continua a dirti
     che sei su «Chiaro». Chi guarda non pensa «manca un aggiornamento»: pensa
     di aver toccato male, e tocca di nuovo.
     Toccare una scelta È sceglierla, dappertutto e senza eccezioni, quindi la
     regola sta in un posto solo. In fase di CATTURA, così chi ridisegna la
     schermata subito dopo (la maggior parte dei casi) vince comunque: l'ultima
     parola resta a chi conosce lo stato vero. */
  document.addEventListener('click', function (ev) {
    const bersaglio = ev.target as HTMLElement | null;
    const b = bersaglio && bersaglio.closest
      ? bersaglio.closest<HTMLElement>('.segmenti > button, .segmenti > a')
      : null;
    if (!b || (b as HTMLButtonElement).disabled) return;
    const fila = b.parentElement;
    if (!fila) return;
    Array.prototype.slice.call(fila.children).forEach(function (o: Element) { o.classList.toggle('attivo', o === b); });
    marcaSegmenti(fila);
  }, true);
  if (window.MutationObserver) {
    const osservatore = new MutationObserver(function (mut) {
      let tocca = false;
      mut.forEach(function (m) {
        if (m.type === 'attributes') { tocca = true; return; }
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) { preparaCampi(n as HTMLElement); tocca = true; }
        });
      });
      if (tocca) marcaSegmenti(document);
    });
    ['vista', 'sheet-corpo', 'onboarding-root'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) osservatore.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    });
  }

  /* `onNo` serve quando le due strade sono due SCELTE e non «fai» / «lascia
     stare»: chi chiude senza rispondere sta comunque dicendo qualcosa, e chi
     ha fatto la domanda deve poter andare avanti. */
  /* UN TOCCO APRE IL CALENDARIO O L'OROLOGIO. Un campo data o ora, toccato
     fuori dalla sua iconcina (che qui non si vede), su un computer prendeva
     solo il fuoco: bisognava toccare di nuovo, e un campo nascosto steso su una
     riga (la scadenza) non si apriva proprio. Qui si chiede al browser di
     aprire il selettore subito, ovunque nell'app. */
  /* il titolo della scheda si separa dal contenuto appena questo scorre */
  document.addEventListener('scroll', function (e) {
    const c = e.target;
    if (!(c instanceof HTMLElement) || !c.classList.contains('sheet-corpo')) return;
    const sh = c.closest('.sheet');
    if (sh) sh.classList.toggle('scorso', c.scrollTop > 2);
  }, true);
  document.addEventListener('click', function (e) {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t instanceof HTMLInputElement) {
      if (!t.matches(CAMPO_DATA) || t.disabled || t.readOnly) return;
      /* solo col puntatore fine: sul telefono il tocco l'ha già aperto */
      if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
      if (!e.isTrusted) return;
      const conPicker = t as HTMLInputElement & { showPicker?: () => void };
      try { if (typeof conPicker.showPicker === 'function') conPicker.showPicker(); } catch (_e) { /* già aperto */ }
      return;
    }
    /* un comando dentro la riga (la «x» che toglie) fa il suo mestiere */
    if (t.closest('button, a, select, textarea, input')) return;
    const host = t.closest<HTMLElement>('[data-apri-campo], label');
    if (!host) return;
    let inp: HTMLInputElement | null = host.querySelector<HTMLInputElement>(CAMPO_DATA);
    if (!inp && host instanceof HTMLLabelElement && host.htmlFor) {
      const x = document.getElementById(host.htmlFor);
      if (x instanceof HTMLInputElement && x.matches(CAMPO_DATA)) inp = x;
    }
    if (!inp) return;
    e.preventDefault();
    apriCampo(inp);
  }, true);
}
