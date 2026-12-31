/* MARCHIO LIFEMAX E ILLUSTRAZIONI A STRATI DI CARTA (react-native-svg). */
import React from 'react';
import { SvgXml } from 'react-native-svg';
import type { Tema } from './tema';

export function Marchio({ dim = 30, color = '#0151e3' }: { dim?: number; color?: string }) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 48 48">
    <path transform="translate(2 2)" d="M 22 0 L 22 0 C 28.335 0 31.502 0 34.912 1.078 C 38.634 2.433 41.567 5.366 42.922 9.088 C 44 12.498 44 15.665 44 22 L 44 22 C 44 28.335 44 31.502 42.922 34.912 C 41.567 38.634 38.634 41.567 34.912 42.922 C 31.502 44 28.335 44 22 44 L 22 44 C 15.665 44 12.498 44 9.088 42.922 C 5.366 41.567 2.433 38.634 1.078 34.912 C 0 31.502 0 28.335 0 22 L 0 22 C 0 15.665 0 12.498 1.078 9.088 C 2.433 5.366 5.366 2.433 9.088 1.078 C 12.498 0 15.665 0 22 0 Z" fill="${color}"/>
    <path d="M12 30.5l7-7 5 5L34.5 18" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M27.5 17h7.5v7.5" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  return <SvgXml xml={xml} width={dim} height={dim} />;
}

export function IlloSole({ tema, dim = 112 }: { tema: Tema; dim?: number }) {
  const bg = tema.superficie2;
  const card = tema.superficie1;
  const oro = tema.oro;
  const oroChiaro = tema.scuro ? '#7a5900' : '#ffdc80';
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96">
    <rect x="14" y="20" width="92" height="58" rx="14" fill="${bg}"/>
    <circle cx="60" cy="48" r="22" fill="${oroChiaro}" opacity="0.55"/>
    <circle cx="60" cy="48" r="14" fill="${oro}"/>
    <rect x="24" y="60" width="72" height="22" rx="10" fill="${card}"/>
    <rect x="34" y="68" width="34" height="5" rx="2.5" fill="${tema.lineaDecorForte}"/>
  </svg>`;
  return <SvgXml xml={xml} width={dim} height={Math.round(dim * 0.8)} />;
}

export function IlloTramonto({ tema, dim = 112 }: { tema: Tema; dim?: number }) {
  const bg = tema.superficie2;
  const ok = tema.successoPieno;
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96">
    <rect x="14" y="18" width="92" height="60" rx="14" fill="${bg}"/>
    <circle cx="60" cy="48" r="21" fill="${tema.oro}" opacity="0.88"/>
    <rect x="24" y="54" width="72" height="26" rx="10" fill="${tema.superficie1}"/>
    <circle cx="60" cy="54" r="12" fill="${ok}"/>
    <path d="M54.5 54l3.8 3.8 7.5-7.5" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  return <SvgXml xml={xml} width={dim} height={Math.round(dim * 0.8)} />;
}

export function IlloFogli({ tema, dim = 104 }: { tema: Tema; dim?: number }) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96">
    <rect x="20" y="22" width="54" height="58" rx="10" transform="rotate(-7 47 51)" fill="${tema.superficie2}"/>
    <rect x="44" y="16" width="56" height="62" rx="10" transform="rotate(6 72 47)" fill="${tema.azione}"/>
    <rect x="32" y="24" width="56" height="54" rx="10" fill="${tema.superficie1}"/>
    <rect x="42" y="38" width="32" height="5" rx="2.5" fill="${tema.lineaDecorForte}"/>
    <rect x="42" y="49" width="24" height="5" rx="2.5" fill="${tema.lineaDecor}"/>
    <rect x="42" y="60" width="28" height="5" rx="2.5" fill="${tema.lineaDecor}"/>
  </svg>`;
  return <SvgXml xml={xml} width={dim} height={Math.round(dim * 0.8)} />;
}

export function IlloLuna({ tema, dim = 104 }: { tema: Tema; dim?: number }) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96">
    <circle cx="60" cy="48" r="34" fill="${tema.superficie2}"/>
    <path d="M68 28a22 22 0 1 0 16 32 17 17 0 1 1-16-32z" fill="${tema.azione}"/>
    <circle cx="42" cy="34" r="3" fill="${tema.oro}"/>
    <circle cx="80" cy="28" r="2.2" fill="${tema.oro}"/>
  </svg>`;
  return <SvgXml xml={xml} width={dim} height={Math.round(dim * 0.8)} />;
}
