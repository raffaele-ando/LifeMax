/* GRAFICI NATIVI CON react-native-svg — una scala Y, colori token Kubo,
   legenda chiara da 2 serie in su. */
import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Rect } from 'react-native-svg';
import type { Area, Giorno } from '../core/tipi/stato';
import { F, P, S, coloreDiArea } from './tema';
import type { Tema } from './tema';

export function AnelloProgresso({
  dim,
  spessore,
  progresso,
  colore,
  traccia,
  children,
}: {
  dim: number;
  spessore: number;
  progresso: number;
  colore: string;
  traccia: string;
  children?: React.ReactNode;
}) {
  const r = (dim - spessore) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(1, Math.max(0, progresso));
  const offset = c * (1 - clamped);
  return (
    <View style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={dim} height={dim} style={{ position: 'absolute' }}>
        <Circle cx={dim / 2} cy={dim / 2} r={r} stroke={traccia} strokeWidth={spessore} fill="none" />
        <G rotation="-90" origin={`${dim / 2}, ${dim / 2}`}>
          <Circle
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            stroke={colore}
            strokeWidth={spessore}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={offset}
          />
        </G>
      </Svg>
      {children}
    </View>
  );
}

export function HeatmapCostanza({
  tema,
  celle,
}: {
  tema: Tema;
  celle: { data: string; livello: number }[];
}) {
  const cols = 12;
  const rows = 7;
  const step = 18;
  const size = 14;
  const w = cols * step;
  const h = rows * step;
  const ul = celle.slice(-(cols * rows));
  const coloreLivello = (lv: number) => {
    if (lv <= 0) return tema.superficie2;
    const idx = Math.min(3, Math.max(0, lv - 1));
    return tema.rampa[idx] ?? tema.oro;
  };
  return (
    <View style={{ gap: S.s2 }}>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        {ul.map((cell, i) => {
          const col = Math.floor(i / rows);
          const row = i % rows;
          return (
            <Rect
              key={cell.data}
              x={col * step}
              y={row * step}
              width={size}
              height={size}
              rx={4}
              fill={coloreLivello(cell.livello)}
            />
          );
        })}
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Meno</Text>
        <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: tema.superficie2 }} />
        {tema.rampa.map((col, idx) => (
          <View key={idx} style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: col }} />
        ))}
        <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Più</Text>
      </View>
    </View>
  );
}

export function LineaPiccola({
  tema,
  punti,
  min = 1,
  max = 5,
  colore,
}: {
  tema: Tema;
  punti: { data: string; valore: number | null }[];
  min?: number;
  max?: number;
  colore: string;
}) {
  const w = 160;
  const h = 42;
  const pad = 4;
  const n = punti.length;
  const validi = punti.filter((p) => p.valore !== null);
  if (validi.length < 2) {
    return (
      <View style={{ height: h, justifyContent: 'center' }}>
        <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Pochi dati</Text>
      </View>
    );
  }
  const toX = (i: number) => pad + (n <= 1 ? 0 : (i / (n - 1)) * (w - pad * 2));
  const toY = (v: number) => h - pad - ((v - min) / Math.max(1, max - min)) * (h - pad * 2);
  const pts = punti
    .map((p, i) => (typeof p.valore === 'number' ? `${toX(i)},${toY(p.valore)}` : null))
    .filter((s): s is string => !!s)
    .join(' ');
  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
      <Line x1={pad} y1={toY((min + max) / 2)} x2={w - pad} y2={toY((min + max) / 2)} stroke={tema.lineaDecor} strokeWidth={1} strokeDasharray="3 3" />
      <Polyline points={pts} fill="none" stroke={colore} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

export function GraficoCheckin({
  tema,
  punti,
}: {
  tema: Tema;
  punti: { data: string; energia: number | null; focus: number | null; umore: number | null }[];
}) {
  const w = 310;
  const h = 132;
  const padX = 14;
  const padY = 14;
  const validi = punti.filter((p) => p.energia !== null || p.focus !== null || p.umore !== null);
  if (validi.length < 2) {
    return (
      <Text style={{ fontSize: F.voce, color: tema.testo3 }}>
        Servono almeno due check-in per disegnare l’andamento.
      </Text>
    );
  }
  const n = punti.length;
  const toX = (i: number) => padX + (n <= 1 ? 0 : (i / (n - 1)) * (w - padX * 2));
  const toY = (v: number) => h - padY - ((v - 1) / 4) * (h - padY * 2);

  const serie = (key: 'energia' | 'focus' | 'umore'): string =>
    punti
      .map((p, i) => {
        const val = p[key];
        return typeof val === 'number' ? `${toX(i)},${toY(val)}` : null;
      })
      .filter((s): s is string => !!s)
      .join(' ');

  return (
    <View style={{ gap: S.s2 }}>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        {[1, 2, 3, 4, 5].map((lv) => (
          <Line key={lv} x1={padX} y1={toY(lv)} x2={w - padX} y2={toY(lv)} stroke={tema.lineaDecor} strokeWidth={1} />
        ))}
        <Polyline points={serie('energia')} fill="none" stroke={tema.dato1} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <Polyline points={serie('focus')} fill="none" stroke={tema.dato2} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <Polyline points={serie('umore')} fill="none" stroke={tema.dato3} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
      <View style={{ flexDirection: 'row', gap: S.s4, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 3, borderRadius: 2, backgroundColor: tema.dato1 }} />
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Energia</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 3, borderRadius: 2, backgroundColor: tema.dato2 }} />
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Concentrazione</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 3, borderRadius: 2, backgroundColor: tema.dato3 }} />
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Umore</Text>
        </View>
      </View>
    </View>
  );
}

export function GraficoEsperimento({
  tema,
  punti,
}: {
  tema: Tema;
  punti: { data: Giorno; valore: number | null; fase: 'A' | 'B' }[];
}) {
  const validi = punti.filter((p) => p.valore !== null).map((p) => p.valore as number);
  if (validi.length < 2) {
    return (
      <Text style={{ fontSize: F.nota, color: tema.testo3 }}>
        Raccogli più misure per vedere il confronto tra le due fasi.
      </Text>
    );
  }
  const w = 310;
  const h = 104;
  const pad = 12;
  const min = Math.min(...validi);
  const max = Math.max(...validi, min + 1);
  const n = punti.length;
  const toX = (i: number) => pad + (n <= 1 ? 0 : (i / (n - 1)) * (w - pad * 2));
  const toY = (v: number) => h - pad - ((v - min) / (max - min)) * (h - pad * 2);
  const splitIdx = punti.findIndex((p) => p.fase === 'B');
  const splitX = splitIdx > 0 ? (toX(splitIdx - 1) + toX(splitIdx)) / 2 : -1;

  return (
    <View style={{ gap: 6 }}>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        <Line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke={tema.lineaDecor} strokeWidth={1} />
        {splitX > 0 ? (
          <Line x1={splitX} y1={pad} x2={splitX} y2={h - pad} stroke={tema.azioneLinea} strokeWidth={1.5} strokeDasharray="4 3" />
        ) : null}
        {punti.map((p, i) =>
          p.valore !== null ? (
            <Circle
              key={p.data}
              cx={toX(i)}
              cy={toY(p.valore)}
              r={4}
              fill={p.fase === 'B' ? tema.azione : tema.testo3}
            />
          ) : null,
        )}
      </Svg>
      <View style={{ flexDirection: 'row', gap: S.s4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tema.testo3 }} />
          <Text style={{ fontSize: F.micro, color: tema.testo2 }}>Prima (A)</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tema.azione }} />
          <Text style={{ fontSize: F.micro, color: tema.testo2 }}>Durante (B)</Text>
        </View>
      </View>
    </View>
  );
}

export function BarreAree({
  tema,
  voci,
  unita = 'min',
}: {
  tema: Tema;
  voci: { area: Area; minuti: number }[];
  unita?: string;
}) {
  const max = Math.max(1, ...voci.map((v) => v.minuti));
  return (
    <View style={{ gap: S.s3 }}>
      {voci.map(({ area, minuti }) => {
        const c = coloreDiArea(tema, area);
        const pct = Math.max(minuti > 0 ? 5 : 0, Math.round((minuti / max) * 100));
        return (
          <View key={area.id} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.testo1 }}>{area.nome}</Text>
              <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                {minuti} {unita}
              </Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: tema.superficie2, overflow: 'hidden' }}>
              <View style={{ width: `${pct}%`, height: '100%', borderRadius: 4, backgroundColor: c.tinta }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}
