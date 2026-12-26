/* LA FONTE DELLE ICONE.
     node strumenti/segni/disegna.ts          riscrive i disegni in src/grafica/icone.ts
     node strumenti/segni/disegna.ts prova    dice se sono in pari, e non tocca niente
   Per aggiungerne una: una riga in `DISEGNI`, il suo significato in `SENSO`
   (src/grafica/icone.ts), il suo movimento in src/gesti/icone.ts.

   LE REGOLE (il perché in docs/design.md, «Le icone»)
   Griglia 24, disegno fra 3 e 21. Linea sola, estremità tonde. A 13 px la linea è 2,3
   unità: due linee vicine stanno ad almeno 4,2 da centro a centro, se no si impastano.
   Un angolo solo, con la curva continua dell'app. Le cose uguali sono lo stesso pezzo:
   quattro calendari sono lo stesso calendario. Il pieno vuol dire «acceso»: a riposo non c'è.

   Ogni tratto diventa un pezzo numerato (`data-p`), così si muove da solo. */
import fs from 'fs';
import path from 'path';
import { STATI, linee, posaFerma, vuoleMisura } from '../../src/gesti/icone.ts';

const f = (n) => +n.toFixed(2);
const tessera = (x, y, w, h, r = Math.min(4, w * .22, h * .24)) => { const e = Math.min(r * 1.4, w / 2, h / 2), k = e * .32, X = f(x + w), Y = f(y + h); return `M${f(x + e)} ${y}H${f(X - e)}C${f(X - k)} ${y} ${X} ${f(y + k)} ${X} ${f(y + e)}V${f(Y - e)}C${X} ${f(Y - k)} ${f(X - k)} ${Y} ${f(X - e)} ${Y}H${f(x + e)}C${f(x + k)} ${Y} ${x} ${f(Y - k)} ${x} ${f(Y - e)}V${f(y + e)}C${x} ${f(y + k)} ${f(x + k)} ${y} ${f(x + e)} ${y}z`; };
const L = (...d: string[]) => `<path d="${d.join('')}"/>`, O = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, P = (x, y, r = 1.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const T = (x, y, w, h, r = undefined) => L(tessera(x, y, w, h, r)), G = (g, d) => `<g transform="${g}">${d}</g>`;
const TONDO = O(12, 12, 9);
const polare = (r, a) => [f(12 + r * Math.sin(a)), f(12 - r * Math.cos(a))];
/* pezzi riusati */
/* Q un pieno, QL un pieno con la linea attorno, X un pezzo che si vede solo mentre si muove */
const Q = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`, QL = (d) => `<path d="${d}" fill="currentColor"/>`, X = (d) => `<path d="${d}" opacity="0"/>`;
const TRIANGOLO = 'M9.3 8.9c0-1.3 1-1.8 2-1.1l4.3 3c.9.6.9 1.8 0 2.4l-4.3 3c-1 .7-2 .2-2-1.1z', AGO = 'M16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3z', LUNA = 'M20.6 14.6A9 9 0 1 1 9.4 3.4a7.2 7.2 0 0 0 11.2 11.2z';
const NASTRO = 'M6 8C6 4.4 7.4 3 11 3h2c3.6 0 5 1.4 5 5v13l-6-4.5L6 21z', VASCA = 'h3.9c1 0 1.5.5 2 1.3.6 1 1.3 1.5 3.1 1.5s2.5-.5 3.1-1.5c.5-.8 1-1.3 2-1.3H21', PAGINA = 'M12 6.7C13.4 5 15.8 4.2 21 4.2v14c-5.2 0-7.6.8-9 2.6';
const CAL = L(tessera(3, 4.4, 18, 16.6)) , GANCI = L('M8 2.8v3.2M16 2.8v3.2');
const NUVOLA = 'M7.6 19C4.9 19 3 17.2 3 14.7c0-2.2 1.5-3.9 3.6-4.3C7.2 7.3 9.5 5 12.5 5c3.1 0 5.5 2.2 5.9 5.2 1.6.6 2.6 2.1 2.6 3.9 0 2.8-1.9 4.9-4.6 4.9z';
const CAMPANA = 'M12 3C8.5 3 6.3 5.4 6.2 8.7 6 12.3 5.3 13 4.2 14.4c-.9 1.2-.4 2.5 1.1 2.5h13.4c1.5 0 2-1.3 1.1-2.5-1.1-1.4-1.8-2.1-2-5.7C17.7 5.4 15.5 3 12 3z';
const POLLICE = L('M7.8 10.6l3.5-6.4c.4-.8 1-1.2 1.8-1.2 1.5 0 2.4 1.3 2.1 2.9L14.6 9H18c2.2 0 3.4 1.6 2.9 3.7l-1.2 4.9C19.1 20 17.8 21 15.6 21H7.8z', 'M7.8 10.6H5.6c-1.6 0-2.3.7-2.3 2.3v5.8c0 1.6.7 2.3 2.3 2.3h2.2');
const VASSOIO = 'M3.5 15.8v.7C3.5 19.5 5 21 8 21h8c3 0 4.5-1.5 4.5-4.5v-.7';
const FRECCIA = 'M4 12h16M13.7 5.7 20 12l-6.3 6.3';
/* figure calcolate */
const ruota = () => { const p = []; for (let i = 0; i < 84; i++) { const a = i / 84 * Math.PI * 2, c = Math.cos(7 * a), r = 7.95 + 1.15 * Math.sign(c) * Math.pow(Math.abs(c), .5); p.push(polare(r, a).join(' ')); } return 'M' + p.join('L') + 'z'; };
const raggi = Array.from({ length: 8 }, (_, i) => 'M' + polare(8.1, i * Math.PI / 4).join(' ') + 'L' + polare(9.3, i * Math.PI / 4).join(' ')).join('');
const stella = (R = 9.6, q = 5, dentro = .5, cy = 12.6, m = .16) => { const v = []; for (let i = 0; i < q * 2; i++) { const [x, y] = polare(i % 2 ? R * dentro : R, i * Math.PI / q); v.push([x, y + cy - 12]); } let d = ''; const mi = (a, b, t) => [f(a[0] + (b[0] - a[0]) * t), f(a[1] + (b[1] - a[1]) * t)]; v.forEach((p, i) => { const a = v[(i + q * 2 - 1) % (q * 2)], b = v[(i + 1) % (q * 2)], t = i % 2 ? .1 : m, A = mi(p, a, t), B = mi(p, b, t); d += (i ? 'L' : 'M') + A.join(' ') + 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + B.join(' '); }); return d + 'z'; };
const cuore = 'M12 20.8C8.8 18.6 3 14.7 3 9.5 3 6.5 5.2 4.4 7.8 4.4c1.8 0 3.3.9 4.2 2.5.9-1.6 2.4-2.5 4.2-2.5 2.6 0 4.8 2.1 4.8 5.1 0 5.2-5.8 9.1-9 11.3z';
export const DISEGNI: Record<string, string> = {
  /* pagine */
  target: TONDO + O(12, 12, 4.4) + P(12, 12, 1.5) + L('M10.7 13.3 20.9 3.1M17.3 3.1v3.6h3.6'),
  giornata: L('M3 6.9h3M3 12.45h3M3 18h3') + T(10.5, 3, 10.5, 7.8, 2.2) + T(10.5, 15, 10.5, 6, 2) + Q(tessera(10.5, 15, 10.5, 6, 2)),
  lista: L('M19.425 4.575C20.475 5.625 21 7.2 21 9.3v5.4C21 18.9 18.9 21 14.7 21H9.3C5.1 21 3 18.9 3 14.7V9.3C3 5.1 5.1 3 9.3 3h5.4C16.8 3 18.375 3.525 19.425 4.575z', 'M7.3 11.8l3.5 3.5L21.3 4.8'),
  inbox: T(3, 4, 18, 16.5) + L('M3 13' + VASCA) + L('M9 8.5h6') + Q('M3 13' + VASCA + 'v1.9C21 18.4 19 20.5 14.9 20.5H9.1C5 20.5 3 18.4 3 14.9z'),
  rituali: L('M6.3 17a5.7 5.7 0 0 1 11.4 0M2.9 17h.2M20.9 17h.2M3 21h18M12 3.5v3.6M4.2 9.2l1.7 1.7M19.8 9.2l-1.7 1.7') + QL('M6.3 17a5.7 5.7 0 0 1 11.4 0z'),
  dashboard: T(3, 3, 6.6, 18, 2) + T(13.7, 3, 7.3, 7, 2) + T(13.7, 14, 7.3, 7, 2) + Q(tessera(13.7, 3, 7.3, 7, 2)),
  quaderno: T(5.5, 3, 14.5, 18) + L('M3 8h4.8M3 16h4.8M12 8h4M12 12.5h4'),
  flask: L('M8.3 3h7.4M9.6 3v5.7L4.7 17c-1.2 2.1-.2 4 2.2 4h10.2c2.4 0 3.4-1.9 2.2-4l-4.9-8.3V3M7 14.2h10') + Q('M6.4 14.2h11.2l1.7 2.8c1.2 2.1.2 4-2.2 4H6.9c-2.4 0-3.4-1.9-2.2-4z'),
  atom: G('rotate(45 12 12)', '<ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/>') + P(12, 12, 1.5),
  palette: L('M12 21a9 9 0 1 1 9-9c0 2.6-1.7 4-4 4h-1.5c-1.6 0-2.3 1.3-1.5 2.6.7 1.2-.3 2.4-2 2.4z') + P(8, 12.5) + P(10.5, 8) + P(15.5, 8.8),
  ingranaggio: L(ruota()) + O(12, 12, 2.9),
  aree: L('M10.5 4.1c.7-1.2 2.3-1.2 3 0l2.7 4.5c.7 1.2-.1 2.4-1.5 2.4H9.3c-1.4 0-2.2-1.2-1.5-2.4z') + T(3, 14.2, 6.8, 6.8, 1.9) + O(17.4, 17.6, 3.5),
  aiuto: L('M7 8.3C7.2 5 9.1 3 12.2 3c3 0 5 1.9 5 4.6 0 4.1-5.2 4.1-5.2 8.2') + P(12, 20.3, 1.7),
  terminale: T(3, 4, 18, 16.5) + L('M7.5 9l3.2 3-3.2 3M13.8 15.5H17'),
  altro: P(5, 12, 1.8) + P(12, 12, 1.8) + P(19, 12, 1.8),
  altreOpzioni: P(12, 5, 1.8) + P(12, 12, 1.8) + P(12, 19, 1.8),
  presa: [5, 12, 19].map((y) => P(8.8, y, 1.7) + P(15.2, y, 1.7)).join(''),
  cuffie: L('M3 16.5V12a9 9 0 0 1 18 0v4.5') + T(3, 13, 5.2, 7.8, 1.9) + T(15.8, 13, 5.2, 7.8, 1.9),
  calendarioCollegato: L('M21 11V10.7C21 6.5 18.9 4.4 14.7 4.4H9.3C5.1 4.4 3 6.5 3 10.7v4C3 18.9 5.1 21 9.3 21h1.7M3 10.3h7M21 21l-6.3-6.3M14.7 19.5v-4.8h4.8') + GANCI,
  notaFissa: L('M12 4H9C5 4 3 6 3 10v5c0 4 2 6 6 6h5c4 0 6-2 6-6v-3M8 11.5h7M8 16h4') + P(18.2, 5.8, 3),
  fonte: L('M12.5 3H10C6.6 3 5 4.6 5 8v8c0 3.4 1.6 5 5 5h4c3.4 0 5-1.6 5-5V9.5zM12.5 3v3.5c0 2 1 3 3 3H19M9.5 15.2h5'),
  funziona: POLLICE, nonFunziona: G('rotate(180 12 12)', POLLICE),
  /* tempo */
  sun: O(12, 12, 3.7) + L(raggi) + P(12, 12, 3.7),
  moon: L(LUNA) + Q(LUNA),
  automatico: TONDO + '<path d="M12 7.3a4.7 4.7 0 0 1 0 9.4z" fill="currentColor"/>',
  clock: TONDO + L('M12 7v5l3.5 2'),
  durata: O(12, 13.9, 7.1) + L('M9.5 2.8h5M12 2.8v4M12 13.9l2.7-2.7'),
  ritmo: O(12, 13.5, 7.4) + L('M2.9 6l3-2.9M21.1 6l-3-2.9M12 9.5v4l2.6 1.6'),
  calendar: CAL + GANCI + L('M3 10.3h18'),
  scadenza: L('M8.5 21C4.8 20.7 3 18.6 3 14.7v-4C3 6.5 5.1 4.4 9.3 4.4h5.4c3 0 5 1.1 5.9 3.4M3 10.3h5.5M16 13.7v2.5l1.9 1.1') + GANCI + O(16, 16, 5.2),
  fineperiodo: L('M8.9 3h6.2c.6 0 1 .2 1.4.6l3.9 3.9c.4.4.6.8.6 1.4v6.2c0 .6-.2 1-.6 1.4l-3.9 3.9c-.4.4-.8.6-1.4.6H8.9c-.6 0-1-.2-1.4-.6l-3.9-3.9c-.4-.4-.6-.8-.6-1.4V8.9c0-.6.2-1 .6-1.4l3.9-3.9C7.9 3.2 8.3 3 8.9 3zM8.3 12h7.4'),
  unGiorno: T(3, 3, 18, 18) + L('M10 9.3l2.6-1.7v8.8'),
  unaSettimana: T(3, 3, 18, 18) + L('M9 3v18M15 3v18') + Q('M9 3h6v18H9z'),
  unMese: T(3, 3, 18, 18) + L('M9 3v18M15 3v18M3 9h18M3 15h18') + Q('M9 9h6v6H9z'),
  unAnno: [5.5, 12, 18.5].map((y) => [3.8, 9.3, 14.7, 20.2].map((x) => P(x, y, 1.7)).join('')).join(''),
  riepilogo: T(3, 3, 18, 18) + L('M7.7 16.3V7.3M12 16.3V7.3M16.3 16.3V7.3'),
  schermoGrande: T(3, 3.5, 18, 12.8, 2.8) + L('M12 16.3v4.5M8 20.8h8'),
  schermoPiccolo: T(6, 2.8, 12, 18.4, 3) + L('M11.2 17h1.6'),
  rimanda: L('M21 12a9 9 0 1 0-9.5 9M12 7v5l2 1.2M14.5 18H21M18 15l3 3-3 3'),
  salta: L('M3 14.3C4 9.3 7.4 6.3 11.8 6.3c3.9 0 7 2.5 8.9 6.8M20.9 7.5v5.8h-5.8') + P(12, 17, 1.9),
  bed: L('M3 4.5V20M3 16h18M21 20v-5.5C21 11 19.5 9.5 16 9.5H3'),
  coffee: L('M4 9.5h13v4.7c0 4.6-2 6.8-6.5 6.8S4 18.8 4 14.2zM17 11h.8a2.7 2.7 0 0 1 0 5.4h-.9M8.3 2.9v2.5M12.7 2.9v2.5'),
  utensils: L('M3 3v4.5c0 2.7 1.5 4 4.5 4s4.5-1.3 4.5-4V3M7.5 3v18M20.7 21V3c-2.9 1-4.3 4-4.3 8.5v2.5h4.3'),
  ancora: O(12, 5.4, 2.5) + L('M12 7.9V21M8.7 12h6.6M3.5 12.9c0 5 3.2 8.1 8.5 8.1s8.5-3.1 8.5-8.1'),
  play: L('M6.8 6.3c0-2.3 1.6-3.2 3.5-2L18.9 9.8c1.8 1.1 1.8 3.3 0 4.4l-8.6 5.5c-1.9 1.2-3.5.3-3.5-2z'),
  pause: T(4.2, 4, 5.6, 16, 1.9) + T(14.2, 4, 5.6, 16, 1.9),
  attesa: L('M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.64 5.64l2.47 2.47M15.89 15.89l2.47 2.47M5.64 18.36l2.47-2.47M15.89 8.11l2.47-2.47'),
  tempospeso: L('M9.5 4.7a8.3 8.3 0 1 0 9.8 9.8M14.3 3v6.7H21C20.7 6 18 3.3 14.3 3z'),
  /* misure */
  polso: L('M3 5.5h10.5M19.5 5.5H21M3 12h1.5M10.5 12H21M3 18.5h7.5M16.5 18.5H21') + O(16.5, 5.5, 2.6) + O(7.5, 12, 2.6) + O(13.5, 18.5, 2.6),
  batteria: T(2.5, 6, 16.9, 12, 3) + L('M21.9 10.7v2.6M6.95 10.3v3.4M10.95 10.3v3.4M14.95 10.3v3.4'),
  mirino: L('M3 8.3C3.1 4.7 4.7 3.1 8.3 3M15.7 3c3.6.1 5.2 1.7 5.3 5.3M21 15.7c-.1 3.6-1.7 5.2-5.3 5.3M8.3 21c-3.6-.1-5.2-1.7-5.3-5.3') + O(12, 12, 3.2),
  smile: TONDO + P(8.9, 9.8, 1.4) + P(15.1, 9.8, 1.4) + L('M7.7 13.9c1.7 3.7 6.9 3.7 8.6 0'),
  trendUp: L('M3 17.5l5.7-5.7 4 4L21 7.5M15.5 6.5H21V12'),
  solito: L('M5 19.3a9 9 0 1 1 14 0M12 15l3.9-4.5') + P(12, 15, 1.8),
  confronto: L('M12 3v18M7.5 21h9M4.5 6.5h15M6 6.5l-3.2 7.3c.9 2.7 5.5 2.7 6.4 0zM18 6.5l-3.2 7.3c.9 2.7 5.5 2.7 6.4 0z'),
  flame: L('M12.3 2.9c.5 3.7 6.7 6.1 6.7 11.7 0 3.9-3 6.5-7 6.5s-7-2.6-7-6.5c0-2.3 1-4.1 2.5-5.6.3 1.6 1.1 2.5 2.3 2.7-.5-3.3.2-6.6 2.5-8.8z'),
  concluso: L('M5.8 3h7.4M7.1 3v5.7L2.9 16.6C1.8 18.9 2.8 21 5.4 21h4.3M11.9 3v5.7l2.2 3.9M12.8 17.2l3 3 5.4-6'),
  /* azioni */
  plus: L('M12 4.5v15M4.5 12h15'), check: L('M4.3 12.7l5 5L19.7 6.7'), x: L('M6 6l12 12M18 6 6 18'),
  scelto: TONDO + L('M8 12.3l2.8 2.8L16 9.5'),
  trash: L('M3.7 6.9h16.6M8.5 6.9V5.8c0-2 .9-2.9 2.9-2.9h1.2c2 0 2.9.9 2.9 2.9v1.1M5.6 6.9l.6 10.2C6.4 19.9 7.6 21 10.3 21h3.4c2.7 0 3.9-1.1 4.1-3.9l.6-10.2M12 11.5v4.8'),
  save: L('M14.2 3H7.4C4.2 3 3 4.2 3 7.4v9.2C3 19.8 4.2 21 7.4 21h9.2c3.2 0 4.4-1.2 4.4-4.4V9.8zM8 21v-5.7h8V21M8 3v4.7h4.3'),
  annulla: L('M8.5 4.5 4 9l4.5 4.5M4 9h10.7a5.7 5.7 0 0 1 0 11.4H9'),
  riprova: L('M20.7 3.5v5.2h-5.2M20.3 8.5A9 9 0 1 0 21 13'),
  refresh: L('M3.5 11.2C3.5 7.7 5.2 6 8.7 6H15.3C18.8 6 20.5 7.7 20.5 11.2V12.8C20.5 16.3 18.8 18 15.3 18H3.7', 'M15.3 6H20.3', 'M16.7 2.7 20.3 6l-3.6 3.3', 'M20.5 12.8C20.5 16.3 18.8 18 15.3 18H8.7C5.2 18 3.5 16.3 3.5 12.8V11.2C3.5 7.7 5.2 6 8.7 6H20.3', 'M8.7 18H3.7', 'M7.3 14.7 3.7 18l3.6 3.3') + QL('M16.7 2.7 20.3 6l-3.6 3.3z') + QL('M7.3 14.7 3.7 18l3.6 3.3z'),
  arrowRight: L(FRECCIA), chevronGiu: L('M5.8 9l6.2 6.2L18.2 9'),
  lente: O(10.5, 10.5, 7.5) + L('M16 16l5 5'),
  imbuto: L('M3 5.5h18M7 12h10M10.7 18.5h2.6'),
  star: L(stella()),
  pin: L('M7.8 3h8.4M9 3v5.2l-3.8 4v3.6h13.6v-3.6l-3.8-4V3M12 15.8v5.4'),
  sparkles: L('M3 7C3.2 4.3 4.3 3.2 7 3M17 3c2.7.2 3.8 1.3 4 4M21 17c-.2 2.7-1.3 3.8-4 4M7 21c-2.7-.2-3.8-1.3-4-4M11 3h2M11 21h2M3 11v2M21 11v2M8.3 9.9h7.4M8.3 14.3h4'),
  cervello: L('M12 5.8C12 4 10.9 3 9.4 3 7.8 3 6.7 4 6.6 5.6 4.7 5.9 3.6 7.2 3.6 9c0 .9.3 1.7.8 2.3C3.5 12 3 13.1 3 14.3c0 1.9 1.2 3.3 3 3.7.2 1.8 1.5 3 3.2 3 1.7 0 2.8-1.1 2.8-2.8zM12 5.8C12 4 13.1 3 14.6 3c1.6 0 2.7 1 2.8 2.6 1.9.3 3 1.6 3 3.4 0 .9-.3 1.7-.8 2.3.9.7 1.4 1.8 1.4 3 0 1.9-1.2 3.3-3 3.7-.2 1.8-1.5 3-3.2 3-1.7 0-2.8-1.1-2.8-2.8M4.4 11.3c.9-.6 1.9-.7 3-.3M19.6 11.3c-.9-.6-1.9-.7-3-.3'),
  /* dati */
  dati: '<ellipse cx="12" cy="6" rx="8" ry="3"/>' + L('M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'),
  download: L('M12 3v11.5M7.2 10l4.8 4.8 4.8-4.8', VASSOIO), upload: L('M12 14.8V3.3M7.2 7.8 12 3l4.8 4.8', VASSOIO),
  archivio: T(3, 3.5, 18, 5.3, 1.7) + L('M4.8 8.8v8.2c0 2.9 1.1 4 4 4h6.4c2.9 0 4-1.1 4-4V8.8M10 13.5h4'),
  copy: T(8.5, 8.5, 12.5, 12.5, 3) + L('M4.7 15.2C3.5 14.5 3 13.5 3 12V7.2C3 4.2 4.2 3 7.2 3H12c1.5 0 2.5.5 3.2 1.7'),
  share: O(6, 12, 2.9) + O(17.8, 5.9, 2.9) + O(17.8, 18.1, 2.9) + L('M8.6 10.7l6.6-3.5M8.6 13.3l6.6 3.5'),
  cloud: L(NUVOLA), cloudCheck: L(NUVOLA) + L('M9 13l2.2 2.2 4-4.2'),
  cloudSpento: L(NUVOLA) + L('M3.5 3.5l17 17'),
  soloQui: T(4.5, 4, 15, 11, 1.7) + L('M4.9 14.6 2.7 18.3c-.5.9 0 1.7 1 1.7h16.6c1 0 1.5-.8 1-1.7l-2.2-3.7'),
  avviso: L('M9.4 4.7c1.2-2.1 4-2.1 5.2 0l6 10.8c1.2 2.2-.1 4.5-2.6 4.5H6c-2.5 0-3.8-2.3-2.6-4.5zM12 8.8v3.7') + P(12, 16, 1.4),
  logout: L('M10.5 3H9.3C5.1 3 3 5.1 3 9.3v5.4C3 18.9 5.1 21 9.3 21h1.2M9.5 12H21M16.5 7.5 21 12l-4.5 4.5'),
  campana: L(CAMPANA, 'M10.2 21.2h3.6', 'M2.2 7.9c.2-2.1 1-3.9 2.3-5.3', 'M21.8 7.9c-.2-2.1-1-3.9-2.3-5.3'),
  campanaOff: L(CAMPANA, 'M10 21.2h3.6M3.2 3.8 19.5 21'),
  /* aree */
  book: L('M12 6.7C10.6 5 8.2 4.2 3 4.2v14c5.2 0 7.6.8 9 2.6', 'M12 6.7C13.4 5 15.8 4.2 21 4.2v14c-5.2 0-7.6.8-9 2.6', 'M12 6.7v14.1') + X(PAGINA) + X(PAGINA),
  heart: L(cuore),
  users: O(9, 7.4, 3.9) + L('M3 20.7c0-3.8 2-6 6-6s6 2.2 6 6M15.9 3.8a3.9 3.9 0 0 1 0 7.2M18.4 15.3c1.7.9 2.6 2.7 2.6 5.4'),
  user: O(12, 7.3, 4.3) + L('M4.5 21c0-4.1 2.5-6.3 7.5-6.3s7.5 2.2 7.5 6.3') + P(12, 7.3, 4.3),
  wallet: T(3, 7, 18, 14) + L('M3 10.5V8.7c0-2.2.9-3.3 3.1-3.8l7.9-1.8c2-.4 3.3.6 3.3 2.6V7') + P(16.5, 14, 1.7),
  landmark: L('M4 9.3 10.6 4c1-.8 1.8-.8 2.8 0L20 9.3zM3 21h18M6 9.3V21M12 9.3V21M18 9.3V21'),
  rocket: G('rotate(45 12 12)', L('M12 1.3c3 2.3 4.5 5.5 4.5 9.3 0 1.8-.3 3.5-.9 5.2H8.4c-.6-1.7-.9-3.4-.9-5.2 0-3.8 1.5-7 4.5-9.3zM7.5 11.2 4.6 14v4.2l3.8-2.4M16.5 11.2l2.9 2.8v4.2l-3.8-2.4M12 19.8v1.7') + P(12, 9, 1.6)),
  briefcase: T(3, 7, 18, 13.8, 3.4) + L('M8 7V6c0-2.1 1-3.1 3.1-3.1h1.8C15 2.9 16 3.9 16 6v1M3 13.3h18'),
  lightbulb: L('M9.2 16.8c0-1.9-.8-2.8-1.8-3.9-1.1-1.1-1.7-2.3-1.7-3.8C5.7 5.6 8.4 3 12 3s6.3 2.6 6.3 6.1c0 1.5-.6 2.7-1.7 3.8-1 1.1-1.8 2-1.8 3.9zM10.3 21.2h3.4'),
  casa: L('M3 11.8c0-1.4.4-2.3 1.5-3.3l4.4-3.9c2.2-2 4-2 6.2 0l4.4 3.9c1.1 1 1.5 1.9 1.5 3.3v3.5c0 4-1.7 5.7-5.7 5.7H8.7C4.7 21 3 19.3 3 15.3zM9.3 21v-3.7c0-1.8.9-2.8 2.7-2.8s2.7 1 2.7 2.8V21'),
  musica: O(6.2, 18, 3) + O(17.6, 15.8, 3) + L('M9.2 18V6.2l11.4-2.4v12'),
  globo: TONDO + '<ellipse cx="12" cy="12" rx="4.3" ry="9"/>' + L('M3 12h18'),
  pesi: G('rotate(-45 12 12)', T(3.7, 5.5, 5, 13, 1.8) + T(15.3, 5.5, 5, 13, 1.8) + L('M8.7 12h6.6M.9 12h2.8M20.3 12h2.8')),
  shield: L('M12 3c2 1.7 4.5 2.5 7.7 2.6v6.2c0 4.6-2.7 7.6-7.7 9.4-5-1.8-7.7-4.8-7.7-9.4V5.6C7.5 5.5 10 4.7 12 3z'),
  adesso: TONDO + L(TRIANGOLO) + Q(TRIANGOLO),
  daFare: O(6.2, 6.5, 3.2) + O(6.2, 17.5, 3.2) + L('M13.7 6.5H21M13.7 17.5H21') + P(6.2, 6.5, 3.2),
  scoperte: TONDO + L(AGO) + Q(AGO),
  registro: L(NASTRO) + Q(NASTRO),
  suoni: L('M3 9.2v5.6h3.5l5.5 4.7v-15L6.5 9.2z', 'M16.2 9.5l5 5', 'M21.2 9.5l-5 5', 'M15.8 8.4c2.2 1.9 2.2 5.3 0 7.2', 'M18.7 5.3c3.4 3.5 3.4 9.9 0 13.4'),
  vibrazione: T(7.5, 3, 9, 18, 2.4) + L('M11.5 16.8h1M3 9v6M21 9v6'),
  movimento: L('M11 4.8c1 5.5 2.6 7.2 8 8.2-5.4 1-7 2.7-8 8.2-1-5.5-2.6-7.2-8-8.2 5.4-1 7-2.7 8-8.2zM19 2.8v4.4M16.8 5h4.4'),
  riflessioni: L('M8.7 3.5h6.6c4 0 5.7 1.7 5.7 5.5v2.5c0 3.8-1.7 5.5-5.7 5.5H12l-5 4v-4.2C4.2 16.4 3 14.7 3 11.5V9c0-3.8 1.7-5.5 5.7-5.5zM8 8.3h8M8 12.5h4.5'),
  costanza: CAL + GANCI + L('M8 13l2.8 2.8 5.2-5.6'),
  bilancio: L('M8 4.6C5.9 4.8 5 6 5 8.8v7.4C5 19.6 6.6 21 10 21h4c3.4 0 5-1.4 5-4.8V8.8c0-2.8-.9-4-3-4.2M9 11.5h6M9 16h3.5') + T(8.5, 2.8, 7, 4.2, 1.6),
  pomodoro: L('M12 7.4c5.9-1.3 9 1.5 9 5.9 0 4.6-3.7 7.7-9 7.7s-9-3.1-9-7.7c0-4.4 3.1-7.2 9-5.9zM12 7.4V3M7.8 4.6 12 7.4l4.2-2.8'),
  cronometro: L('M6.5 7.5c-2.5 0-3.7 2-3.7 4.5s1.2 4.5 3.7 4.5c4.5 0 6.5-9 11-9 2.5 0 3.7 2 3.7 4.5s-1.2 4.5-3.7 4.5c-4.5 0-6.5-9-11-9z'),
  sessione: L('M5 3h14M5 21h14M7 3v2.5C7 8.8 9 10.3 12 12c3-1.7 5-3.2 5-6.5V3M7 21v-2.5c0-3.3 2-4.8 5-6.5 3 1.7 5 3.2 5 6.5V21'),
  motivo: L('M12.2 3H18c2 0 3 1 3 3v5.8c0 1.3-.4 2.1-1.3 3l-4.9 4.9c-1.7 1.7-3.3 1.7-5 0l-5.5-5.5c-1.7-1.7-1.7-3.3 0-5l4.9-4.9c.9-.9 1.7-1.3 3-1.3z') + P(16, 8, 1.6),
  nota: L('M21 10.5V9.3C21 5.1 18.9 3 14.7 3H9.3C5.1 3 3 5.1 3 9.3v5.4C3 18.9 5.1 21 9.3 21h1.2M17.3 14v7M13.8 17.5h7M8 9h8')
};

/* ---------- da disegno a pezzi ---------- */
/* chi sta dentro a un gruppo ruotato si muove tutto insieme, gli altri tratto per tratto */
function spezza(d: string): string[] {
  const g = /^<g [^>]*>.*?<\/g>/.exec(d);
  const resto = (g ? d.slice(g[0].length) : d).match(/<[^>]+>/g) || [];
  return [...(g ? ['<g>' + g[0] + '</g>'] : []), ...resto.flatMap((e) => { const m = /^<path d="([^"]+)"\/>$/.exec(e); return m ? m[1].split(/(?=M)/).map((x) => '<path d="' + x + '"/>') : [e]; })];
}
/* com'è a riposo sta scritto nel disegno: si vede giusto anche prima che il movimento parta */
export function disegnoFinito(nome: string): string {
  const stati = STATI[nome];
  return spezza(DISEGNI[nome]).map((e, i) => {
    const at = [`data-p="${i}"`], misura = vuoleMisura(nome, i);
    if (misura) at.push('pathLength="1"');
    if (stati) {
      const p = stati[i], o = posaFerma(p, false);
      if (o.a === 0) at.push('opacity="0"');
      if (misura && (o.l !== 1 || o.e !== 0)) { const l = linee(o, false); at.push(`stroke-dasharray="${l.strokeDasharray}"`, `stroke-dashoffset="${l.strokeDashoffset}"`); }
    }
    return e.replace(/^<(\w+)/, '<$1 ' + at.join(' '));
  }).join('').replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1');
}
export function pezziDi(nome: string): number { return spezza(DISEGNI[nome]).length; }

if (import.meta.main ?? process.argv[1]?.endsWith('disegna.ts')) {
  const FILE = path.join(import.meta.dirname, '..', '..', 'src', 'grafica', 'icone.ts'), src = fs.readFileSync(FILE, 'utf8');
  const a = src.indexOf('const PATHS = {') + 'const PATHS = {'.length, b = src.indexOf('\n} satisfies'), nuovo = src.slice(0, a) + '\n' + Object.keys(DISEGNI).map((n) => `  ${n}: '${disegnoFinito(n)}'`).join(',\n') + src.slice(b);
  if (nuovo === src) console.log('  in pari: ' + Object.keys(DISEGNI).length + ' icone');
  else if (process.argv[2] === 'prova') { console.log('  NON in pari: lancia  node strumenti/segni/disegna.ts'); process.exit(1); }
  else { fs.writeFileSync(FILE, nuovo); console.log('  scritte ' + Object.keys(DISEGNI).length + ' icone'); }
}
