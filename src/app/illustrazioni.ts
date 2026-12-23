/* LE ILLUSTRAZIONI DEI VUOTI — una famiglia sola, nata dal sole e dai foglietti.

   Compaiono dove una sezione intera non ha ancora niente: dicono che quel
   posto esiste e sta aspettando. Un vuoto piccolo dentro a una scheda
   («Libero») resta una riga di testo: lì un disegno sarebbe rumore.

   LA LINGUA È QUELLA DEI PRIMI DUE, il sole di «Oggi» e i foglietti delle
   attività:
   · niente contorni spessi: le forme si staccano per strati di carta, col
     filo da 1 solo sul foglio davanti;
   · UNA cosa sola è colorata, piena, con la luce da in alto a destra: d'oro
     se parla del giorno e di quello che hai raccolto, blu se è da fare;
   · o poggia su una mensola dritta, o sta sui foglietti (storti o tondi): due
     scene, non dieci. Le onde di carta che c'erano sotto non piacevano;
   · niente si muove da solo: entrano e si fermano (WCAG 2.2.2).
   Una prima serie coi contorni grigi da 3 è stata scartata: sembravano icone
   ingrandite.

   I colori vengono da token.css (`--illo-*`). Restano stringhe perché le
   chiede anche chi costruisce HTML a mano; nessuna guarda i dati. */

let conta = 0;
/* ogni disegno ha il SUO gradiente: due sulla stessa pagina con lo stesso id
   si rubano il colore, e se il primo è nascosto il secondo resta trasparente */
function scena(tinta: 'caldo' | 'blu', disegna: (pieno: string) => string): string {
  const id = 'il' + (++conta);
  return '<svg class="illo" viewBox="0 0 200 120" aria-hidden="true">' +
    '<defs><linearGradient id="' + id + '" x1="0" y1="1" x2="1" y2="0">' +
    (tinta === 'caldo'
      ? '<stop offset="0" style="stop-color:var(--illo-caldo-1)"/><stop offset=".6" style="stop-color:var(--illo-caldo-2)"/><stop offset="1" style="stop-color:var(--illo-caldo-3)"/>'
      : '<stop offset="0" style="stop-color:var(--illo-blu-1)"/><stop offset="1" style="stop-color:var(--illo-blu-3)"/>') +
    '</linearGradient></defs>' + disegna('url(#' + id + ')') + '</svg>';
}
/* la mensola: una striscia di carta dritta, su cui poggia l'oggetto */
const MENSOLA = '<rect x="40" y="98" width="120" height="8" rx="4" fill="var(--superficie-3)"/>';
const FOGLI = '<rect x="48" y="26" width="104" height="60" rx="12" fill="var(--superficie-3)" transform="rotate(-7 100 56)"/>' +
  '<rect x="48" y="30" width="104" height="60" rx="12" fill="var(--superficie-2)" transform="rotate(4 100 60)"/>' +
  '<rect x="46" y="38" width="108" height="62" rx="12" fill="var(--superficie-1)" stroke="var(--bordo-forte)"/>';
const riga = (x: number, y: number, w: number) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="6" rx="3" fill="var(--superficie-3)"/>';

/* la giornata ancora da scegliere: il sole che sorge */
export function illoSole(): string {
  return scena('caldo', (c) => '<g stroke="' + c + '" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M100 42v-10M65 55l-7-8M135 55l7-8M48 84l-10-3M152 84l10-3"/></g>' +
    '<path d="M61 94a39 39 0 0 1 78 0z" fill="' + c + '"/>' + MENSOLA);
}
/* la giornata finita: lo stesso sole, più basso e con la luce attorno */
export function illoTramonto(): string {
  return scena('caldo', (c) => '<path d="M44 94a56 56 0 0 1 112 0z" fill="' + c + '" opacity=".14"/><path d="M57 94a43 43 0 0 1 86 0z" fill="' + c + '" opacity=".22"/>' +
    '<path d="M70 94a30 30 0 0 1 60 0z" fill="' + c + '"/>' + MENSOLA);
}
/* le riflessioni di fine giornata: la luna, su un foglietto tondo */
export function illoLuna(): string {
  return scena('caldo', (c) => '<circle cx="92" cy="58" r="46" fill="var(--superficie-3)"/><circle cx="107" cy="62" r="46" fill="var(--superficie-2)"/>' +
    '<circle cx="100" cy="62" r="45" fill="var(--superficie-1)" stroke="var(--bordo-forte)"/>' +
    '<path d="M104 36a28 28 0 1 0 22 41A24 24 0 0 1 104 36z" fill="' + c + '"/>' +
    '<g fill="' + c + '"><circle cx="124" cy="44" r="2.6"/><circle cx="131" cy="58" r="1.8"/></g>');
}
/* l'andamento: i giorni che crescono, l'ultimo prende luce */
export function illoBarre(): string {
  return scena('caldo', (c) => '<rect x="54" y="68" width="18" height="26" rx="6" fill="var(--superficie-3)"/><rect x="79" y="54" width="18" height="40" rx="6" fill="var(--superficie-3)"/>' +
    '<rect x="104" y="38" width="18" height="56" rx="6" fill="var(--superficie-3)"/><rect x="129" y="18" width="18" height="76" rx="6" fill="' + c + '"/>' + MENSOLA);
}
/* le attività: i foglietti, col primo già spuntato */
export function illoInbox(): string {
  return scena('blu', (c) => FOGLI + '<circle cx="100" cy="69" r="17" fill="' + c + '"/>' +
    '<path d="M92.5 69.5l5 5 10.5-11" fill="none" stroke="var(--illo-luce)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>');
}
/* le abitudini: la settimana, un giorno dopo l'altro */
export function illoSettimana(): string {
  return scena('blu', (c) => FOGLI + [64, 82, 100].map((x) => '<circle cx="' + x + '" cy="69" r="6" fill="' + c + '"/>').join('') +
    '<circle cx="122" cy="69" r="11" fill="' + c + '"/><path d="M117.2 69.3l3.2 3.2 6.6-7" fill="none" stroke="var(--illo-luce)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="143" cy="69" r="5" fill="var(--superficie-3)"/>');
}
/* il diario: la pagina con le righe e il segno di oggi */
export function illoDiario(): string {
  return scena('caldo', (c) => FOGLI + '<circle cx="66" cy="56" r="6" fill="' + c + '"/>' + riga(80, 53, 56) +
    '<circle cx="66" cy="69" r="4" fill="var(--superficie-3)"/>' + riga(80, 66, 40) + '<circle cx="66" cy="82" r="4" fill="var(--superficie-3)"/>' + riga(80, 79, 48));
}
/* la ricerca che non trova: la lente sui foglietti */
export function illoLente(): string {
  return scena('blu', (c) => FOGLI + riga(60, 54, 44) + riga(60, 68, 30) + riga(60, 82, 38) +
    '<path d="M136 86l14 15" stroke="' + c + '" stroke-width="10" stroke-linecap="round"/>' +
    '<circle cx="122" cy="70" r="22" fill="var(--superficie-1)"/><circle cx="122" cy="70" r="22" fill="' + c + '" opacity=".16"/>' +
    '<circle cx="122" cy="70" r="22" fill="none" stroke="' + c + '" stroke-width="7"/>');
}
/* le sessioni: il tempo passato, che riempie il cerchio */
export function illoTimer(): string {
  return scena('blu', (c) => '<circle cx="92" cy="58" r="46" fill="var(--superficie-3)"/><circle cx="107" cy="62" r="46" fill="var(--superficie-2)"/>' +
    '<circle cx="100" cy="62" r="45" fill="var(--superficie-1)" stroke="var(--bordo-forte)"/>' +
    '<path d="M100 62V29a33 33 0 1 1-31.4 43.2z" fill="' + c + '"/><circle cx="100" cy="62" r="7" fill="var(--illo-luce)"/>');
}
/* le scoperte e gli esperimenti: l'ampolla, di vetro e non di filo */
export function illoFlask(): string {
  return scena('blu', (c) => '<g transform="translate(14 3) scale(.86)"><path d="M89 14h22v32l25 46a10 10 0 0 1-9 14H73a10 10 0 0 1-9-14l25-46z" fill="var(--superficie-1)" stroke="var(--bordo-forte)"/>' +
    '<path d="M78 72q11-7 22 0t22 0l11 21a6 6 0 0 1-5 9H72a6 6 0 0 1-5-9z" fill="' + c + '"/>' +
    '<rect x="83" y="9" width="34" height="9" rx="4.5" fill="var(--superficie-3)" stroke="var(--bordo-forte)"/>' +
    '<g fill="var(--illo-luce)"><circle cx="90" cy="89" r="4.5" opacity=".9"/><circle cx="108" cy="84" r="3" opacity=".7"/></g><circle cx="103" cy="58" r="3" fill="' + c + '" opacity=".5"/></g>' + MENSOLA);
}

/* IL VUOTO, scritto una volta sola: disegno, che cos'è, che cosa farci e al
   massimo un tasto. Dire lo stato, insegnare qualcosa, dare la strada
   (Nielsen Norman Group). `frase` e `tasto` sono HTML già pulito. */
export function vuoto(illo: string, titolo: string, frase?: string, tasto?: string): string {
  return '<div class="vuoto">' + illo + '<b>' + titolo + '</b>' + (frase ? '<p>' + frase + '</p>' : '') +
    (tasto ? '<div class="vuoto-azione">' + tasto + '</div>' : '') + '</div>';
}
