/* LE RIGHE. Due famiglie: quelle dei gruppi delle impostazioni (`gr-riga`) e quelle degli
   elenchi (`lista-riga`). Con `htmlFor` una riga è l'etichetta del campo che porta: toccarla
   ovunque apre il campo, e il lettore di schermo ne legge il nome. */
import type { ComponentProps, ReactNode } from 'react';
import type { NomeSegno } from '../grafica/icone';
import { Segno } from './componenti';
import type { Nativo } from './Tasto';

const cl = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');
type Attributi = Omit<ComponentProps<'div'>, 'className'> & { [k: `data-${string}`]: string | number | undefined };
type PropRigaGruppo = Attributi & { eti?: ReactNode; piu?: string | undefined; htmlFor?: string | undefined };

/* il nome a sinistra, il valore o il comando a destra */
function Riquadro({ base, segno, eti, piu, htmlFor, children, ...resto }: PropRigaGruppo & { base: string; segno: string }) {
  const dentro = <>{eti !== undefined ? <span className={segno}>{eti}</span> : null}{children}</>;
  if (htmlFor) return <label {...(resto as ComponentProps<'label'>)} className={cl(base, piu)} htmlFor={htmlFor}>{dentro}</label>;
  return <div {...resto} className={cl(base, piu)}>{dentro}</div>;
}
export const RigaGruppo = (p: PropRigaGruppo) => <Riquadro base="gr-riga" segno="gr-eti" {...p} />;
export const RigaSc = (p: PropRigaGruppo) => <Riquadro base="lista-riga sc-riga" segno="sc-eti" {...p} />;

/* l'ultima riga di un gruppo, quella che fa una cosa: «Aggiungi un pasto», «Scollega» */
export function AzioneGruppo({ pericolo, piu, ...resto }: Nativo & { pericolo?: boolean | undefined; piu?: string | undefined }) {
  return <button {...resto} type="button" className={cl('gr-riga gr-agg', pericolo && 'gr-rosso', piu)} />;
}

/* il corpo di una riga di elenco: la cosa, e sotto quello che serve saperne */
export function CorpoRiga({ titolo, sotto, children }: { titolo: ReactNode; sotto?: ReactNode; children?: ReactNode }) {
  return (
    <span className="lista-corpo">
      <span className="lista-tit">{titolo}</span>
      {sotto ? <span className="lista-sub">{sotto}</span> : null}
      {children}
    </span>
  );
}

/* tre mestieri, e la differenza si vede:
     porta  ti porta altrove       → freccetta
     fa     fa una cosa adesso     → niente freccetta, non si va via
     ferma  si legge e basta       → non è un bottone                     */
export type Mestiere = 'porta' | 'fa' | 'ferma';
export interface PropRiga {
  mestiere?: Mestiere | undefined;
  eti?: ReactNode | undefined;
  titolo?: ReactNode | undefined;
  sotto?: ReactNode | undefined;
  ico?: NomeSegno | undefined;
  valore?: ReactNode | undefined;
  id?: string | undefined;
  piu?: string | undefined;
  coda?: ReactNode | undefined;
  onClick?: () => void | undefined;
}
export function Riga({ mestiere = 'fa', eti, titolo, sotto, ico, valore, id, piu, coda, onClick }: PropRiga) {
  const stretta = eti !== undefined ? 'sc-riga' : '';
  const corpo = titolo
    ? <CorpoRiga titolo={titolo} sotto={sotto} />
    : <span className="sc-eti">{ico && <Segno nome={ico} />}{ico ? ' ' : ''}{eti}</span>;
  const dentro = <>
    {titolo && ico && <span className="lista-azione"><Segno nome={ico} /></span>}
    {corpo}
    {valore && <span className="sc-val">{valore}</span>}
    {coda}
    {mestiere === 'porta' && <span className="lista-chev"><Segno nome="chevronGiu" /></span>}
  </>;
  if (mestiere === 'ferma') {
    return <div className={cl('lista-riga', stretta, piu)} id={id}>{dentro}</div>;
  }
  return (
    <button className={cl('lista-riga', stretta, 'sc-tocca', piu)} id={id} type="button" onClick={onClick}>
      {dentro}
    </button>
  );
}
