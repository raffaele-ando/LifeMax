/* I COMANDI CHE SI PREMONO. Tutti e quattro sono un <button> vero e gli passano quello che
   ricevono (id, onClick, data-, aria-…): qui sta solo quello che a mano si dimenticava — le
   classi giuste, `type="button"` (senza, dentro a un modulo un tasto lo invia) e lo stato
   detto anche a chi non vede il colore. Per questo non c'è motivo di riscriverli. */
import type { ComponentProps, ReactNode } from 'react';
import type { NomeSegno } from '../grafica/icone';
import { Segno } from './componenti';

export type Nativo = Omit<ComponentProps<'button'>, 'className' | 'aria-pressed' | 'role'> & { [k: `data-${string}`]: string | number | undefined };
const cl = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');

/* IL RUOLO, NON IL COLORE. `pieno` è l'azione della schermata (una sola), `tonale` e
   `tinta` la seconda, `quieto` tutto il resto, `velato` quella che non deve attirare,
   `chiude` conferma, `pericolo` elimina, `accedi` è l'ingresso con Google. */
export type Ruolo = 'pieno' | 'tonale' | 'tinta' | 'quieto' | 'velato' | 'chiude' | 'pericolo' | 'accedi';
export type Misura = 'normale' | 'grande' | 'mini';
const RUOLO: Record<Ruolo, string> = {
  pieno: 'btn-primario', tonale: 'btn-tonale', tinta: 'btn-tinta', quieto: '', velato: 'btn-ghost',
  chiude: 'btn-ok', pericolo: 'btn-pericolo', accedi: 'btn-accedi'
};
const MISURA: Record<Misura, string> = { normale: '', grande: 'btn-grande', mini: 'btn-mini' };

export function Tasto({ tipo = 'quieto', misura = 'normale', piu, invia, ...resto }: Nativo & {
  tipo?: Ruolo | undefined; misura?: Misura | undefined; piu?: string | undefined;
  /* invia il modulo in cui sta */
  invia?: boolean | undefined;
}) {
  return <button {...resto} type={invia ? 'submit' : 'button'} className={cl('btn', MISURA[misura], RUOLO[tipo], piu)} />;
}

/* UNA PASTIGLIA. Con `scelta` è una risposta fra poche, e dice se è quella in vigore; senza,
   fa una cosa e basta («ogni 2 giorni»), e uno stato sarebbe una bugia. */
export function Pastiglia({ scelta, ...resto }: Nativo & { scelta?: boolean | undefined }) {
  return <button {...resto} type="button" className={cl('q-chip', scelta && 'on')} aria-pressed={scelta} />;
}

/* UNA LINGUETTA, dentro a un `.segmenti`. Le file con l'icona hanno il segno sopra e la
   parola sotto; `conta` è il numero che ci sta accanto, già disegnato da chi lo sa. */
export function Linguetta({ attiva, ico, dimIco, conta, children, ...resto }: Nativo & {
  attiva: boolean; ico?: NomeSegno | undefined; dimIco?: number | undefined; conta?: ReactNode;
}) {
  return (
    <button {...resto} type="button" className={attiva ? 'attivo' : ''} aria-pressed={attiva}>
      {ico ? <>
        <span className="seg-ico"><Segno nome={ico} dim={dimIco} acceso={attiva} /></span>
        <span className="seg-eti">{children}</span>
        {conta}
      </> : children}
    </button>
  );
}

/* L'ETICHETTA CHE APRE e chiude quello che ha sotto: «Le altre di oggi 3 ⌄» */
export function EtichettaApre({ aperta, testo, conta, ...resto }: Omit<Nativo, 'children' | 'aria-expanded'> & { aperta: boolean; testo: ReactNode; conta: number }) {
  return (
    <button {...resto} type="button" className="lista-eti lista-eti-btn" aria-expanded={aperta}>
      {testo} <span>{conta}</span>
      <span className={'lista-chev' + (aperta ? ' aperta' : '')}><Segno nome="chevronGiu" /></span>
    </button>
  );
}
