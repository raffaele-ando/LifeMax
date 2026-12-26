/* LA RIGA IN CIMA A OGNI PAGINA: le sezioni della porta in cui sei, e tu.

   È SEMPRE il primo blocco: cambiando porta la pagina non salta. «Attività» è una
   porta con una stanza sola, quindi qui ci vanno le sue linguette. */
import { useLayoutEffect, useRef } from 'react';
import type { ComponentType } from 'react';
import { Segno } from '../componenti/componenti';
import { nomeMio } from '../app/account';
import { gruppoDi, navTre, vistaById } from '../app/navigazione';
import { schermo } from '../app/stato';
import { ritualeDellOra, statoRituale } from '../app/viste/rituali';

let misurata = '';

export function TestaPorta({ vista: v, Lingue }: { vista: string; Lingue?: ComponentType | undefined }) {
  const riga = useRef<HTMLDivElement>(null), g = gruppoDi(v), lista = g.viste.slice();
  /* in una schermata di passaggio (Basi scientifiche, Design lab) la sua linguetta
     si aggiunge in fondo: dice dove sei e ti riporta indietro */
  if ((g.anche || []).includes(v)) { const vi = vistaById(v); lista.push({ id: v, eti: (vi && (vi.breve || vi.nome)) || v }); }
  /* il Diario è del Profilo: niente linguette dell'Andamento sopra */
  const diario = v === 'plancia' && schermo.sezPlancia === 'diario', sezioni = !diario && navTre() && lista.length >= 2, ce = sezioni || (!diario && !!Lingue);
  /* L'ALTEZZA SI MISURA UNA VOLTA PER FORMA: `offsetHeight` costringe a impaginare
     tutta la pagina, e questa riga dipende solo dalla larghezza e da quante
     linguette ci sono. */
  useLayoutEffect(() => {
    const chiave = ce ? innerWidth + '|' + lista.length + '|' + sezioni : '';
    if (chiave && chiave === misurata) return;
    misurata = chiave;
    document.documentElement.style.setProperty('--sottonav-h', (riga.current ? riga.current.offsetHeight + 14 : 0) + 'px');
  });
  if (!ce) return null;
  return (
    <div className="testa-porta" ref={riga}>
      {sezioni ? <nav className={'segmenti sez-nav porta-nav tabs-fisse' + (lista.length === 2 ? ' tabs-due' : '')} aria-label={'Sezioni di ' + g.nome}>
        {lista.map((x) => {
          const vi = vistaById(x.id), qui = x.id === v;
          /* un rituale da fare adesso lo dice un punto sulla sua linguetta */
          return <a key={x.id} className={qui ? 'attivo' : ''} href={'#/' + x.id} aria-current={qui ? 'page' : undefined}>
            <span className="seg-ico"><Segno nome={x.icona || (vi && vi.icona)} acceso={qui} />{x.id === 'rituali' && !qui && !statoRituale(ritualeDellOra()).fatto ? <span className="att-badge att-badge-punto" aria-label="C’è un rituale da completare" /> : null}</span>
            <span className="seg-eti">{x.eti}</span></a>;
        })}
      </nav> : Lingue ? <Lingue /> : null}
      {v === 'profilo' ? null : <a className="casa-avatar nav-avatar" href="#/profilo" aria-label="Profilo">{(nomeMio() || 'Tu').charAt(0).toUpperCase()}</a>}
    </div>
  );
}
