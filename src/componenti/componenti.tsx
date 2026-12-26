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

const cl = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');

/* L'ETICHETTA DI UN GRUPPO, col segno della cosa che nomina quando ne ha uno
   suo. Dove un segno onesto non c'è non se ne inventa uno: una figura scelta per
   riempire il posto è una cosa in più da decifrare. */
export function Etichetta({ testo, ico, dimIco = 11, conta, piu, id }: {
  testo: ReactNode; ico?: NomeSegno; dimIco?: number; conta?: number | string | null; piu?: string; id?: string;
}) {
  return <div className={cl('lista-eti', piu)} id={id}>{ico ? <Segno nome={ico} dim={dimIco} /> : null}{testo}{conta != null ? <> <span>{conta}</span></> : null}</div>;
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
