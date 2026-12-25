/* I SETTE GIORNI da accendere, uguali ovunque si scelgano: abitudine nuova,
   scheda dell'abitudine, da attività ad abitudine. */
import type { GiornoSettimana } from '../tipi/stato';
import { GIORNI_LAB, GIORNI_ORD } from '../app/viste/abitudini';

export const TUTTI_I_GIORNI: GiornoSettimana[] = [1, 2, 3, 4, 5, 6, 0];

export function Giorni({ scelti, onCambia }: { scelti: GiornoSettimana[]; onCambia: (g: GiornoSettimana[]) => void }) {
  return (
    <div className="giorni-chips">
      {GIORNI_ORD.map((d) => {
        const si = scelti.includes(d);
        return <button type="button" key={d} className={'giorno-chip' + (si ? ' sel' : '')} data-giorno={d}
          onClick={() => onCambia(GIORNI_ORD.filter((x) => (x === d ? !si : scelti.includes(x))))}>{GIORNI_LAB[d]}</button>;
      })}
    </div>
  );
}
