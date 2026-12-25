/* IL GRAFICO DEL CHECK-IN IN RITUALI, com'era prima dei componenti: Rituali
   costruisce ancora la pagina a stringhe. Quando passa a React usa `PiuLinee`
   di Grafici.tsx, e questo file si toglie. */
import type { Giorno } from '../tipi/stato';
import { LM } from '../dati/dati';
import { presa } from '../tipi/presa';
import { fmtNum } from './Grafici';
import type { Serie } from './Grafici';
import { mostraSuggerimento, nascondiSuggerimento } from './suggerimento';

interface Opzioni { h?: number; min?: number; max?: number; label?: string }
const NS = 'http://www.w3.org/2000/svg';
const RIDOTTO = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* animazione draw-in delle linee (disattivata con reduced-motion) */
function drawIn(pathEl: SVGPathElement, dur?: number): void {
  if (RIDOTTO) return;
  try {
    const len = pathEl.getTotalLength();
    if (!len) return;
    pathEl.style.strokeDasharray = String(len);
    pathEl.style.strokeDashoffset = String(len);
    pathEl.getBoundingClientRect();
    pathEl.style.transition = 'stroke-dashoffset ' + (dur || 700) + 'ms cubic-bezier(.22,1,.36,1)';
    pathEl.style.strokeDashoffset = '0';
    setTimeout(function () { pathEl.style.strokeDasharray = 'none'; pathEl.style.transition = ''; }, (dur || 700) + 80);
  } catch (e) { /* path non ancora in DOM: nessuna animazione */ }
}

/* IL COSTRUTTORE DI UN NODO SVG. `Attributi` con valori numerici oltre che
   stringhe perché mezzo file scrive `{ r: 1.9, cx: X(i) }`, e obbligare a
   `String(...)` in duecento posti non avrebbe reso più chiaro niente.
   Il tipo di ritorno è generico sulla mappa dei tag: `el('path', ...)` torna
   un `SVGPathElement`, che è quello che serve a `drawIn`. */
type Attributi = Record<string, string | number>;
function el<K extends keyof SVGElementTagNameMap>(
  tag: K, attrs: Attributi, parent?: Element
): SVGElementTagNameMap[K] {
  const n = document.createElementNS(NS, tag) as SVGElementTagNameMap[K];
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(n);
  return n;
}

export function trend(container: HTMLElement, serie: Serie[], opzioni?: Opzioni): void {
  const opts: Opzioni = opzioni || {};
  container.innerHTML = '';
  const W = container.clientWidth || 640;
  const H = opts.h || 220;
  const m = { t: 12, r: 104, b: 24, l: 30 };
  const min = opts.min !== undefined ? opts.min : 0;
  const max = opts.max !== undefined ? opts.max : 5;

  const wrap = document.createElement('div');
  wrap.className = 'lm-chart';
  container.appendChild(wrap);

  /* legenda (identità mai affidata al solo colore) */
  if (serie.length >= 2) {
    const leg = document.createElement('div');
    leg.className = 'lm-legend';
    serie.forEach(function (s) {
      const it = document.createElement('span');
      it.className = 'lm-legend-item';
      it.innerHTML = '<span class="lm-swatch" style="background:' + s.colore + '"></span>' + s.nome;
      leg.appendChild(it);
    });
    wrap.appendChild(leg);
  }

  const svg = el('svg', { width: '100%', viewBox: '0 0 ' + W + ' ' + H, role: 'img' }, wrap);
  el('title', {}, svg).textContent = opts.label || 'Confronto tra serie nel tempo';

  const prima = serie[0];
  const giorni: Giorno[] = prima ? prima.punti.map(function (p) { return p.data; }) : [];
  function X(i: number) { return m.l + (W - m.l - m.r) * (giorni.length < 2 ? 0.5 : i / (giorni.length - 1)); }
  function Y(v: number) { return H - m.b - (H - m.t - m.b) * ((v - min) / (max - min || 1)); }

  /* griglia hairline + tick Y */
  const ticks = [1, 2, 3, 4, 5];
  ticks.forEach(function (tv) {
    el('line', { x1: m.l, x2: W - m.r, y1: Y(tv), y2: Y(tv), stroke: 'var(--griglia)', 'stroke-width': 1 }, svg);
    const t = el('text', { x: m.l - 8, y: Y(tv) + 4, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--inchiostro-muto)' }, svg);
    t.style.fontVariantNumeric = 'tabular-nums';
    t.textContent = String(tv);
  });
  /* tick X: primo, centrale, ultimo */
  [0, Math.floor((giorni.length - 1) / 2), giorni.length - 1].forEach(function (i) {
    const g = giorni[i];
    if (i < 0 || !g) return;
    const t = el('text', { x: X(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : (i === giorni.length - 1 ? 'end' : 'middle'), 'font-size': 11, fill: 'var(--inchiostro-muto)' }, svg);
    t.textContent = LM.fmtShort(g);
  });
  /* baseline */
  el('line', { x1: m.l, x2: W - m.r, y1: Y(min), y2: Y(min), stroke: 'var(--baseline)', 'stroke-width': 1 }, svg);

  const finali: { s: Serie; y: number }[] = [];
  serie.forEach(function (s) {
    let d = '', started = false;
    s.punti.forEach(function (p, i) {
      if (p.valore === null) { started = false; return; }
      d += (started ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(p.valore).toFixed(1);
      started = true;
    });
    /* l'ultimo punto misurato si CERCA, non si ricorda dentro al ciclo: vedi
       il commento nella sparkline qui sopra */
    const noti = s.punti
      .map(function (p, i) { return { i: i, v: p.valore }; })
      .filter(function (x): x is { i: number; v: number } { return x.v !== null; });
    const ultimo = noti.length ? presa(noti[noti.length - 1]) : null;
    if (d) drawIn(el('path', { d: d, fill: 'none', stroke: s.colore, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg), 800);
    if (ultimo) {
      el('circle', { cx: X(ultimo.i), cy: Y(ultimo.v), r: 3.5, fill: s.colore, stroke: 'var(--superficie-1)', 'stroke-width': 2 }, svg);
      finali.push({ s: s, y: Y(ultimo.v) });
    }
  });

  /* etichette dirette a fine linea, de-collise verticalmente:
     se più serie chiudono sullo stesso valore le etichette si
     distanziano di almeno 14px (testo in inchiostro, swatch a lato) */
  /* La distanza minima si applicava, ma poi ogni etichetta veniva riportata
     dentro il bordo alto UNA PER UNA (Math.max(m.t + 8, y)): due etichette
     spinte oltre il bordo finivano schiacciate sulla stessa riga e si
     leggevano sovrapposte («Focus» sopra «Umore»). Ora la sistemata è una
     sola per tutte: passata in avanti dal bordo alto, e se si sfonda quello
     basso passata all'indietro con lo stesso passo — che si stringe se le
     serie sono tante e il grafico è basso. */
  finali.sort(function (a, b) { return a.y - b.y; });
  const n = finali.length;
  if (n) {
    const alto = m.t + 8, basso = H - m.b - 4;
    let passo = 14;
    if (n > 1 && (n - 1) * passo > basso - alto) passo = Math.max(9, (basso - alto) / (n - 1));
    let k;
    for (k = 0; k < n; k++) {
      const qui = presa(finali[k]);
      const minimo = k === 0 ? alto : presa(finali[k - 1]).y + passo;
      if (qui.y < minimo) qui.y = minimo;
    }
    if (presa(finali[n - 1]).y > basso) {
      presa(finali[n - 1]).y = basso;
      for (k = n - 2; k >= 0; k--) {
        const qui = presa(finali[k]), dopo = presa(finali[k + 1]);
        if (qui.y > dopo.y - passo) qui.y = dopo.y - passo;
      }
      if (presa(finali[0]).y < alto) for (k = 0; k < n; k++) presa(finali[k]).y = alto + k * passo;
    }
  }
  finali.forEach(function (f) {
    el('circle', { cx: W - m.r + 4, cy: f.y, r: 3, fill: f.s.colore }, svg);
    const lbl = el('text', { x: W - m.r + 10, y: f.y + 4, 'font-size': 11, fill: 'var(--inchiostro-2)' }, svg);
    lbl.textContent = f.s.nome;
  });

  /* crosshair + tooltip */
  const cross = el('line', { x1: 0, x2: 0, y1: m.t, y2: H - m.b, stroke: 'var(--baseline)', 'stroke-width': 1, 'stroke-dasharray': '2 3', visibility: 'hidden' }, svg);
  const hover = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
  hover.addEventListener('mousemove', function (ev) {
    const r = svg.getBoundingClientRect();
    const fx = (ev.clientX - r.left) / r.width * W;
    let best = 0, bd = 1e9;
    giorni.forEach(function (_, i) {
      const dd = Math.abs(X(i) - fx);
      if (dd < bd) { bd = dd; best = i; }
    });
    cross.setAttribute('x1', String(X(best)));
    cross.setAttribute('x2', String(X(best)));
    cross.setAttribute('visibility', 'visible');
    const g = giorni[best];
    mostraSuggerimento(g ? LM.fmtShort(g) : '—', serie.map(function (q) {
      const p = q.punti[best];
      return { colore: q.colore, testo: q.nome + ': ', forte: fmtNum(p ? p.valore : null) };
    }), ev.clientX, ev.clientY);
  });
  hover.addEventListener('mouseleave', function () { cross.setAttribute('visibility', 'hidden'); nascondiSuggerimento(); });
}

