/* I PANNELLI CHE SI APRONO DA SOLI: il sonno, i pasti, il check-in in tre
   tocchi. Le prime due domande sono le stesse dei Rituali. */
import { useRef, useState } from 'react';
import { LM } from '../dati/dati';
import { chiudiSheet } from '../app/fogli';
import { toast } from '../app/messaggi';
import { festa, suona } from '../app/suoni';
import { render } from '../app/app';
import { DOMANDE, FACCE } from '../app/viste/rituali';
import type { Voto } from '../app/viste/rituali';
import { Notte, PastiEFatte } from '../schermi/rituali/Registro';

export function Sonno() { return <div className="sc"><Notte dopo={chiudiSheet} /></div>; }
export function Pasti() { return <div className="sc"><PastiEFatte dopo={chiudiSheet} /></div>; }

/* tre domande, cinque facce, e alla terza risposta è salvato: nessun tasto da
   cercare */
export function CheckinVeloce() {
  const [voti, metti] = useState<Partial<Record<Voto, number>>>({}), fatto = useRef(false);
  const scegli = (d: Voto, v: number) => {
    const n = { ...voti, [d]: v };
    metti(n); suona('leggero');
    if (!n.energia || !n.focus || !n.umore || fatto.current) return;
    fatto.current = true;
    const xp = LM.registraCheckin(n.energia, n.focus, n.umore);
    setTimeout(() => { chiudiSheet(); festa(); toast('Check-in fatto', xp, 'check'); render(); }, 320);
  };
  return (
    <div className="ck">
      {DOMANDE.map((d) => (
        <div className="ck-riga" key={d.id}>
          <span className="ck-eti">{d.eti}</span>
          <div className={'ck-scala' + (voti[d.id] ? ' scelta' : '')} data-campo={d.id}>
            {FACCE.map((f, i) => <button key={f} data-v={i + 1} className={voti[d.id] === i + 1 ? 'sel' : ''} aria-label={d.eti + ': ' + d.ancore[i]} onClick={() => scegli(d.id, i + 1)}>{f}</button>)}
          </div>
        </div>
      ))}
    </div>
  );
}
