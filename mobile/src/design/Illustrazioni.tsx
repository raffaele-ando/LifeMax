/* TUTTE E 10 LE ILLUSTRAZIONI KUBO — copiate 1:1 da `src/grafica/Illustrazioni.tsx`. */
import React from 'react';
import { SvgXml } from 'react-native-svg';
import type { Tema } from './tema';

let conta = 0;

function Scena({
  tema,
  tinta,
  dim = 180,
  corpo,
}: {
  tema: Tema;
  tinta: 'caldo' | 'blu';
  dim?: number;
  corpo: (pieno: string) => string;
}) {
  const id = `il${++conta}`;
  const h = Math.round(dim * 0.6);
  const stops =
    tinta === 'caldo'
      ? `<stop offset="0" stop-color="${tema.scuro ? '#7a5900' : '#c78f00'}"/>
         <stop offset="0.6" stop-color="${tema.oro}"/>
         <stop offset="1" stop-color="${tema.scuro ? '#ffdc80' : '#ffdc80'}"/>`
      : `<stop offset="0" stop-color="${tema.kuboVisore}"/>
         <stop offset="1" stop-color="${tema.scuro ? '#719def' : '#719def'}"/>`;
  const inner = corpo(`url(#${id})`);
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120">
    <defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0">${stops}</linearGradient></defs>
    ${inner}
  </svg>`;
  return <SvgXml xml={xml} width={dim} height={h} />;
}

const mensola = (t: Tema) => `<rect x="40" y="98" width="120" height="8" rx="4" fill="${t.superficie3}"/>`;
const fogli = (t: Tema) => `
  <rect x="48" y="26" width="104" height="60" rx="12" fill="${t.superficie3}" transform="rotate(-7 100 56)"/>
  <rect x="48" y="30" width="104" height="60" rx="12" fill="${t.superficie2}" transform="rotate(4 100 60)"/>
  <rect x="46" y="38" width="108" height="62" rx="12" fill="${t.superficie1}" stroke="${t.lineaDecorForte}"/>
`;
const riga = (t: Tema, x: number, y: number, w: number) => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="${t.superficie3}"/>`;

export function IlloSole({ tema, dim = 176 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="caldo"
      dim={dim}
      corpo={(c) =>
        `<g stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="0.7">
          <path d="M100 42v-10M65 55l-7-8M135 55l7-8M48 84l-10-3M152 84l10-3"/>
        </g>
        <path d="M61 94a39 39 0 0 1 78 0z" fill="${c}"/>
        ${mensola(tema)}`
      }
    />
  );
}

export function IlloTramonto({ tema, dim = 176 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="caldo"
      dim={dim}
      corpo={(c) =>
        `<path d="M44 94a56 56 0 0 1 112 0z" fill="${c}" opacity="0.14"/>
        <path d="M57 94a43 43 0 0 1 86 0z" fill="${c}" opacity="0.22"/>
        <path d="M70 94a30 30 0 0 1 60 0z" fill="${c}"/>
        ${mensola(tema)}`
      }
    />
  );
}

export function IlloLuna({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="caldo"
      dim={dim}
      corpo={(c) =>
        `<circle cx="92" cy="58" r="46" fill="${tema.superficie3}"/>
        <circle cx="107" cy="62" r="46" fill="${tema.superficie2}"/>
        <circle cx="100" cy="62" r="45" fill="${tema.superficie1}" stroke="${tema.lineaDecorForte}"/>
        <path d="M104 36a28 28 0 1 0 22 41A24 24 0 0 1 104 36z" fill="${c}"/>
        <g fill="${c}"><circle cx="124" cy="44" r="2.6"/><circle cx="131" cy="58" r="1.8"/></g>`
      }
    />
  );
}

export function IlloBarre({ tema, dim = 168 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="caldo"
      dim={dim}
      corpo={(c) =>
        `<rect x="54" y="68" width="18" height="26" rx="6" fill="${tema.superficie3}"/>
        <rect x="79" y="54" width="18" height="40" rx="6" fill="${tema.superficie3}"/>
        <rect x="104" y="38" width="18" height="56" rx="6" fill="${tema.superficie3}"/>
        <rect x="129" y="18" width="18" height="76" rx="6" fill="${c}"/>
        ${mensola(tema)}`
      }
    />
  );
}

export function IlloInbox({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="blu"
      dim={dim}
      corpo={(c) =>
        `${fogli(tema)}
        <circle cx="100" cy="69" r="17" fill="${c}"/>
        <path d="M92.5 69.5l5 5 10.5-11" fill="none" stroke="${tema.bianco}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
      }
    />
  );
}

export function IlloSettimana({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="blu"
      dim={dim}
      corpo={(c) =>
        `${fogli(tema)}
        <circle cx="64" cy="69" r="6" fill="${c}"/>
        <circle cx="82" cy="69" r="6" fill="${c}"/>
        <circle cx="100" cy="69" r="6" fill="${c}"/>
        <circle cx="122" cy="69" r="11" fill="${c}"/>
        <path d="M117.2 69.3l3.2 3.2 6.6-7" fill="none" stroke="${tema.bianco}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="143" cy="69" r="5" fill="${tema.superficie3}"/>`
      }
    />
  );
}

export function IlloDiario({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="caldo"
      dim={dim}
      corpo={(c) =>
        `${fogli(tema)}
        <circle cx="66" cy="56" r="6" fill="${c}"/>${riga(tema, 80, 53, 56)}
        <circle cx="66" cy="69" r="4" fill="${tema.superficie3}"/>${riga(tema, 80, 66, 40)}
        <circle cx="66" cy="82" r="4" fill="${tema.superficie3}"/>${riga(tema, 80, 79, 48)}`
      }
    />
  );
}

export function IlloLente({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="blu"
      dim={dim}
      corpo={(c) =>
        `${fogli(tema)}
        ${riga(tema, 60, 54, 44)}${riga(tema, 60, 68, 30)}${riga(tema, 60, 82, 38)}
        <path d="M136 86l14 15" stroke="${c}" stroke-width="10" stroke-linecap="round"/>
        <circle cx="122" cy="70" r="22" fill="${tema.superficie1}"/>
        <circle cx="122" cy="70" r="22" fill="${c}" opacity="0.16"/>
        <circle cx="122" cy="70" r="22" fill="none" stroke="${c}" stroke-width="7"/>`
      }
    />
  );
}

export function IlloTimer({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="blu"
      dim={dim}
      corpo={(c) =>
        `<circle cx="92" cy="58" r="46" fill="${tema.superficie3}"/>
        <circle cx="107" cy="62" r="46" fill="${tema.superficie2}"/>
        <circle cx="100" cy="62" r="45" fill="${tema.superficie1}" stroke="${tema.lineaDecorForte}"/>
        <path d="M100 62V29a33 33 0 1 1-31.4 43.2z" fill="${c}"/>
        <circle cx="100" cy="62" r="7" fill="${tema.bianco}"/>`
      }
    />
  );
}

export function IlloFlask({ tema, dim = 160 }: { tema: Tema; dim?: number }) {
  return (
    <Scena
      tema={tema}
      tinta="blu"
      dim={dim}
      corpo={(c) =>
        `<g transform="translate(14 3) scale(0.86)">
          <path d="M89 14h22v32l25 46a10 10 0 0 1-9 14H73a10 10 0 0 1-9-14l25-46z" fill="${tema.superficie1}" stroke="${tema.lineaDecorForte}"/>
          <path d="M78 72q11-7 22 0t22 0l11 21a6 6 0 0 1-5 9H72a6 6 0 0 1-5-9z" fill="${c}"/>
          <rect x="83" y="9" width="34" height="9" rx="4.5" fill="${tema.superficie3}" stroke="${tema.lineaDecorForte}"/>
          <g fill="${tema.bianco}"><circle cx="90" cy="89" r="4.5" opacity="0.9"/><circle cx="108" cy="84" r="3" opacity="0.7"/></g>
          <circle cx="103" cy="58" r="3" fill="${c}" opacity="0.5"/>
        </g>
        ${mensola(tema)}`
      }
    />
  );
}
