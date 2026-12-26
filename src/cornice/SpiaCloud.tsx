/* IL SEGNO CHE IL CLOUD È FERMO DA UN PO'. Piccolo e in un angolo; toccandolo dice com'è la
   situazione. Quando compare lo decide `spia` in nuvola/nuvola.ts, qui si disegna. */
import { useState, useSyncExternalStore } from 'react';
import { Segno } from '../componenti/componenti';

const ascolta = (fa: () => void) => { window.addEventListener('lm:spia', fa); return () => window.removeEventListener('lm:spia', fa); };

function Segnale({ testo }: { testo: string }) {
  const [aperta, apri] = useState(false);
  return (
    <button type="button" id="lm-spia-cloud" aria-label={testo} aria-expanded={aperta} onClick={() => apri(!aperta)}>
      <Segno nome="cloudSpento" dim={18} /><span hidden={!aperta}>{testo}</span>
    </button>
  );
}
export function SpiaCloud() {
  const testo = useSyncExternalStore(ascolta, () => window.LM_SPIA || '');
  return testo ? <Segnale testo={testo} /> : null;
}
