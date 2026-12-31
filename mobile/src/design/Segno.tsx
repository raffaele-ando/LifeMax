/* RENDERER NATIVO DI TUTTE LE 117 ICONE KUBO da `src/core/icone.ts` via react-native-svg.
   Supporta due stati (riposo / acceso) esattamente come `docs/design.md`. */
import React, { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';
import { PATHS, gradino, tratto } from '../core/icone';
import type { NomeSegno } from '../core/icone';

function attivaStato(raw: string, acceso: boolean): string {
  if (!acceso) return raw;
  // Nel formato delle icone Kubo, le parti dello stato acceso hanno `opacity="0"`.
  // Quando `acceso=true` le rendiamo visibili con opacity="1".
  return raw.replace(/opacity="0"/g, 'opacity="1"');
}

export function Segno({
  nome,
  dim = 15,
  color = '#111111',
  acceso = false,
  ruota,
}: {
  nome?: NomeSegno;
  dim?: number;
  color?: string;
  acceso?: boolean;
  ruota?: number;
}) {
  const size = gradino(dim);
  const xml = useMemo(() => {
    if (!nome) return '';
    const inner = PATHS[nome];
    if (!inner) return '';
    const corpo = attivaStato(inner, acceso);
    const sw = tratto(size);
    const g = ruota ? `<g transform="rotate(${ruota} 12 12)">${corpo}</g>` : corpo;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${g}</svg>`;
  }, [nome, size, color, acceso, ruota]);

  if (!xml) return null;
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
}
