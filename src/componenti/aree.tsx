/* LE AREE, come si vedono: il segno colorato e la scelta in un menu. */
import { LM } from '../dati/dati';
import { areeAttive } from '../app/aree';
import { segnoNoto } from '../grafica/icone';
import type { Area } from '../tipi/stato';
import { Segno } from './componenti';

/* Il segno dell'area: il glifo colorato che sta accanto a una cosa da fare. Dice
   il proprio nome a chi legge con la voce: il `title` da solo non esiste sul
   tocco, e l'icona è `aria-hidden`. */
export function SegnoArea({ area, dim = 13, piu }: { area: Area | null | undefined; dim?: number; piu?: string }) {
  if (!area) return null;
  return <span className={'segno-area' + (piu ? ' ' + piu : '')} role="img" aria-label={'Area: ' + area.nome} title={area.nome}
    style={{ '--c-area': LM.coloreArea(area) }}><Segno nome={segnoNoto(area.icona)} dim={dim} /></span>;
}

/* `nessuna`: l'area è facoltativa, e c'è la voce per non dirne una. «Le liste
   lunghissime mi bloccano» non è di un'area, è di te. */
export function SceltaArea({ id, area, nessuna, etichetta = 'Area', piu, onScegli }: {
  id: string; area: string | null | undefined; nessuna?: boolean; etichetta?: string; piu?: string; onScegli?: (id: string) => void;
}) {
  return (
    <select id={id} className={piu} aria-label={etichetta} defaultValue={area || (nessuna ? '' : undefined)}
      onChange={onScegli ? (e) => onScegli(e.target.value) : undefined}>
      {nessuna ? <option value="">Nessuna area</option> : null}
      {areeAttive().map((a) => <option value={a.id} key={a.id}>{a.nome}</option>)}
    </select>
  );
}
