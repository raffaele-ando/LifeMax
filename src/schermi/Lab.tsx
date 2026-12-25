/* IL DESIGN LAB — dieci basi grafiche, per sceglierne una. Il codice e lo stile
   arrivano quando si apre questa pagina: sono per una schermata in cui non entra
   quasi nessuno. */
import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { Testa } from '../componenti/componenti';
import { caricaLab } from '../app/laboratorio';

export default function Lab() {
  const [Vetrina, arriva] = useState<ComponentType | null>(null), [rotto, segnaRotto] = useState(false);
  useEffect(() => {
    let vivo = true;
    caricaLab().then((v) => { if (vivo) arriva(() => v); }, () => { if (vivo) segnaRotto(true); });
    return () => { vivo = false; };
  }, []);
  return (<>
    <Testa titolo="Design lab" sottotitolo="Scegli la base grafica del sito." />
    <div id="lab-radice">
      {/* su una rete lenta l'attesa si vede: uno schermo bianco sembra un guasto */}
      {Vetrina ? <Vetrina /> : <div className="card vuoto">{rotto ? 'Il laboratorio non si è caricato. Ricarica la pagina.' : 'Sto caricando il laboratorio…'}</div>}
    </div>
  </>);
}
