/* LA NOTA RAPIDA: un campo, e Salva. */
import { Tasto } from '../componenti/Tasto';
import { useRef, useState } from 'react';
import { Segno } from '../componenti/componenti';
import { aperture, chiudiCattura, salvaCattura } from '../app/nota-rapida';

function Campo() {
  const rif = useRef<HTMLInputElement>(null), [vuoto, metti] = useState(true);
  const salva = () => { if (rif.current) salvaCattura(rif.current.value); };
  return (
    <div className="corpo-cattura" id="corpo-cattura">
      <Segno nome="nota" dim={18} />
      <input type="text" id="input-cattura" placeholder="Scrivi una nota" aria-label="Scrivi una nota" autoComplete="off" enterKeyHint="done" ref={rif}
        onInput={(e) => metti(!e.currentTarget.value.trim())} onKeyDown={(e) => { if (e.key === 'Enter') salva(); if (e.key === 'Escape') chiudiCattura(); }} />
      {/* col dito non c'è nessun tasto Invio a portata; con niente da salvare non si
          può premere */}
      <Tasto tipo="pieno" piu="cattura-salva" id="cattura-salva" disabled={vuoto} onClick={salva}>Salva</Tasto>
    </div>
  );
}
export function NotaRapida() {
  return (
    <div className="pannello-cattura" role="dialog" aria-modal="true" aria-label="Nuova nota" tabIndex={-1}>
      <Campo key={aperture} />
      <div className="piede"><span /><button type="button" className="cattura-chiudi" id="cattura-chiudi" onClick={chiudiCattura}>Chiudi</button></div>
    </div>
  );
}
