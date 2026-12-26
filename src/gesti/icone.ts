/* ============================================================
   IL MOVIMENTO DELLE ICONE
   I disegni stanno in `grafica/icone.ts`, a pezzi numerati (`data-p`); qui c'è come
   si muovono. Le regole, e perché sono queste, in `docs/design.md`, «Le icone».

   · DUE STATI (`STATI`): barra, linguette, interruttori. La scena finisce in un
     disegno che RESTA finché la voce è accesa. Lo chiama `Segno` con `acceso`.
   · UNA SCENA (`SCENE`): le azioni. Si muovono e tornano com'erano: se restassero
     accese sembrerebbero ancora in corso. Le fa partire un ascoltatore solo.
   · UNA FRECCIA VA DOVE PUNTA: corre sulla sua linea, mai l'icona intera.

   Niente si anima da solo, né all'apertura di una schermata: serve un gesto.
   Questo file non importa niente: lo leggono anche le prove e `strumenti/segni/disegna.ts`.
   ============================================================ */

/* UNA POSA: spostamento, gradi, scala, opacità, linea disegnata da `e` a `l`,
   apertura `w` nel punto d'inizio, spessore `b`. Quello che manca è «a riposo». */
export interface Posa { x: number; y: number; g: number; s: number; sx: number; sy: number; a: number; e: number; l: number; w: number; b: number }
type Parte = Partial<Posa>;
type Perno = [number, number];
type Curva = 'dolce' | 'esce' | 'entra' | 'molla' | 'mollaL';
export interface Pezzo {
  r?: Parte; a?: Parte;             /* a riposo, acceso */
  i?: number; d?: number; k?: Curva; /* quando parte, quanto dura, con che curva */
  o?: Perno; pari?: boolean;         /* il perno; la linea resta spessa uguale anche rimpicciolita */
  z?: (ms: number) => Parte;         /* un accento in più mentre si muove */
  corsa?: (q: number) => Parte;      /* corre su un percorso: q da 0 a 1 */
}
interface Traccia { p: number[]; d: number; r: number; f: (t: number) => Parte; o?: Perno | undefined }
export const RIPOSO: Posa = { x: 0, y: 0, g: 0, s: 1, sx: 1, sy: 1, a: 1, e: 0, l: 1, w: 0, b: 1 };
const VOCI = Object.keys(RIPOSO) as (keyof Posa)[];

/* ---------- le curve ---------- */
const A = 1.35, D = 1.05;   /* ampiezza e durata dello stile scelto, «Vivace» */
const clamp = (v: number) => Math.max(0, Math.min(1, v)), fra = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const esce = (t: number) => 1 - Math.pow(1 - t, 4), entra = (t: number) => t * t * t, dolce = (t: number) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const su = (t: number, a: number, b: number) => Math.sin(Math.PI * fra(t, a, b));   /* sale e torna */
const smorza = (t: number, n: number, c: number) => Math.exp(-c * t) * Math.sin(2 * Math.PI * n * t) * (1 - Math.pow(t, 6));
const conMolla = (giu: number, giri: number) => (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-giu * t) * Math.cos(2 * Math.PI * giri * t) * (1 - Math.pow(t, 8)));
const molla = conMolla(3.9, 1.75), mollaL = conMolla(5.7, 1.225);   /* la seconda per gli spostamenti lunghi */
const CURVE: Record<Curva, (t: number) => number> = { dolce, esce, entra, molla, mollaL };
const posa = (p?: Parte): Posa => ({ ...RIPOSO, ...p });
function fondi(a: Posa, b: Posa, q: number): Posa { const o = { ...a }; for (const k of VOCI) o[k] = mix(a[k], b[k], q); return o; }

/* ---------- i percorsi ----------
   Tratti dritti e curve, misurati: `punto` dà posto e direzione a u da 0 a 1. */
interface Percorso { P: [number, number, number][]; L: number }
export function percorso(d: string): Percorso {
  const n = d.match(/[MLHVC]|-?\d*\.?\d+/g) || [], P: [number, number, number][] = [];
  let i = 0, c = '', x = 0, y = 0, L = 0;
  const N = () => Number(n[i++]), vai = (X: number, Y: number) => { L += Math.hypot(X - x, Y - y); P.push([X, Y, L]); x = X; y = Y; };
  while (i < n.length) {
    if (/[A-Z]/.test(n[i] || '')) c = n[i++] || '';
    if (c === 'M') { x = N(); y = N(); P.push([x, y, 0]); }
    else if (c === 'L') vai(N(), N());
    else if (c === 'H') vai(N(), y);
    else if (c === 'V') vai(x, N());
    else {
      const x0 = x, y0 = y, a = N(), b = N(), e = N(), f = N(), g = N(), h = N();
      for (let k = 1; k <= 24; k++) { const t = k / 24, u = 1 - t, B = (p: number, q: number, r: number, s: number) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s; vai(B(x0, a, e, g), B(y0, b, f, h)); }
    }
  }
  return { P, L };
}
export function punto(w: Percorso, u: number): { x: number; y: number } {
  const s = clamp(u) * w.L; let i = 1; while (i < w.P.length - 1 && (w.P[i]?.[2] ?? 0) < s) i++;
  const a = w.P[i - 1] || [0, 0, 0], b = w.P[i] || a, t = (s - a[2]) / ((b[2] - a[2]) || 1);
  return { x: mix(a[0], b[0], t), y: mix(a[1], b[1], t) };
}
/* la direzione di una punta è quella della linea che le sta dietro */
function versoIn(w: Percorso, u: number, dietro: number): number { const a = punto(w, u), b = punto(w, Math.max(0, u - dietro / w.L)); return Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI; }

/* ABITUDINI. Due corsie uguali, una il mezzo giro dell'altra. La punta arretra sul suo
   tratto (la rincorsa), prende la curva e va al posto dell'altra. */
export const CORSIA = percorso('M3.5 11.2C3.5 7.7 5.2 6 8.7 6H15.3C18.8 6 20.5 7.7 20.5 11.2V12.8C20.5 16.3 18.8 18 15.3 18H3.7');
const lungoA = (x: number, y: number) => CORSIA.P.find((p) => Math.abs(p[0] - x) < .01 && Math.abs(p[1] - y) < .01)?.[2] ?? 0;
const ARCO = lungoA(15.3, 6), CODA = lungoA(20.5, 12.8), LC = CORSIA.L, RINC = .2;
function giro(q: number): { x: number; y: number; g: number; e: number; l: number; lato: number } {
  if (q <= 0 || q >= 1) return { x: 20.3, y: 6, g: 0, e: 0, l: ARCO, lato: 1 };
  if (q < RINC) { const v = dolce(q / RINC); return { x: mix(20.3, 15.3, v), y: 6, g: 0, e: 0, l: ARCO, lato: 1 - v }; }
  const v = (q - RINC) / (1 - RINC), l = mix(ARCO, LC, v < .5 ? 2 * v * v * (1 + .4 * (1 - 2 * v)) : 1 - Math.pow(-2 * v + 2, 3) / 2), p = punto(CORSIA, l / LC);
  return { ...p, g: l > ARCO + .05 ? versoIn(CORSIA, l / LC, Math.min(2.2, l - ARCO + .01)) : 0, e: Math.min(CODA * dolce(clamp((v - .08) / .92)), l - 2.5), l, lato: 0 };
}
const linea = (q: number): Parte => { const c = giro(q); return { e: c.e / LC, l: c.l / LC }; }, latoCorto = (q: number): Parte => { const c = giro(q); return { l: c.lato, a: c.lato > .01 ? 1 : 0 }; };
const testa = (volta: 1 | -1) => (q: number): Parte => { const c = giro(q); return { x: volta * (c.x - 20.3), y: volta * (c.y - 6), g: c.g }; };
const GIRO = 820;

/* ---------- gli accenti ---------- */
const colpo = (q: number, da: number, dur: number) => (m: number): Parte => ({ s: q * A * (-su(m, da, da + dur * .3) + .8 * su(m, da + dur * .3, da + dur * .75)) });
const vibra = (da: number, amp: number, freno: number, passo: number) => (m: number) => (m > da ? amp * A * Math.exp(-(m - da) / freno) * Math.sin((m - da) / passo) : 0);
const saltino = (da: number, a: number) => (m: number): Parte => ({ y: -1.6 * A * su(m, da, a) });
const siRiempie = (o: Perno, i: number, x?: Pezzo): Pezzo => ({ r: { a: 0, s: .3 }, a: {}, o, i, d: 420, k: 'molla', ...x });
const alPosto = (o: Perno, i: number): Pezzo => ({ r: { a: 0, s: .5 }, a: {}, o, i, d: 420, k: 'esce' });

/* ============================================================
   DUE STATI. L'ordine è quello dei pezzi nel disegno.
   ============================================================ */
const triangolo = (m: number): Parte => ({ x: -1.5 * A * su(m, 0, 200) + 1.2 * A * su(m, 200, 420) });
const onda = (m: number): Parte => ({ y: .9 * A * su(m, 230, 480) });
const alba = (m: number): Parte => ({ y: 2.6 * A * su(m, 0, 420) });
const FRECCIA: Pezzo = { r: { x: 9, y: -9, a: 0 }, a: {}, o: [10.7, 13.3], d: 235, k: 'entra', z: (m) => ({ g: vibra(235, 10, 130, 27)(m) }) };
export const STATI: Record<string, Pezzo[]> = {
  /* la freccia arriva, resta piantata, e il bersaglio rincula per il colpo */
  target: [{ a: { x: -1.3, y: 1.3, s: .855 }, pari: true, i: 225, d: 430, k: 'molla' }, { a: { x: -1.3, y: 1.3, s: .5, a: 0 }, pari: true, i: 225, d: 170, k: 'esce' }, { a: { x: -1.3, y: 1.3, s: 2 }, i: 225, d: 430, k: 'molla' },
    FRECCIA, FRECCIA],
  lista: [{ a: { w: .2 }, i: 200, d: 200, k: 'esce', z: (m) => ({ s: -.09 * A * su(m, 0, 220) + .05 * A * su(m, 330, 560) }) }, { r: { l: .63 }, a: { l: 1, b: 1.55 }, i: 160, d: 320, o: [10.8, 15.3], z: (m) => ({ s: .1 * A * su(m, 380, 640) }) }],
  dashboard: [{ z: saltino(0, 300) }, { z: saltino(70, 380) }, { z: saltino(140, 460) }, siRiempie([17.35, 6.5], 180, { z: saltino(70, 380) })],
  adesso: [{ z: colpo(.07, 160, 380) }, { z: triangolo }, siRiempie([11.6, 12], 150, { z: triangolo })],
  giornata: [...[0, 60, 120].map((da): Pezzo => ({ z: (m) => ({ x: -1.8 * A * su(m, da, 260 + da) }) })), {}, { z: (m) => ({ y: A * su(m, 240, 470) }) }, { r: { a: 0, sx: .1 }, a: {}, o: [10.5, 18], i: 120, d: 420, k: 'esce', z: (m) => ({ y: A * su(m, 240, 470) }) }],
  rituali: [{ z: alba }, {}, {}, {}, { a: { y: -.7 }, i: 300, d: 400, k: 'molla' }, { a: { x: -.6, y: -.6 }, i: 350, d: 400, k: 'molla' }, { a: { x: .6, y: -.6 }, i: 350, d: 400, k: 'molla' }, siRiempie([12, 17], 170, { z: alba })],
  inbox: [{ z: onda }, { z: onda }, { r: { y: -9, a: 0 }, a: { y: 5, a: 0 }, d: 330, k: 'entra', z: (m) => ({ a: fra(m, 0, 60) * (1 - fra(m, 270, 330)) }) }, { r: { a: 0, sy: .2 }, a: {}, o: [12, 20.5], i: 250, d: 420, k: 'esce', z: onda }],
  daFare: [{}, {}, { z: (m) => ({ x: 1.6 * A * su(m, 160, 400) }) }, {}, { r: { a: 0, s: .2 }, a: {}, o: [6.2, 6.5], d: 460, k: 'molla' }],
  refresh: [{ corsa: linea, d: GIRO }, { corsa: latoCorto, d: GIRO }, { corsa: testa(1), d: GIRO, o: [20.3, 6] }, { corsa: linea, d: GIRO }, { corsa: latoCorto, d: GIRO }, { corsa: testa(-1), d: GIRO, o: [3.7, 18] },
    { r: { a: 0, s: .5 }, a: {}, o: [18, 6], i: GIRO - 170, d: 260, k: 'esce' }, { r: { a: 0, s: .5 }, a: {}, o: [6, 18], i: GIRO - 170, d: 260, k: 'esce' }],
  riepilogo: [{}, { r: { l: .28 }, a: { l: .55, b: 1.5 }, d: 460, k: 'esce' }, { r: { l: .56 }, a: { l: 1, b: 1.5 }, i: 70, d: 460, k: 'esce' }, { r: { l: .42 }, a: { l: .78, b: 1.5 }, i: 140, d: 460, k: 'esce' }],
  scoperte: [{}, { a: { g: -45 }, d: 700, k: 'mollaL' }, { r: { a: 0 }, a: { g: -45 }, d: 700, k: 'mollaL' }],
  campana: [{ o: [12, 3], z: (m) => ({ g: 19 * A * Math.exp(-m / 330) * Math.sin(m / 57) * (1 - fra(m, 800, 1000)) }) }, { z: (m) => ({ x: -4 * A * Math.exp(-m / 340) * Math.sin((m - 60) / 57) * fra(m, 60, 90) * (1 - fra(m, 850, 1000)) }) },
    { r: { a: 0, x: 2.5 }, a: {}, i: 160, d: 420, k: 'molla' }, { r: { a: 0, x: -2.5 }, a: {}, i: 160, d: 420, k: 'molla' }],
  suoni: [{ o: [7.5, 12], z: (m) => ({ s: .08 * A * su(m, 120, 330) }) }, { a: { a: 0, s: .4 }, o: [18.7, 12], d: 160, k: 'esce' }, { a: { a: 0, s: .4 }, o: [18.7, 12], d: 160, k: 'esce' }, { r: { a: 0, x: -3 }, a: {}, i: 150, d: 380, k: 'molla' }, { r: { a: 0, x: -4 }, a: {}, i: 240, d: 380, k: 'molla' }],
  /* le altre linguette: stessa regola, una parte piccola che si riempie */
  flask: [{ o: [12, 21], z: (m) => ({ g: vibra(0, 7, 200, 60)(m) }) }, { o: [12, 21], z: (m) => ({ g: vibra(0, 7, 200, 60)(m) }) }, { o: [12, 21], z: (m) => ({ g: vibra(0, 7, 200, 60)(m) }) }, { r: { a: 0, sy: .2 }, a: {}, o: [12, 21], i: 120, d: 420, k: 'esce', z: (m) => ({ g: vibra(0, 7, 200, 60)(m) }) }],
  registro: [{ z: (m) => ({ y: 1.6 * A * su(m, 60, 330) }) }, { r: { a: 0, sy: .2 }, a: {}, o: [12, 3], i: 60, d: 380, k: 'esce', z: (m) => ({ y: 1.6 * A * su(m, 60, 330) }) }],
  unGiorno: [{ z: colpo(.05, 0, 420) }, { a: { b: 1.6 }, o: [12, 12], d: 300, k: 'esce', z: colpo(.12, 60, 460) }],
  unaSettimana: [{}, { z: (m) => ({ x: -1.2 * A * su(m, 0, 300) }) }, { z: (m) => ({ x: 1.2 * A * su(m, 0, 300) }) }, { r: { a: 0, sy: .2 }, a: {}, o: [12, 12], i: 90, d: 380, k: 'esce' }],
  unMese: [{}, { z: (m) => ({ x: -A * su(m, 0, 300) }) }, { z: (m) => ({ x: A * su(m, 0, 300) }) }, { z: (m) => ({ y: -A * su(m, 60, 360) }) }, { z: (m) => ({ y: A * su(m, 60, 360) }) }, alPosto([12, 12], 140)],
  unAnno: Array.from({ length: 12 }, (_, n): Pezzo => { const o: Perno = [[3.8, 9.3, 14.7, 20.2][n % 4] || 0, [5.5, 12, 18.5][Math.floor(n / 4)] || 0]; return { o, ...(n === 5 ? { a: { s: 1.5 }, i: 260, d: 420, k: 'molla' as const } : {}), z: (m) => ({ s: .5 * A * su(m, n * 22, 220 + n * 22) }) }; }),
  /* otto raggi a 45 gradi: partire da -45 non si vede */
  sun: [{}, ...Array.from({ length: 8 }, (): Pezzo => ({ z: (m) => ({ g: -45 * (1 - mollaL(fra(m, 0, 620))) }) })), siRiempie([12, 12], 120)],
  moon: [{ z: (m) => ({ g: vibra(0, 9, 220, 70)(m) }) }, { r: { a: 0 }, a: {}, i: 80, d: 260, k: 'esce', z: (m) => ({ g: vibra(0, 9, 220, 70)(m) }) }],
  automatico: [{}, { a: { s: 1.3 }, d: 520, k: 'mollaL', z: (m) => ({ g: m < 520 ? 360 * dolce(fra(m, 0, 520)) : 0 }) }],
  user: [{ z: saltino(0, 320) }, {}, siRiempie([12, 7.3], 120, { z: saltino(0, 320) })]
};

/* ============================================================
   UNA SCENA, e poi com'era. `T` numera i pezzi; i tempi sono in millisecondi.
   ============================================================ */
const VIA = 130;
/* LA RINCORSA: nessun pezzo salta. Se la scena comincia altrove, prima ci si va dal
   riposo, poi si aspetta il proprio turno. */
function T(p: number[], d: number, f: (t: number) => Parte, r = 0, o?: Perno): Traccia {
  const da = posa(f(0)), fermo = VOCI.every((k) => Math.abs(da[k] - RIPOSO[k]) < .001);
  if (fermo) return { p, d: d * D, r: r * D, f, o };
  const via = VIA * D, ini = Math.max(via, r * D), tot = ini + d * D;
  return { p, d: tot, r: 0, o, f: (t) => { const m = t * tot; return m < via ? fondi(RIPOSO, da, dolce(m / via)) : f(clamp((m - ini) / (d * D))); } };
}
const tutti = (n: number) => Array.from({ length: n }, (_, i) => i);
/* le famiglie: quasi ogni azione è una di queste */
const vai = (p: number[], x: number, y: number, r = 0) => T(p, 560, (t) => { const q = -.45 * su(t, 0, .3) + 1.5 * su(t, .25, .75); return { x: x * A * q, y: y * A * q }; }, r);
const disegna = (p: number[], d = 520, r = 0, da = .08) => T(p, d, (t) => ({ l: mix(da, 1, dolce(t)) }), r);
const dondola = (p: number[], o: Perno, g = 14, d = 900) => T(p, d, (t) => ({ g: g * A * smorza(t, 2.5, 3.2) }), 0, o);
const batte = (p: number[], o: Perno = [12, 12], q = .13, r = 0) => T(p, 520, (t) => ({ s: 1 - q * .7 * A * su(t, 0, .28) + q * A * su(t, .28, .66) }), r, o);
const spunta = (p: number[], o: Perno, r = 0) => T(p, 520, (t) => ({ s: mix(.45, 1, molla(t)), a: mix(.3, 1, fra(t, 0, .25)) }), r, o);
const gira = (p: number[], g: number, o?: Perno, d = 760) => T(p, d, (t) => ({ g: t < .2 ? -Math.sign(g) * 14 * A * Math.sin(Math.PI / 2 * fra(t, 0, .2)) : mix(-Math.sign(g) * 14 * A, g, mollaL(fra(t, .2, 1))) }), 0, o);
const salta = (p: number[], h = 2, r = 0) => T(p, 520, (t) => ({ y: .5 * A * su(t, 0, .2) - h * A * su(t, .18, .62) + .25 * h * A * su(t, .62, .9) }), r);
const scuote = (p: number[], x = 1.8) => T(p, 560, (t) => ({ x: x * A * smorza(t, 3.4, 3) }));
/* la punta arretra sulla sua linea e la ripercorre; `u` è dove sta. Nel disegno la linea
   comincia dalla punta, quindi si accorcia da `e` */
const ripercorre = (l: number, punta: number, w: Percorso, d = 760): Traccia[] => {
  const u = (t: number) => (t < .24 ? 1 - .5 * dolce(t / .24) : mix(.5, 1, dolce(fra(t, .24, 1)))), f = punto(w, 1), gf = versoIn(w, 1, 1.6);
  return [T([l], d, (t) => ({ e: 1 - u(t) })), T([punta], d, (t) => { const p = punto(w, u(t)); return { x: p.x - f.x, y: p.y - f.y, g: versoIn(w, u(t), 1.6) - gf }; }, 0, [f.x, f.y])];
};
/* da (9; 20,4) alla punta (4; 9) */
const INDIETRO = percorso('M9 20.4H14.7C17.85 20.4 20.4 17.85 20.4 14.7C20.4 11.55 17.85 9 14.7 9H4');

export const SCENE: Record<string, () => Traccia[]> = {
  ingranaggio: () => [gira([0, 1], 102.857, undefined, 900)],
  upload: () => [T([0, 1], 760, (t) => (t < .42 ? { y: 1.7 * A * Math.sin(Math.PI / 2 * fra(t, 0, .18)) - entra(fra(t, .18, .42)) * 10, a: 1 - fra(t, .3, .42) } : { y: 6.5 * (1 - molla(fra(t, .42, 1))), a: fra(t, .42, .6) })), T([2], 560, (t) => ({ y: 1.1 * A * su(t, 0, .32) - .5 * A * su(t, .32, .8) }))],
  download: () => [T([0, 1], 760, (t) => (t < .42 ? { y: -1.7 * A * Math.sin(Math.PI / 2 * fra(t, 0, .18)) + entra(fra(t, .18, .42)) * 7, a: 1 - fra(t, .3, .42) } : { y: -6.5 * (1 - molla(fra(t, .42, 1))), a: fra(t, .42, .6) })), T([2], 560, (t) => ({ y: 1.2 * A * su(t, .3, .75) }))],
  salta: () => [T([2], 560, (t) => ({ sy: 1 - .5 * A * su(t, .05, .6), y: .8 * A * su(t, .05, .6) }), 0, [12, 18.5]), T([0], 620, (t) => ({ l: mix(.12, 1, dolce(fra(t, 0, .75))) }), 40), T([1], 420, (t) => ({ s: mix(.2, 1, molla(t)), a: fra(t, 0, .3) }), 420, [20.9, 13.3])],
  trendUp: () => [disegna([0], 640, 0, .2), T([1], 460, (t) => ({ x: -4 * (1 - molla(t)), y: 4 * (1 - molla(t)), a: fra(t, 0, .3) }), 470)],
  heart: () => [T([0], 860, (t) => ({ s: 1 - .07 * A * su(t, 0, .16) + .17 * A * su(t, .14, .42) + .1 * A * su(t, .48, .82) }), 0, [12, 13])],
  trash: () => [T([0, 1], 860, (t) => { const q = t < .62 ? esce(fra(t, 0, .3)) - entra(fra(t, .42, .62)) : .2 * su(t, .62, .84); return { y: -2.9 * q, g: 18 * q }; }, 0, [20.3, 6.9]), T([2, 3], 420, (t) => ({ sy: 1 - .07 * A * su(t, 0, .6) }), 530, [12, 21])],
  book: () => [0, 1].map((i) => T([i + 3], 620, (t) => { const q = dolce(t); return { sx: Math.cos(Math.PI * q), y: -1.3 * A * Math.sin(Math.PI * q), a: t > 0 && t < 1 ? Math.min(1, fra(t, 0, .08), 1 - fra(t, .92, 1)) : 0 }; }, i * 170)),
  /* frecce: corrono sulla loro linea */
  annulla: () => ripercorre(1, 0, INDIETRO),
  riprova: () => { const u = (t: number) => .72 * (t < .24 ? dolce(t / .24) : 1 - dolce(fra(t, .24, 1))); return [T([1], 800, (t) => ({ e: u(t) })), T([0], 800, (t) => ({ g: -330.6 * u(t) }))]; },
  arrowRight: () => [vai([0, 1], 2, 0)], logout: () => [vai([1, 2], 2, 0)], chevronGiu: () => [vai([0], 0, 1.7)],
  rimanda: () => [vai([2, 3], 1.8, 0, 80), gira([1], 360)], calendarioCollegato: () => [vai([2, 3], -1.9, -1.9)], play: () => [vai([0], 2, 0)],
  /* linee che si disegnano */
  check: () => [disegna([0], 460), batte([0], [9.3, 17.7], .1, 300)], scelto: () => [disegna([1], 460), batte([0], [12, 12], .08, 260)], cloudCheck: () => [disegna([1], 460), batte([0], [12, 19], .07)], costanza: () => [disegna([3], 460), salta([1, 2], 1)],
  concluso: () => [dondola([0, 1, 2], [9.5, 21], 7), disegna([3], 460, 160)], cronometro: () => [disegna([0], 900)],
  quaderno: () => [disegna([3], 380, 0, .1), disegna([4], 380, 140, .1), vai([1, 2], -1, 0)], fonte: () => [disegna([2], 420, 0, .1), batte([1], [15.7, 6], .1)], bilancio: () => [salta([3], 1.2), disegna([1], 380, 80, .1), disegna([2], 380, 200, .1)],
  riflessioni: () => [batte([0], [5, 21], .07), disegna([1], 380, 80, .1), disegna([2], 380, 200, .1)], sparkles: () => [disegna([8], 380, 0, .1), disegna([9], 380, 140, .1)], imbuto: () => [0, 1, 2].map((i) => T([i], 520, (t) => ({ sx: mix(.35, 1, molla(t)) }), i * 80)),
  /* oggetti che dondolano da dove sono appesi, o appoggiati */
  ancora: () => [dondola([0, 1, 2, 3], [12, 3])], motivo: () => [dondola([0, 1], [16, 8])], landmark: () => [T([0], 560, (t) => ({ y: -1.5 * A * su(t, 0, .5) + .4 * A * su(t, .5, .8) }))], aiuto: () => [dondola([0], [12, 16.2], 10), salta([1], 1.5, 120)],
  campanaOff: () => [dondola([0, 1], [12, 3], 9), scuote([2], .8)], ritmo: () => [scuote([0, 1, 2, 3], 1.3)], cuffie: () => [salta([0, 1, 2], 1.5)], casa: () => [T([0], 520, (t) => ({ sy: 1 - .08 * A * su(t, 0, .3) + .06 * A * su(t, .3, .7) }), 0, [12, 21]), T([1], 620, (t) => ({ sx: 1 - .75 * su(t, .1, .8) }), 0, [9.3, 18])],
  briefcase: () => [salta([1], 1.3), batte([0, 2], [12, 21], .05)], confronto: () => [T([2], 1000, (t) => ({ g: 9 * A * smorza(t, 2, 3) }), 0, [12, 6.5]), T([3], 1000, (t) => ({ y: -1.3 * A * smorza(t, 2, 3) })), T([4], 1000, (t) => ({ y: 1.3 * A * smorza(t, 2, 3) }))],
  /* lancette e ruote */
  clock: () => [gira([1], 360, undefined, 900)], durata: () => [T([1, 2], 420, (t) => ({ y: 1.2 * su(t, 0, .5) })), gira([3], 360, [12, 13.9], 900)], scadenza: () => [gira([2], 360, [16, 16.2], 900)], solito: () => [T([1], 900, (t) => ({ g: -26 * A * smorza(t, 2, 3) }), 0, [12, 15])],
  attesa: () => [T(tutti(8), 900, (t) => ({ g: 180 * dolce(t) }))], sessione: () => [gira(tutti(4), 180, undefined, 900)], star: () => [gira([0], 72, [12, 12.6]), batte([0], [12, 12.6], .1)], plus: () => [gira([0, 1], 90)], x: () => [gira([0, 1], 90)],
  atom: () => [gira([0], 90, undefined, 900), batte([1])], globo: () => [T([1], 900, (t) => ({ sx: Math.cos(2 * Math.PI * dolce(t)) }))], movimento: () => [gira([0], 90, [11, 13]), spunta([1, 2], [19, 5], 180)],
  /* pezzi che si compongono */
  aree: () => [spunta([0], [12, 7.5]), spunta([1], [6.4, 17.6], 80), spunta([2], [17.4, 17.6], 160)], palette: () => [spunta([1], [8, 12.5]), spunta([2], [10.5, 8], 80), spunta([3], [15.5, 8.8], 160)], share: () => [spunta([0], [6, 12]), disegna([3, 4], 300, 120, .1), spunta([1], [17.8, 5.9], 220), spunta([2], [17.8, 18.1], 280)],
  altro: () => tutti(3).map((i) => salta([i], 1.8, i * 80)), altreOpzioni: () => tutti(3).map((i) => T([i], 520, (t) => ({ x: 1.5 * A * su(t, 0, .6) }), i * 80)), presa: () => tutti(6).map((i) => batte([i], [i % 2 ? 15.2 : 8.8, 5 + 7 * Math.floor(i / 2)], .3, Math.floor(i / 2) * 70)),
  batteria: () => [2, 3, 4].map((i, n) => T([i], 480, (t) => ({ sy: mix(.2, 1, molla(t)), a: mix(.3, 1, fra(t, 0, .3)) }), n * 90, [12, 13.7])), polso: () => [6, 7, 8].map((i, n) => batte([i], [[16.5, 7.5, 13.5][n] || 0, [5.5, 12, 18.5][n] || 0], .2, n * 80)),
  mirino: () => [T([0], 560, (t) => ({ x: 1.7 * A * su(t, 0, .7), y: 1.7 * A * su(t, 0, .7) })), T([1], 560, (t) => ({ x: -1.7 * A * su(t, 0, .7), y: 1.7 * A * su(t, 0, .7) })), T([2], 560, (t) => ({ x: -1.7 * A * su(t, 0, .7), y: -1.7 * A * su(t, 0, .7) })), T([3], 560, (t) => ({ x: 1.7 * A * su(t, 0, .7), y: -1.7 * A * su(t, 0, .7) })), batte([4], [12, 12], .16, 120)],
  smile: () => [T([1, 2], 620, (t) => ({ sy: 1 - .85 * su(t, .05, .4) }), 0, [12, 9.8]), T([3], 620, (t) => ({ sy: 1 + .3 * A * su(t, .3, .9) }), 0, [12, 13.9])],
  users: () => [salta([0], 1.3), salta([2], 1.3, 110)], dati: () => [T([0], 560, (t) => ({ y: -1.6 * A * su(t, 0, .55) })), T([2], 560, (t) => ({ y: 1.1 * A * su(t, .1, .7) }))], copy: () => [vai([0], 1.2, 1.2)], archivio: () => [T([0], 700, (t) => ({ y: -2.6 * A * (esce(fra(t, 0, .3)) - entra(fra(t, .4, .62))) })), batte([1, 2], [12, 21], .05, 420)],
  notaFissa: () => [spunta([3], [18.2, 5.8]), disegna([1], 380, 60, .1), disegna([2], 380, 180, .1)], nota: () => [gira([1, 2], 90, [17.3, 17.5]), disegna([3], 420, 0, .1)], terminale: () => [vai([1], 1.3, 0), T([2], 700, (t) => ({ a: t > .2 && t < .4 || t > .6 && t < .8 ? .15 : 1 }))],
  /* gesti piccoli, propri dell'oggetto */
  funziona: () => [T([0, 1], 620, (t) => ({ g: -13 * A * su(t, .1, .6), y: -1.2 * A * su(t, .1, .6) }), 0, [5.5, 21])], nonFunziona: () => [T([0], 620, (t) => ({ g: -13 * A * su(t, .1, .6), y: 1.2 * A * su(t, .1, .6) }), 0, [18.5, 3])],
  pause: () => [T([0], 480, (t) => ({ sy: 1 - .16 * A * su(t, 0, .7) }), 0, [7, 12]), T([1], 480, (t) => ({ sy: 1 - .16 * A * su(t, 0, .7) }), 70, [17, 12])], fineperiodo: () => [batte([0], [12, 12], .08), T([1], 520, (t) => ({ sx: 1 - .45 * su(t, 0, .6) }))], save: () => [T([0, 1, 2], 520, (t) => ({ y: 1.5 * A * su(t, 0, .4) - .5 * A * su(t, .4, .8) }))],
  pin: () => [T([0, 1, 2], 620, (t) => ({ y: -2.2 * A * su(t, 0, .45) + .9 * A * su(t, .45, .75) }))], lente: () => [T([0, 1], 760, (t) => ({ x: 1.9 * A * Math.sin(2 * Math.PI * dolce(t)), y: -1.3 * A * su(t, 0, 1) }))], flame: () => [T([0], 900, (t) => ({ sy: 1 + .13 * A * smorza(t, 2.5, 2.4), sx: 1 - .1 * A * smorza(t, 2.5, 2.4), g: 5 * A * smorza(t, 1.7, 2.6) }), 0, [12, 21])],
  coffee: () => [2, 3].map((i, n) => T([i], 760, (t) => ({ y: -2 * A * su(t, 0, .7), a: 1 - .75 * su(t, .2, .9) }), n * 110)), utensils: () => [T([0, 1], 620, (t) => ({ g: 9 * A * su(t, 0, .6) }), 0, [7.5, 21]), T([2], 620, (t) => ({ g: -9 * A * su(t, 0, .6) }), 0, [20.7, 21])], bed: () => [T([2], 620, (t) => ({ y: 1.4 * A * su(t, 0, .35) - .6 * A * su(t, .35, .7) }))],
  calendar: () => [salta([1, 2], 1.3), T([3], 560, (t) => ({ y: 1.3 * A * su(t, .1, .6) }))], tempospeso: () => [vai([1], 1.3, -1.3)], pomodoro: () => [T([0], 620, (t) => ({ sx: 1 + .08 * A * smorza(t, 1.8, 3), sy: 1 - .1 * A * smorza(t, 1.8, 3) }), 0, [12, 21]), dondola([1, 2], [12, 7.4], 12, 700)],
  cloudSpento: () => [T([0], 900, (t) => ({ x: 1.7 * A * smorza(t, 1.3, 2) }))],
  cloud: () => [T([0], 900, (t) => ({ x: 1.7 * A * smorza(t, 1.3, 2) }))], avviso: () => [scuote([0], .9), salta([1, 2], 1.3, 60)], soloQui: () => [T([0], 560, (t) => ({ sy: 1 - .35 * su(t, 0, .7) }), 0, [12, 15])], cervello: () => [T([0, 2], 620, (t) => ({ x: -1.2 * A * su(t, .05, .6) })), T([1, 3], 620, (t) => ({ x: 1.2 * A * su(t, .05, .6) }))],
  vibrazione: () => [scuote([0, 1], 1.3), T([2], 560, (t) => ({ x: -1.3 * A * su(t, .1, .8) })), T([3], 560, (t) => ({ x: 1.3 * A * su(t, .1, .8) }))], schermoPiccolo: () => [batte([0, 1])], schermoGrande: () => [batte([0, 1, 2], [12, 20.8], .07)],
  wallet: () => [T([1], 620, (t) => ({ y: -1.9 * A * su(t, 0, .6) })), batte([2], [16.5, 14], .25, 160)], lightbulb: () => [batte([0], [12, 17], .1), salta([1], -.5)], musica: () => [salta([0, 1, 2], 1.5)], shield: () => [batte([0], [12, 12], .1)],
  rocket: () => [vai([0], 1.9, -1.9)], pesi: () => [T([0], 700, (t) => ({ g: -14 * A * smorza(t, 1.5, 2.6), y: -1.5 * A * su(t, 0, .6) }))]
};

/* ============================================================
   IL MOTORE
   ============================================================ */
function curvaDi(p: Pezzo, ms: number): number { return CURVE[p.k || 'dolce'](fra(ms / D, p.i || 0, (p.i || 0) + (p.d || 1))); }
const riposoDi = (p: Pezzo): Posa => posa(p.corsa ? p.corsa(0) : p.r), accesoDi = (p: Pezzo): Posa => posa(p.corsa ? p.corsa(1) : p.a || (p.r ? {} : undefined));
export const posaFerma = (p: Pezzo, acceso: boolean): Posa => (acceso ? accesoDi(p) : riposoDi(p));
export const durataStato = (nome: string): number => Math.max(...(STATI[nome] || []).map((p) => (p.i || 0) + (p.d || 0)), nome === 'campana' ? 1000 : 640) * D;
/* la posa di un pezzo mentre si accende, a `ms`; `da` è quanto della corsa era già fatta */
export function mentreAccende(p: Pezzo, ms: number, da = 0): Posa {
  if (p.corsa) return posa(p.corsa(mix(da, 1, fra(ms / D, 0, p.d || 1))));
  const R = riposoDi(p), Z = accesoDi(p), q = curvaDi(p, ms), o = fondi(R, Z, q);
  o.a = mix(R.a, Z.a, clamp(q * 2.5));
  if (p.z) { const z = p.z(ms / D); for (const k of VOCI) o[k] += z[k] ?? 0; }
  return o;
}
type Tratti = { linea: boolean; apre: boolean; grossa: boolean };
function trattiDi(p: Pezzo): Tratti { const t = [riposoDi(p), accesoDi(p)]; return { linea: !!p.corsa && t.some((x) => x.l !== 1) || p.r?.l !== undefined || p.a?.l !== undefined, apre: p.a?.w !== undefined, grossa: p.a?.b !== undefined }; }
/* quali pezzi hanno bisogno della linea misurata da 0 a 1: lo chiede `disegna.ts` */
export function vuoleMisura(nome: string, i: number): boolean {
  const s = STATI[nome]; if (s) { const p = s[i]; if (!p) return false; const t = trattiDi(p); return t.linea || t.apre || !!p.corsa && p.corsa(.5).l !== undefined; }
  return (SCENE[nome]?.() || []).some((t) => t.p.includes(i) && [0, .3, .6].some((q) => { const o = posa(t.f(q)); return o.l !== 1 || o.e !== 0; }));
}
const n4 = (v: number) => Math.round(v * 1e4) / 1e4;
export function linee(o: Posa, w: boolean): { strokeDasharray: string; strokeDashoffset: string } {
  if (w) { const a = Math.max(0, o.w); return { strokeDasharray: n4(1 - a) + ' ' + n4(a), strokeDashoffset: String(n4(-a / 2)) }; }
  return { strokeDasharray: n4(Math.max(.001, o.l - o.e)) + ' 2', strokeDashoffset: String(n4(-o.e)) };
}
function fotogramma(o: Posa, sw: number, t: Tratti & { misura: boolean }, pari: boolean): Record<string, string> {
  const k: Record<string, string> = { transform: `translate(${n4(o.x)}px,${n4(o.y)}px) rotate(${n4(o.g)}deg) scale(${n4(o.s * o.sx)},${n4(o.s * o.sy)})`, opacity: String(n4(clamp(o.a))) };
  if (t.apre || t.misura) Object.assign(k, linee(o, t.apre));
  if (pari) k.strokeWidth = String(n4(sw / Math.max(.2, o.s))); else if (t.grossa) k.strokeWidth = String(n4(sw * Math.max(.5, o.b)));
  return k;
}
const PASSO = 14;
function anima(el: Element, dur: number, ritardo: number, f: (t: number) => Record<string, string>): Animation | null {
  if (typeof el.animate !== 'function') return null;
  const N = Math.max(2, Math.ceil(dur / PASSO));
  return el.animate(Array.from({ length: N + 1 }, (_, j) => f(j / N)), { duration: dur, delay: ritardo, fill: 'backwards' });
}
const pezzoDi = (svg: Element, i: number) => svg.querySelector<SVGElement>('[data-p="' + i + '"]');
const quieto = () => typeof window === 'undefined' || document.documentElement.getAttribute('data-effetti') === 'minimi' || (!!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

interface Vivo { acceso: boolean; an: Animation[]; leggi: () => Posa[]; corsa: () => number }
const VIVI = new WeakMap<Element, Vivo>();
const orologio = new WeakMap<Element, number>();
/* CAMBIA STATO. Si parte sempre dalla posa in cui ci si trova, anche a metà strada: niente salti.
   Accendersi è una scena; spegnersi dura 200 ms e basta, si guarda una cosa alla volta. */
export function statoIcona(svg: Element, acceso: boolean, subito = false): void {
  const nome = svg.getAttribute('data-n') || '', pp = STATI[nome]; if (!pp) return;
  const v = VIVI.get(svg), t0 = v ? v.leggi() : pp.map(riposoDi), q0 = v ? v.corsa() : 0;
  if (v) v.an.forEach((a) => { a.cancel(); });
  const dur = subito || quieto() ? 0 : acceso ? durataStato(nome) : 200, sw = Number(svg.getAttribute('stroke-width')) || 2;
  const f = (i: number, ms: number): Posa => {
    const p = pp[i] || {}; if (!dur || ms >= dur) return posaFerma(p, acceso);
    if (p.corsa) return acceso ? mentreAccende(p, ms, q0) : posa(p.corsa(q0 > 0 && q0 < 1 ? mix(q0, 1, esce(ms / dur)) : 1));
    const da = t0[i] || RIPOSO; return acceso ? fondi(da, mentreAccende(p, ms), clamp(ms / 110)) : fondi(da, riposoDi(p), esce(ms / dur));
  };
  const an: Animation[] = [];
  pp.forEach((p, i) => {
    const e = pezzoDi(svg, i); if (!e) return;
    const t = { ...trattiDi(p), misura: vuoleMisura(nome, i) }, o = p.o || [12, 12];
    e.style.transformOrigin = o[0] + 'px ' + o[1] + 'px'; Object.assign(e.style, fotogramma(posaFerma(p, acceso), sw, t, !!p.pari));
    if (dur) { const a = anima(e, dur, 0, (u) => fotogramma(f(i, u * dur), sw, t, !!p.pari)); if (a) an.push(a); }
  });
  const ora = () => { const a = an[0]; return a && a.playState !== 'finished' ? Number(a.currentTime) || 0 : dur; };
  VIVI.set(svg, { acceso, an, leggi: () => { const m = ora(); return pp.map((_, i) => f(i, m)); }, corsa: () => { const m = ora(), c = pp.find((p) => p.corsa); return !c || m >= dur ? 0 : acceso ? mix(q0, 1, fra(m / D, 0, c.d || 1)) : q0 > 0 && q0 < 1 ? mix(q0, 1, esce(m / dur)) : 0; } });
}
const INCORSO = new WeakMap<Element, Animation[]>();
/* UNA SCENA. Chi ha due stati ma qui fa da semplice pulsante si accende e poi torna a riposo. */
export function muoviIcona(svg: Element): void {
  const nome = svg.getAttribute('data-n') || ''; if (quieto()) return;
  if (STATI[nome]) {
    if (svg.hasAttribute('data-stato')) return;   /* lo comanda chi la mostra */
    statoIcona(svg, true); window.clearTimeout(orologio.get(svg)); orologio.set(svg, window.setTimeout(() => { statoIcona(svg, false); }, durataStato(nome) + 250)); return;
  }
  const scena = SCENE[nome]; if (!scena) return;
  (INCORSO.get(svg) || []).forEach((a) => { a.cancel(); });
  const sw = Number(svg.getAttribute('stroke-width')) || 2, an: Animation[] = [];
  for (const t of scena()) for (const i of t.p) {
    const e = pezzoDi(svg, i); if (!e) continue;
    const l = vuoleMisura(nome, i); e.style.transformOrigin = (t.o?.[0] ?? 12) + 'px ' + (t.o?.[1] ?? 12) + 'px';
    const a = anima(e, t.d, t.r, (u) => { const o = fotogramma(posa(t.f(u)), sw, { linea: l, apre: false, grossa: false, misura: l }, false); return o; }); if (a) an.push(a);
  }
  INCORSO.set(svg, an);
}
export const siMuove = (nome: string): boolean => !!STATI[nome] || !!SCENE[nome];

/* L'ASCOLTATORE. Uno per tutta l'app, sul tocco fatto e finito: con l'appoggio del dito le
   icone si sarebbero mosse anche scorrendo la pagina. `gesto` serve a chi viene montato
   subito dopo: una linguetta nuova si accende con la scena solo se l'hai appena toccata. */
let gesto = -1e9;
export const appenaToccato = (): boolean => performance.now() - gesto < 700;
export function avviaIcone(): void {
  document.addEventListener('click', (e) => {
    gesto = performance.now();
    const t = e.target instanceof Element ? e.target.closest('button, a, summary, label, [role="button"], .int-riga') : null, svg = t && t.querySelector('svg.ico[data-n]');
    if (svg) muoviIcona(svg);
  }, true);
}
/* chi era acceso un attimo fa, per nome: serve a spegnerlo con garbo anche se è stato rimontato */
const ERA = new Map<string, boolean>();
export function mostraStato(svg: Element, acceso: boolean): void {
  const nome = svg.getAttribute('data-n') || '', v = VIVI.get(svg); if (v && v.acceso === acceso) return;
  const prima = v ? v.acceso : ERA.get(nome) ?? acceso; ERA.set(nome, acceso);
  if (!v && prima && !acceso && appenaToccato()) statoIcona(svg, true, true);
  statoIcona(svg, acceso, !appenaToccato() || (!v && prima === acceso));
}
