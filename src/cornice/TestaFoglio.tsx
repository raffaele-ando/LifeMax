/* LA TESTA DI UN PANNELLO: il nome di dove sei e, se ci sei entrato da un altro
   pannello, la strada per tornare. «‹ Impostazioni» dice dove torni, una freccia
   sola no. */
import { useLayoutEffect, useRef } from 'react';
import { Segno } from '../componenti/componenti';
import { usaCambioNativo } from '../componenti/nativo';
import { chiudiSheet, testaFoglio, tornaIndietroSheet } from '../app/fogli';

/* Il nome di una cosa si cambia dove lo si legge. È una casella su più righe: i nomi
   lunghi vanno a capo invece di sparire a destra. */
function Nome({ valore, onCambio }: { valore: string; onCambio: (v: string) => void }) {
  const rif = useRef<HTMLTextAreaElement>(null), nome = useRef(valore);
  const adatta = () => { const t = rif.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } };
  useLayoutEffect(adatta, []);
  usaCambioNativo(rif, () => {
    const t = rif.current;
    if (!t) return;
    const v = t.value.replace(/\s+/g, ' ').trim();
    t.value = v || nome.current; adatta();
    if (v) { nome.current = v; onCambio(v); }
  });
  return <textarea className="sheet-titolo-inp" rows={1} defaultValue={valore} aria-label="Nome" ref={rif} onInput={adatta} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />;
}

export function TestaFoglio() {
  const { titolo, indietro, modifica, giro } = testaFoglio;
  return <>
    <div className="sheet-testa-sx">
      <button className="sheet-indietro" id="sheet-indietro" hidden={indietro == null} aria-label={indietro == null ? undefined : 'Torna a ' + (indietro || 'indietro')} onClick={tornaIndietroSheet}>
        {indietro == null ? null : <><Segno nome="chevronGiu" /><span>{indietro || 'Indietro'}</span></>}</button>
      <h2 id="sheet-titolo">{modifica ? <Nome key={giro} valore={titolo} onCambio={modifica} /> : titolo}</h2>
    </div>
    <button className="sheet-chiudi" id="sheet-chiudi" aria-label="Chiudi" onClick={chiudiSheet}><Segno nome="x" dim={18} /></button>
  </>;
}
