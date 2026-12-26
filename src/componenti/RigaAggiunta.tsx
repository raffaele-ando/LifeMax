/* LA RIGA PER AGGIUNGERE.

   Aggiungere è la cosa che si fa più spesso e più di fretta, quindi sta in cima;
   e in cima non può occupare mezzo schermo, quindi è UNA riga: il campo e il più.
   Le opzioni (quando, area, giorni) si aprono mentre scrivi e si richiudono da
   sole. Il fuoco resta nel campo: chi butta giù una cosa spesso ne butta giù tre
   di seguito. */
import { Tasto } from './Tasto';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Segno } from './componenti';

export function RigaAggiunta({ id, segnaposto, children, onInvio }: {
  id: string; segnaposto: string; children?: ReactNode; onInvio: (testo: string) => void;
}) {
  const form = useRef<HTMLFormElement>(null), campo = useRef<HTMLInputElement>(null);
  const [aperta, apri] = useState(false);
  const testo = () => (campo.current ? campo.current.value.trim() : '');
  const svuota = () => { if (campo.current) campo.current.value = ''; apri(false); };
  const vedi = () => { if (testo()) apri(true); };
  return (
    <form className={'agg' + (aperta && children ? ' agg-aperta' : '')} id={id} ref={form} autoComplete="off" noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const v = testo();
        if (v) { onInvio(v); svuota(); }
        if (campo.current) campo.current.focus();
      }}
      onBlur={() => { setTimeout(() => { if (form.current && !form.current.contains(document.activeElement) && !testo()) apri(false); }, 0); }}>
      <div className="agg-riga">
        <input type="text" className="agg-testo" ref={campo} placeholder={segnaposto} aria-label={segnaposto} enterKeyHint="done"
          onInput={vedi} onFocus={vedi}
          /* Esc svuota e richiude: una via d'uscita senza cancellare a mano */
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); svuota(); e.currentTarget.blur(); } }} />
        {/* il segno più dice da sé cosa fa: quando lo schermo è strettissimo la
            scritta sparisce e il tasto resta comprensibile */}
        <Tasto tipo="tinta" misura="mini" piu="agg-ok" invia aria-label="Aggiungi"><Segno nome="plus" /><span className="agg-ok-eti">Aggiungi</span></Tasto>
      </div>
      {children ? <div className="agg-opz" hidden={!aperta}>{children}</div> : null}
    </form>
  );
}
