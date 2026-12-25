/* I DUE MARCHI: quello di LifeMax e quello di Google. */
import { useState } from 'react';
import { gradino } from './icone';

/* Logo Google ufficiale a 4 colori (fill, non stroke): usato solo
   sul pulsante di accesso, come richiesto dalle linee guida del brand. */
export function Google({ dim = 15 }: { dim?: number }) {
  /* anche il marchio Google passa dalla scala: se resta fuori si siede a
     mezzo pixel di distanza dal testo che gli sta accanto */
  const s = gradino(dim);
  return <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true" style={{ flex: 'none', verticalAlign: '-3px' }}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>;
}

/* Logomark: tessera del blu di Kubo + picco ascendente, nel bianco dei suoi
   occhi. Riusato in sidebar, onboarding e favicon. Era un gradiente sui tre
   `--brand-*`, cioè (alla fine) un indaco piatto; il colore viene da
   token.css come tutti gli altri. */
export function Marchio({ dim: s = 30 }: { dim?: number }) {
  const [id] = useState(() => 'lg' + Math.random().toString(36).slice(2, 7));
  return <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="var(--logo-1)" /><stop offset="1" stopColor="var(--logo-2)" /></linearGradient>
      </defs>
      {/* Non un `rect` con `rx`: quello è un rettangolo con quattro archi di CERCHIO.
          Questo è l'angolo CONTINUO di Apple (costanti in strumenti/segni/apple.mjs), e
          siccome è un tracciato è la forma vera su qualunque browser. Il raggio è
          lato / 3.057, il più grande che ci sta.
          Generato con: node strumenti/segni/icone.mjs */}
      <path transform="translate(2 2)" d="M 22 0 L 22 0 C 28.335 0 31.502 0 34.912 1.078 C 38.634 2.433 41.567 5.366 42.922 9.088 C 44 12.498 44 15.665 44 22 L 44 22 C 44 28.335 44 31.502 42.922 34.912 C 41.567 38.634 38.634 41.567 34.912 42.922 C 31.502 44 28.335 44 22 44 L 22 44 C 15.665 44 12.498 44 9.088 42.922 C 5.366 41.567 2.433 38.634 1.078 34.912 C 0 31.502 0 28.335 0 22 L 0 22 C 0 15.665 0 12.498 1.078 9.088 C 2.433 5.366 5.366 2.433 9.088 1.078 C 12.498 0 15.665 0 22 0 Z" fill={'url(#' + id + ')'} />
      <path d="M12 30.5l7-7 5 5L34.5 18" fill="none" stroke="var(--logo-segno)" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27.5 17h7.5v7.5" fill="none" stroke="var(--logo-segno)" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>;
}
