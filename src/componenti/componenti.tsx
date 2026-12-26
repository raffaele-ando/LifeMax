/* I PEZZI — le forme piccole di cui è fatta ogni schermata.

   Le classi CSS restano quelle di `src/stile/`. `tipo` resta il RUOLO e mai il
   colore: la regola di docs/design.md — uno pieno per schermata — vive qui
   dentro. */
/* PERCHÉ OGNI PROPRIETÀ FACOLTATIVA È SCRITTA `?: X | undefined`.
   Con `exactOptionalPropertyTypes` le due cose non sono la stessa: `?: X`
   vuol dire «o c'è con un valore X, o non c'è», e passare esplicitamente
   `undefined` è un errore. Ma qui le proprietà si passano PER TRAVERSO —
   un componente riceve `ico` che può non esserci e lo gira a `Segno` — e
   girare un `undefined` è normale. Le due forme si comportano allo stesso
   modo: se non c'è, il pezzo decide lui. */
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { mostraStato } from '../gesti/icone';
import { disegnoDi, gradino, tratto } from '../grafica/icone';
import type { NomeSegno } from '../grafica/icone';

/* L'ICONA, senza niente attorno: l'<svg> è figlio diretto di chi la contiene. È
   l'unico punto dell'app in cui entra dell'SVG già scritto. */
/* `acceso` si dà solo dove è uno stato vero (la voce della barra, la linguetta, un
   interruttore): l'icona allora resta accesa finché lo è. Negli altri posti si muove una
   volta quando la si tocca, e ci pensa `gesti/icone.ts`. */
export function Segno({ nome, dim = 15, piu, acceso }: { nome?: NomeSegno | undefined; dim?: number | undefined; piu?: string | undefined; acceso?: boolean | undefined }) {
  const io = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => { if (io.current && acceso !== undefined) mostraStato(io.current, acceso); }, [nome, acceso]);
  if (!nome) return null;
  const s = gradino(dim);
  return <svg key={nome} ref={io} data-n={nome} data-stato={acceso === undefined ? undefined : acceso ? 'acceso' : 'riposo'} className={'ico' + (piu ? ' ' + piu : '')} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tratto(s)}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={disegnoDi(nome)} />;
}

/* IL RUOLO, NON IL COLORE. Cinque, e sono cinque mestieri diversi: quello
   pieno è l'azione della schermata (una sola), il tonale la seconda, il
   quieto tutto il resto, `chiude` conferma un pannello, `pericolo` cancella. */
export type Ruolo = 'pieno' | 'tonale' | 'quieto' | 'chiude' | 'pericolo';
export type Misura = 'normale' | 'grande' | 'mini';
const RUOLO: Record<Ruolo, string> = {
  pieno: 'btn-primario', tonale: 'btn-tonale', quieto: '',
  chiude: 'btn-ok', pericolo: 'btn-pericolo'
};
const MISURA: Record<Misura, string> = { normale: '', grande: 'btn-grande', mini: 'btn-mini' };
const cl = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');

/* `dati` sono gli attributi in più — i `data-` da cui dipende un comando.
   Il gemello in vanilla ce li ha avuti da sempre; di qua mancavano, e la
   prima volta che sono serviti la strada breve era riscrivere il tasto a
   mano. È così che una forma scritta a mano si moltiplica. */
export interface PropTasto {
  testo?: ReactNode | undefined;
  ico?: NomeSegno | undefined;
  tipo?: Ruolo | undefined;
  misura?: Misura | undefined;
  sotto?: ReactNode | undefined;
  id?: string | undefined;
  /* un tasto che porta altrove è un <a>, non un <button>: la differenza la
     sentono la tastiera e il tasto destro, non solo i lettori di schermo */
  via?: string | undefined;
  spento?: boolean | undefined;
  etichetta?: string | undefined;
  piu?: string | undefined;
  dati?: Record<string, string> | undefined;
  onClick?: () => void | undefined;
}
export function Tasto({ testo, ico, tipo = 'quieto', misura = 'normale', sotto, id, via, spento, etichetta, piu, dati, onClick }: PropTasto) {
  const dentro = <>
    {ico && <Segno nome={ico} />}{ico && testo ? ' ' : ''}{testo}
    {sotto && <small>{sotto}</small>}
  </>;
  const classe = cl('btn', RUOLO[tipo], MISURA[misura], piu);
  if (via) return <a className={classe} href={via} id={id} aria-label={etichetta} {...(dati || {})}>{dentro}</a>;
  return (
    <button className={classe} id={id} type="button" disabled={spento} aria-label={etichetta}
      {...(dati || {})} onClick={onClick}>
      {dentro}
    </button>
  );
}


export function Elenco({ id, piu, children }: { id?: string | undefined; piu?: string | undefined; children?: ReactNode | undefined }) {
  return <div className={cl('lista', piu)} id={id}>{children}</div>;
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
    ? <span className="lista-corpo">
        <span className="lista-tit">{titolo}</span>
        {sotto && <span className="lista-sub">{sotto}</span>}
      </span>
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


/* una voce di una fila di scelte: il valore che rappresenta, cosa c'è
   scritto, e il segno davanti quando ce l'ha */


/* fa una cosa E dice quale delle sue scelte è quella in vigore: la seconda
   metà si dimenticava a mano, e prove/schermate/clic.ts la pretende */


/* uno stato vuoto dice due cose: che non c'è niente, e cosa farci. La seconda
   mancava in metà dei posti */


/* L'ETICHETTA DI UN GRUPPO, col segno della cosa che nomina quando ne ha uno
   suo. Dove un segno onesto non c'è non se ne inventa uno: una figura scelta per
   riempire il posto è una cosa in più da decifrare. */
export function Etichetta({ testo, ico, conta }: { testo: ReactNode; ico?: NomeSegno; conta?: number | string }) {
  return <div className="lista-eti">{ico ? <Segno nome={ico} dim={11} /> : null}{testo}{conta != null ? <> <span>{conta}</span></> : null}</div>;
}

/* ------------------------------------------------------------------ LA TESTA
   La riga in cima a una schermata, identica a `topbar()` di `app/`.

   Tre forme, e la differenza conta perché cambia l'albero:
     · se il nome sta già nella navigazione e non c'è altro, esce SOLO un
       <h1> per i lettori di schermo — niente contenitore;
     · se c'è un comando a destra ma il nome sta nella navigazione, la riga è
       una barra di strumenti, non una testa: `topbar-nuda`, respira meno;
     · se no titolo e sottotitolo dentro al loro <div>.
   Avvolgerla in un elemento in più è l'errore che le prove hanno trovato per
   primo, due volte di fila. */
export function Testa({ titolo, sottotitolo, destra, piu, giaNellaNav }: { titolo?: ReactNode | undefined; sottotitolo?: ReactNode | undefined; destra?: ReactNode | undefined; piu?: string | undefined; giaNellaNav?: boolean | undefined }) {
  const h1 = <h1 className={giaNellaNav ? 'solo-lettori' : undefined}>{titolo}</h1>;
  if (giaNellaNav && !destra && !sottotitolo) return h1;
  return (
    <div className={cl('topbar', giaNellaNav && 'topbar-nuda', piu)}>
      {giaNellaNav ? h1 : (
        <div>
          {h1}
          {sottotitolo ? <div className="sottotitolo">{sottotitolo}</div> : null}
        </div>
      )}
      <div className="spazio" />
      {destra}
    </div>
  );
}


/* ==================================================================
   I MATTONI — le forme più piccole. Nel codice di prima lo stesso
   mestiere girava sotto fino a otto nomi diversi; l'elenco di cosa
   assorbe ciascuno sta in docs/componenti.md.
   ================================================================== */

/* seg-ico · diario-ico · sm-porta-ico · rev-ico · fs-ico · lista-azione */
/* e `Segno` da solo, per quando l'SVG deve stare lì nudo */

/* sc-eti · lista-eti · imp-eti · agg-eti · stat-eti · som-eti · seg-eti · conc-eti */

/* sc-val · lista-val · stat-val · som-pc */

/* lista-tit · sm-titolo · som-nome · bil-nome · ob-titolo */

/* riga-flex · exp-testa · focus-azioni-riga · abd-periodo — le prime due
   dichiaravano proprietà identiche al 100%: erano lo stesso pezzo due volte */

/* fs-barra · bil-barra · ab-prog-barra */
