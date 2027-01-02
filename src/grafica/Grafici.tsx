/* I GRAFICI — SVG scritti a mano, senza librerie.

   Regole applicate: una sola scala Y per grafico, linee da 2px, punte
   arrotondate ancorate alla base, griglia sottile e arretrata, testo coi colori
   dell'inchiostro (mai col colore della serie), legenda quando le serie sono due
   o più, valore al passaggio del mouse.

   LA LARGHEZZA SI MISURA. Un SVG che si allunga da solo allunga anche i
   caratteri: il disegno si fa sulla larghezza vera del contenitore, letta prima
   che il browser dipinga (`usaLarghezza`), quindi non si vede nessun salto. */
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode, RefObject } from 'react';
import type { Giorno } from '../tipi/stato';
import { LM } from '../dati/dati';
import { presa } from '../tipi/presa';
import { mostraSuggerimento, nascondiSuggerimento } from './suggerimento';

/* UN PUNTO PUÒ NON AVERE UN VALORE, e `null` non è un buco: vuol dire «quel
   giorno non hai misurato», che è diverso da zero. */
export interface Punto { data: Giorno; valore: number | null }
export interface Serie { nome: string; colore: string; punti: Punto[] }
/* una barra orizzontale: l'etichetta si vede SEMPRE, non solo al passaggio
   del mouse — è la cosa che rimedia ai colori sotto il 3:1 su fondo chiaro */
export interface Voce { nome: string; valore: number; colore: string; icona?: ReactNode }
/* il punto di un esperimento sa anche in che fase sta: prima o dopo */
export interface PuntoProva extends Punto { fase: 'A' | 'B' }
export interface Fase { n: number; media: number | null; sd: number | null }
export interface EsitoProva { punti: PuntoProva[]; baseline: Fase; intervento: Fase; effetto: number | null }

export function fmtNum(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return (Math.round(v * 10) / 10).toLocaleString('it-IT');
}

const RIDOTTO = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function usaLarghezza(ripiego: number): [RefObject<HTMLDivElement | null>, number] {
  const rif = useRef<HTMLDivElement>(null);
  const [w, metti] = useState(0);
  useLayoutEffect(() => { metti((rif.current && rif.current.clientWidth) || ripiego); });
  /* e quando cambia dopo: il telefono ruotato, la finestra allargata, e nell'app la prima impaginazione,
     che arriva un momento più tardi */
  useLayoutEffect(() => {
    const e = rif.current; if (!e) return undefined;
    const o = new ResizeObserver(() => { if (e.clientWidth) metti(e.clientWidth); });
    o.observe(e); return () => { o.disconnect(); };
  }, []);
  return [rif, w];
}

/* la linea si disegna da sinistra a destra, una volta per ogni forma nuova: un
   ridisegno che dice le stesse cose non la fa ripartire */
function Linea({ d, colore, dura }: { d: string; colore: string; dura: number }) {
  const rif = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const p = rif.current;
    if (RIDOTTO || !p) return undefined;
    const lunga = p.getTotalLength();
    if (!lunga) return undefined;
    p.style.strokeDasharray = String(lunga);
    p.style.strokeDashoffset = String(lunga);
    p.getBoundingClientRect();
    p.style.transition = 'stroke-dashoffset ' + dura + 'ms cubic-bezier(.22,1,.36,1)';
    p.style.strokeDashoffset = '0';
    const t = setTimeout(() => { p.style.strokeDasharray = 'none'; p.style.transition = ''; }, dura + 80);
    return () => { clearTimeout(t); };
  }, [d, dura]);
  return <path ref={rif} d={d} fill="none" stroke={colore} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
}

/* `var(--nome)` → il colore che quel nome vale adesso, nel tema di adesso.
   Serve dove un `var()` non arriva (le fermate di un gradiente); dove arriva —
   un tratto, un fondo — si lascia il nome, che segue il tema da sé. */
function valoreVero(colore: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(colore.trim());
  if (!m || !m[1]) return colore;
  return getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || 'currentColor';
}

/* da quale punto della scala è partito il mouse, nelle misure del disegno */
function doveX(e: MouseEvent<SVGElement>, W: number): number {
  const svg = presa(e.currentTarget.ownerSVGElement), r = svg.getBoundingClientRect();
  return (e.clientX - r.left) / r.width * W;
}

/* ---------- LINEA PICCOLA, dentro una scheda ----------
   La scala Y la dichiara chi chiama, così le schede della stessa misura si
   confrontano. Collega i giorni misurati saltando quelli senza misura; i
   pallini dicono dove la misura c'è davvero. */
export function LineaPiccola({ id, punti, min, max, colore, titolo, unita, h = 44, minimo = 0 }: {
  id: string; punti: Punto[]; min: number; max: number; colore: string; titolo: string;
  unita?: string; h?: number; minimo?: number;
}) {
  const [rif, W] = usaLarghezza(220);
  const gid = 'sg' + useId();
  const pad = 3;
  const X = (i: number) => pad + (W - 2 * pad) * (punti.length < 2 ? 0.5 : i / (punti.length - 1));
  const Y = (v: number) => h - pad - (h - 2 * pad) * ((v - min) / (max - min || 1));
  const noti = punti.flatMap((p, i) => (p.valore === null ? [] : [{ i, v: p.valore }]));
  const via = noti.map((n) => X(n.i).toFixed(1) + ',' + Y(n.v).toFixed(1));
  const primo = noti[0], ultimo = noti[noti.length - 1];
  const muovi = (e: MouseEvent<SVGElement>) => {
    const fx = doveX(e, W);
    const vicino = punti.reduce<{ p: Punto; i: number } | null>((m, p, i) => (p.valore === null ? m
      : (m === null || Math.abs(X(i) - fx) < Math.abs(X(m.i) - fx)) ? { p, i } : m), null);
    if (vicino) mostraSuggerimento(LM.fmtShort(vicino.p.data), ' · ' + fmtNum(vicino.p.valore) + (unita ? ' ' + unita : ''), e.clientX, e.clientY);
  };
  return (
    <div id={id} ref={rif}>
      {W && punti.length >= minimo ? (
        <svg width="100%" height={h} viewBox={'0 0 ' + W + ' ' + h} aria-hidden="false" role="img">
          <title>{titolo}</title>
          {primo && ultimo ? <>
            <defs>
              <linearGradient id={gid} x1={0} y1={0} x2={0} y2={1}>
                <stop offset="0" stopOpacity=".16" stopColor={valoreVero(colore)} />
                <stop offset="1" stopOpacity="0" stopColor={valoreVero(colore)} />
              </linearGradient>
            </defs>
            {noti.length > 1 ? <path stroke="none" fill={'url(#' + gid + ')'}
              d={'M' + X(primo.i).toFixed(1) + ',' + (h - pad) + via.map((v) => 'L' + v).join('') + 'L' + X(ultimo.i).toFixed(1) + ',' + (h - pad) + 'Z'} /> : null}
            <Linea d={'M' + via.join('L')} colore={colore} dura={700} />
            {noti.map((n) => <circle key={n.i} cx={X(n.i)} cy={Y(n.v)} r={1.9} fill={colore} />)}
            <circle cx={X(ultimo.i)} cy={Y(ultimo.v)} r={6.5} fill={colore} opacity=".16" />
            <circle cx={X(ultimo.i)} cy={Y(ultimo.v)} r={3} fill={colore} stroke="var(--superficie-1)" strokeWidth={2} />
          </> : null}
          <rect x={0} y={0} width={W} height={h} fill="transparent" onMouseMove={muovi} onMouseLeave={nascondiSuggerimento} />
        </svg>
      ) : null}
    </div>
  );
}

const Quadratino = ({ colore }: { colore: string }) => <span className="lm-swatch" style={{ background: colore }} />;

/* le righe della griglia coi numeri a sinistra: le stesse per due grafici */
function Griglia({ valori, x1, x2, Y }: { valori: number[]; x1: number; x2: number; Y: (v: number) => number }) {
  return <>{valori.map((v, i) => [
    <line key={'l' + i} x1={x1} x2={x2} y1={Y(v)} y2={Y(v)} stroke="var(--griglia)" strokeWidth={1} />,
    <text key={'t' + i} x={x1 - 8} y={Y(v) + 4} textAnchor="end" fontSize={11} fill="var(--inchiostro-muto)" style={{ fontVariantNumeric: 'tabular-nums' }}>{v}</text>
  ])}</>;
}

/* DOVE VANNO LE ETICHETTE A FINE LINEA. Se due serie chiudono sullo stesso
   valore le scritte si distanziano di almeno 14px. Una passata sola per tutte:
   in avanti dal bordo alto e, se si sfonda quello basso, all'indietro con lo
   stesso passo — che si stringe se le serie sono tante e il grafico è basso.
   (Riportandole dentro una per una finivano schiacciate sulla stessa riga.) */
function distanzia(y: number[], alto: number, basso: number): number[] {
  const n = y.length, o = y.slice();
  const passo = n > 1 && (n - 1) * 14 > basso - alto ? Math.max(9, (basso - alto) / (n - 1)) : 14;
  for (let k = 0; k < n; k++) o[k] = Math.max(presa(o[k]), k === 0 ? alto : presa(o[k - 1]) + passo);
  if (n && presa(o[n - 1]) > basso) {
    o[n - 1] = basso;
    for (let k = n - 2; k >= 0; k--) o[k] = Math.min(presa(o[k]), presa(o[k + 1]) - passo);
    if (presa(o[0]) < alto) for (let k = 0; k < n; k++) o[k] = alto + k * passo;
  }
  return o;
}

/* ---------- PIÙ LINEE CON GLI ASSI ---------- */
export function PiuLinee({ id, serie, titolo, min, max, h = 220 }: {
  id: string; serie: Serie[]; titolo: string; min: number; max: number; h?: number;
}) {
  const [rif, W] = usaLarghezza(640);
  const [sopra, mettiSopra] = useState<number | null>(null);
  const m = { t: 12, r: 104, b: 24, l: 30 };
  const giorni = serie[0] ? serie[0].punti.map((p) => p.data) : [];
  const X = (i: number) => m.l + (W - m.l - m.r) * (giorni.length < 2 ? 0.5 : i / (giorni.length - 1));
  const Y = (v: number) => h - m.b - (h - m.t - m.b) * ((v - min) / (max - min || 1));
  const linee = serie.map((s) => {
    let d = '', aperta = false;
    s.punti.forEach((p, i) => {
      if (p.valore === null) { aperta = false; return; }
      d += (aperta ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(p.valore).toFixed(1);
      aperta = true;
    });
    const noti = s.punti.flatMap((p, i) => (p.valore === null ? [] : [{ i, v: p.valore }]));
    return { s, d, ultimo: noti[noti.length - 1] };
  });
  const finali = linee.flatMap((l) => (l.ultimo ? [{ s: l.s, y: Y(l.ultimo.v) }] : [])).sort((a, b) => a.y - b.y);
  const dove = distanzia(finali.map((f) => f.y), m.t + 8, h - m.b - 4);
  const muovi = (e: MouseEvent<SVGElement>) => {
    const fx = doveX(e, W);
    let best = 0;
    giorni.forEach((_, i) => { if (Math.abs(X(i) - fx) < Math.abs(X(best) - fx)) best = i; });
    mettiSopra(best);
    const g = giorni[best];
    mostraSuggerimento(g ? LM.fmtShort(g) : '—', serie.map((s) => {
      const p = s.punti[best];
      return { colore: s.colore, testo: s.nome + ': ', forte: fmtNum(p ? p.valore : null) };
    }), e.clientX, e.clientY);
  };
  /* primo, centrale, ultimo */
  const tacche = [0, Math.floor((giorni.length - 1) / 2), giorni.length - 1].filter((i) => i >= 0 && giorni[i]);
  const xs = sopra === null ? 0 : X(sopra);
  return (
    <div id={id} ref={rif}>
      {W ? (
        <div>
          {serie.length >= 2 ? <div className="lm-legend">
            {serie.map((s) => <span className="lm-legend-item" key={s.nome}><Quadratino colore={s.colore} />{s.nome}</span>)}
          </div> : null}
          <svg width="100%" viewBox={'0 0 ' + W + ' ' + h} role="img">
            <title>{titolo}</title>
            <Griglia valori={[1, 2, 3, 4, 5]} x1={m.l} x2={W - m.r} Y={Y} />
            {tacche.map((i, k) => <text key={k} x={X(i)} y={h - 6} fontSize={11} fill="var(--inchiostro-muto)"
              textAnchor={i === 0 ? 'start' : i === giorni.length - 1 ? 'end' : 'middle'}>{LM.fmtShort(presa(giorni[i]))}</text>)}
            <line x1={m.l} x2={W - m.r} y1={Y(min)} y2={Y(min)} stroke="var(--baseline)" strokeWidth={1} />
            {linee.map((l) => [
              l.d ? <Linea key={l.s.nome} d={l.d} colore={l.s.colore} dura={800} /> : null,
              l.ultimo ? <circle key={l.s.nome + '.'} cx={X(l.ultimo.i)} cy={Y(l.ultimo.v)} r={3.5} fill={l.s.colore} stroke="var(--superficie-1)" strokeWidth={2} /> : null
            ])}
            {finali.map((f, k) => [
              <circle key={f.s.nome} cx={W - m.r + 4} cy={dove[k]} r={3} fill={f.s.colore} />,
              <text key={f.s.nome + '.'} x={W - m.r + 10} y={presa(dove[k]) + 4} fontSize={11} fill="var(--inchiostro-2)">{f.s.nome}</text>
            ])}
            <line x1={xs} x2={xs} y1={m.t} y2={h - m.b} stroke="var(--baseline)" strokeWidth={1} strokeDasharray="2 3" visibility={sopra === null ? 'hidden' : 'visible'} />
            <rect x={m.l} y={m.t} width={W - m.l - m.r} height={h - m.t - m.b} fill="transparent"
              onMouseMove={muovi} onMouseLeave={() => { mettiSopra(null); nascondiSuggerimento(); }} />
          </svg>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- BARRE ORIZZONTALI ---------- */
export function Barre({ id, voci, unita }: { id: string; voci: Voce[]; unita: string }) {
  const max = Math.max(1, ...voci.map((v) => v.valore));
  return (
    <div id={id}>
      <div className="lm-hbar">
        {voci.map((v) => (
          <div className="lm-hbar-row" key={v.nome} onMouseLeave={nascondiSuggerimento}
            onMouseMove={(e) => mostraSuggerimento(v.nome, ' · ' + fmtNum(v.valore) + ' ' + unita, e.clientX, e.clientY)}>
            <span className="lm-hbar-label" style={{ '--c-riga': v.colore }}>{v.icona ? <>{v.icona} </> : null}{v.nome}</span>
            {/* zero è una pista vuota: la barra ha una larghezza minima, e
                «0 min» mostrava comunque un pezzetto di colore */}
            <span className="lm-hbar-track">{v.valore > 0 ? <span className="lm-hbar-fill" style={{ width: (v.valore / max * 100).toFixed(1) + '%', background: v.colore }} /> : null}</span>
            <span className="lm-hbar-val">{fmtNum(v.valore)}<small> {unita}</small></span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- LA COSTANZA, un quadratino al giorno ----------
   LA RAMPA È D'ORO, e sta in token.css (`--rampa-1…4`, per tema). Conta i punti
   di ogni giorno, cioè la ricompensa, e l'oro è il colore della ricompensa. */
const RAMPA = ['var(--rampa-1)', 'var(--rampa-2)', 'var(--rampa-3)', 'var(--rampa-4)'];
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

export function Costanza({ giorni }: { giorni: Punto[] }) {
  const mappa = useRef<HTMLDivElement>(null);
  const primo = giorni[0], fine = giorni[giorni.length - 1];
  const max = Math.max(1, ...giorni.map((g) => g.valore || 0));
  /* la prima colonna comincia di lunedì */
  const salta = primo ? (new Date(primo.data + 'T12:00:00').getDay() + 6) % 7 : 0;
  const colonne = Math.ceil((salta + giorni.length) / 7);
  /* I MESI SOTTO: senza, una macchia d'oro non dice quando. Il nome sta sulla
     colonna in cui il mese comincia, e se non ci sta prima del successivo si
     salta. */
  const inizi: { col: number; m: number }[] = [];
  for (let col = 0; col < colonne; col++) {
    const g = giorni[Math.max(0, col * 7 - salta)];
    if (!g) continue;
    const m = +g.data.slice(5, 7) - 1, u = inizi[inizi.length - 1];
    if (!u || u.m !== m) inizi.push({ col, m });
  }
  /* SI PARTE DA OGGI, non da gennaio: se la mappa è più larga dello schermo si
     porta in vista l'ultimo giorno che non è nel futuro, contro il bordo
     destro. Senza, si aprivano i mesi più vecchi e sembrava vuota. */
  useLayoutEffect(() => {
    const w = mappa.current, oggi = LM.todayKey();
    if (!w || w.scrollWidth <= w.clientWidth + 1) return;
    const cella = w.children[salta + giorni.filter((g) => g.data <= oggi).length - 1];
    if (cella) w.scrollLeft = Math.max(0, cella.getBoundingClientRect().right - w.getBoundingClientRect().left + w.scrollLeft - w.clientWidth + 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primo && primo.data, fine && fine.data]);
  return <>
    <div className="lm-heatmap" role="img" ref={mappa} style={{ '--colonne': colonne }}
      aria-label={giorni.filter((g) => (g.valore || 0) > 0).length + ' giorni attivi su ' + giorni.length}>
      {Array.from({ length: salta }, (_, i) => <span className="lm-cell lm-cell-vuota" key={'v' + i} />)}
      {giorni.map((g, i) => {
        const quanto = g.valore || 0, bin = quanto <= 0 ? -1 : Math.min(3, Math.floor(quanto / max * 4));
        return <span className="lm-cell" key={g.data} data-bin={bin} onMouseLeave={nascondiSuggerimento}
          style={{ '--i': i, ...(bin >= 0 ? { background: RAMPA[bin] } : {}) }}
          onMouseMove={(e) => mostraSuggerimento(LM.weekdayShort(g.data) + ' ' + LM.fmtShort(g.data), ' · ' + quanto + ' punti', e.clientX, e.clientY)} />;
      })}
    </div>
    <div className="lm-mesi" aria-hidden="true" style={{ '--colonne': colonne }}>
      {inizi.map((x, i) => {
        const dopo = inizi[i + 1] ? presa(inizi[i + 1]).col : colonne;
        return dopo - x.col < 2 ? null : <span key={x.col} style={{ gridColumn: (x.col + 1) + ' / ' + (dopo + 1) }}>{MESI[x.m]}</span>;
      })}
    </div>
    <div className="lm-heatmap-legend">
      <span>meno</span><span className="lm-cell" data-bin="-1" />
      {RAMPA.map((c) => <span className="lm-cell" key={c} style={{ background: c }} />)}
      <span>più</span>
    </div>
  </>;
}

/* ---------- UN ESPERIMENTO: prima e dopo ----------
   Punti e media di ogni fase. La differenza la portano insieme colore, fascia
   ed etichette, non il colore da solo. */
export function PrimaEDopo({ id, esito, titolo, min, max, tacche, h = 200 }: {
  id: string; esito: EsitoProva; titolo: string; min: number; max?: number | undefined; tacche?: number[] | undefined; h?: number;
}) {
  const [rif, W] = usaLarghezza(640);
  const punti = esito.punti, m = { t: 26, r: 14, b: 24, l: 30 };
  const alto = max !== undefined ? max : tetto(Math.max(1, ...punti.map((p) => p.valore || 0)) * 1.1);
  const X = (i: number) => m.l + (W - m.l - m.r) * (punti.length < 2 ? 0.5 : i / (punti.length - 1));
  const Y = (v: number) => h - m.b - (h - m.t - m.b) * ((v - min) / (alto - min || 1));
  const primoB = punti.findIndex((p) => p.fase === 'B');
  const colA = 'var(--inchiostro-muto)', colB = 'var(--dato-2)';
  const media = (fase: 'A' | 'B', v: number | null, colore: string) => {
    const idx = punti.flatMap((p, i) => (p.fase === fase ? [i] : []));
    if (v === null || !idx.length) return null;
    const da = X(presa(idx[0])), a = X(presa(idx[idx.length - 1]));
    return <>
      <line x1={da} x2={a} y1={Y(v)} y2={Y(v)} stroke={colore} strokeWidth={2.5} strokeDasharray="6 4" strokeLinecap="round" />
      {/* un alone del colore della scheda: i punti passavano in mezzo alle
          lettere e «media 4,3» si leggeva a metà */}
      <text x={a} y={Y(v) - 7} textAnchor="end" fontSize={11} fontWeight={700} fill="var(--inchiostro-1)"
        style={{ fontVariantNumeric: 'tabular-nums', paintOrder: 'stroke', stroke: 'var(--superficie-1)', strokeWidth: '5px', strokeLinejoin: 'round' }}>{'media ' + fmtNum(v)}</text>
    </>;
  };
  return (
    <div id={id} ref={rif}>
      {W ? (
        <svg width="100%" viewBox={'0 0 ' + W + ' ' + h} role="img">
          <title>{titolo}</title>
          {primoB > 0 ? <>
            <rect x={X(primoB)} y={m.t} width={W - m.r - X(primoB)} height={h - m.t - m.b} fill="var(--superficie-2)" />
            <text x={X(primoB) + 6} y={m.t - 8} fontSize={11} fill="var(--inchiostro-2)" fontWeight={600}>Dopo</text>
            <text x={m.l} y={m.t - 8} fontSize={11} fill="var(--inchiostro-muto)" fontWeight={600}>Prima</text>
          </> : null}
          <Griglia valori={tacche || [Math.round(min), Math.round((min + alto) / 2), Math.round(alto)]} x1={m.l} x2={W - m.r} Y={Y} />
          {punti.map((p, i) => (p.valore === null ? null
            : <circle key={i} cx={X(i)} cy={Y(p.valore)} r={3.5} fill={p.fase === 'B' ? colB : colA} stroke="var(--superficie-1)" strokeWidth={2} onMouseLeave={nascondiSuggerimento}
              onMouseMove={(e) => mostraSuggerimento(LM.fmtShort(p.data), ' · ' + (p.fase === 'B' ? 'dopo la modifica' : 'prima') + ' · ' + fmtNum(p.valore), e.clientX, e.clientY)} />))}
          {media('A', esito.baseline.media, colA)}
          {media('B', esito.intervento.media, colB)}
          <line x1={m.l} x2={W - m.r} y1={Y(min)} y2={Y(min)} stroke="var(--baseline)" strokeWidth={1} />
        </svg>
      ) : null}
    </div>
  );
}

/* arrotonda verso l'alto a 1/2/5 × 10^k, per assi leggibili */
function tetto(v: number): number {
  if (v <= 0) return 1;
  const k = Math.pow(10, Math.floor(Math.log10(v))), f = v / k;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * k;
}
