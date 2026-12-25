/* I MESSAGGI CHE PASSANO. Si buttano via verso il bordo da cui sono arrivati: giù
   sul telefono, su sul computer. */
import { useEffect, useRef } from 'react';
import { Segno } from '../componenti/componenti';
import { inBasso, messaggi, togliMessaggio } from '../app/messaggi';
import type { Messaggio } from '../app/messaggi';

function Uno({ m }: { m: Messaggio }) {
  const rif = useRef<HTMLDivElement>(null);
  /* a mano e non con `onTouchMove`: quello di React è passivo, e `preventDefault`
     lì non conta */
  useEffect(() => {
    const t = rif.current;
    if (!t) return undefined;
    let y0 = -1, dy = 0;
    const giu = (e: TouchEvent) => { const p = e.touches[0]; y0 = p ? p.clientY : -1; dy = 0; t.style.transition = 'none'; };
    const muovi = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!p || y0 < 0) return;
      dy = inBasso() ? Math.max(0, p.clientY - y0) : Math.min(0, p.clientY - y0);
      if (e.cancelable) e.preventDefault();
      t.style.transform = 'translateY(' + dy + 'px)'; t.style.opacity = String(Math.max(0, 1 - Math.abs(dy) / 80));
    };
    const su = () => { y0 = -1; t.style.transition = ''; if (Math.abs(dy) > 24) togliMessaggio(m.id); else { t.style.transform = ''; t.style.opacity = ''; } };
    t.addEventListener('touchstart', giu, { passive: true }); t.addEventListener('touchmove', muovi, { passive: false }); t.addEventListener('touchend', su);
    return () => { t.removeEventListener('touchstart', giu); t.removeEventListener('touchmove', muovi); t.removeEventListener('touchend', su); };
  }, [m.id]);
  const az = m.azione;
  return (
    <div className={'toast' + (az ? ' toast-lungo' : '')} ref={rif}>
      <Segno nome={m.icona} /><span>{m.testo}</span>{m.xp ? <> <span className="xp">+{m.xp} punti</span></> : null}
      {az ? <button className="toast-azione" onClick={() => { togliMessaggio(m.id); az.fai(); }}>{az.eti}</button> : null}
    </div>
  );
}
export function Messaggi() { return <>{messaggi.map((m) => <Uno m={m} key={m.id} />)}</>; }
