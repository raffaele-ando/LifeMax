/* RITUALI — cinque momenti della giornata, a fisarmonica.

   Alla prima apertura è aperto quello dell'ora; dopo vale quello che hai
   deciso tu. Le sezioni aperte restano aperte: aprirne una non chiude le
   altre, perché la mattina si guarda il piano e la sera la review, e a volte
   tutte e due.

   React possiede la struttura e quali sezioni sono aperte; il contenuto di
   ognuna lo disegna `disegnaCorpiRituali()` — sono cinque schermate intere,
   e devono essere le stesse. */
import { useEffect, useRef } from 'react';
import { usaLM } from '../componenti/usaLM';
import { Segno, Testa } from '../componenti/componenti';
import { schermo } from '../app/stato';
import { GRUPPI_RIT, RITUALI, ritualeDellOra, statoRituale, disegnaCorpiRituali } from '../app/viste/rituali';
import { giroDiDisegno, render } from '../app/app';
import type { Rituale } from '../app/viste/rituali';

function Riga({ r, adesso, aperto, onApri }: {
  r: Rituale; adesso: string; aperto: boolean;
  onApri: (id: string, bottone: HTMLElement) => void;
}) {
  const st = statoRituale(r.id);
  return (
    <section className={'rit-blocco' + (aperto ? ' aperto' : '') + (r.id === adesso ? ' ora' : '')} data-rit={r.id}>
      <button className="rit-riga" data-sub={r.id} aria-expanded={aperto}
        aria-controls={'corpo-rit-' + r.id} onClick={(e) => onApri(r.id, e.currentTarget)}>
        <span className="rit-ico"><Segno nome={r.ico} /></span>
        <span className="rit-nome">
          {r.nome}
          {r.id === adesso ? <span className="solo-lettori"> · adesso</span> : null}
        </span>
        <span className={'rit-stato' + (st.fatto ? ' fatto' : '')}>
          <span className="rs-che">{st.fatto ? <><Segno nome="check" dim={13} />{' '}</> : null}{st.testo}</span>
          {st.dett ? <span className="rs-dett">{st.dett}</span> : null}
        </span>
        <span className={'rit-chevron' + (aperto ? ' aperta' : '')}><Segno nome="chevronGiu" /></span>
      </button>
      {aperto ? <div className="rit-corpo" id={'corpo-rit-' + r.id} /> : null}
    </section>
  );
}

export default function Rituali() {
  usaLM();
  const adesso = ritualeDellOra();

  /* la pagina parte chiusa: cinque righe, e apri quella che ti serve.
     Quello dell'ora lo apre già la scheda in Oggi. */
  if (!schermo.ritualiAperti) schermo.ritualiAperti = {};
  /* chi arriva da un collegamento apre quella sezione SENZA chiudere le altre */
  if (schermo.sottoRituale) {
    schermo.ritualiAperti[schermo.sottoRituale] = true;
    schermo.sottoRituale = null;
  }
  const aperti = schermo.ritualiAperti;

  /* I CORPI NON SI RIFANNO A OGNI RIDISEGNO, e questa riga è tutta la
     differenza fra tenere quello che stai scrivendo e buttarlo via.

     I corpi dei rituali li scrive `disegnaCorpiRituali` con `innerHTML`:
     React quei nodi non li tocca — in JSX sono `div` vuoti — quindi
     sopravvivono a un suo ridisegno da soli. Quello che li cancellava era
     questo effetto, che girava a OGNI commit: bastava che `aggiungiLezione`
     mandasse `lm:change` (il tasto «Salvala fra le Scoperte» sotto alla
     review della sera) e la review appena scritta, non ancora salvata,
     spariva dal campo.

     Nel codice di prima non succedeva perché le due strade erano separate:
     `render()` rifaceva la schermata, mentre l'ascoltatore di `lm:change`
     aggiornava SOLO la colonna degli stati. Qui la colonna la disegna React
     e si aggiorna da sé a ogni ridisegno; i corpi si rifanno quando cambia
     il giro di `render()` o quando si apre o chiude una sezione — cioè
     quando c'è un contenitore nuovo e vuoto da riempire.
     `prove/schermate/scoperte.js` è la prova che lo pretende. */
  const chiave = giroDiDisegno() + '|' + Object.keys(aperti).sort().join(',');
  const disegnati = useRef('');
  useEffect(() => {
    if (disegnati.current === chiave) return;
    disegnati.current = chiave;
    disegnaCorpiRituali();
  });

  const apri = (id: string, bottone: HTMLElement) => {
    /* la riga resta dove sta: si tiene la sua posizione, così aprire una
       sezione in fondo non fa saltare la pagina sotto il dito */
    const primaY = bottone.getBoundingClientRect().top;
    if (aperti[id]) delete aperti[id]; else aperti[id] = true;
    render();
    requestAnimationFrame(() => {
      const nuova = document.querySelector<HTMLElement>('.rit-riga[data-sub="' + id + '"]');
      if (!nuova) return;
      const delta = nuova.getBoundingClientRect().top - primaY;
      if (delta) window.scrollBy(0, delta);
      nuova.focus({ preventScroll: true });
    });
  };

  return (<>
    <Testa titolo="Rituali" giaNellaNav />
    {/* un <Fragment> con la chiave, non un <div>: un contenitore in più —
        anche invisibile al layout — è un elemento in più nell'albero */}
    {/* un gruppo solo: tre etichette per cinque righe erano più titoli che contenuto */}
    <div className="rit-gruppo">
      {GRUPPI_RIT.flatMap((g) => g.ids).map((id) => {
        const r = RITUALI.find((x) => x.id === id);
        return r ? <Riga key={id} r={r} adesso={adesso} aperto={!!aperti[id]} onApri={apri} /> : null;
      })}
    </div>
  </>);
}
