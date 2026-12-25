/* LA RIGA DI UN'ATTIVITÀ, una sola in tutta l'app: comando a sinistra, titolo
   (più una riga sotto solo se ha qualcosa da dire), «Oggi» a destra. L'area la
   dice la sua icona davanti al titolo, non una striscia di colore. */
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { LM } from '../../dati/dati';
import type { Attivita } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { SegnoArea } from '../../componenti/aree';
import { areaById } from '../../app/righe';
import { conAnnulla, toast } from '../../app/messaggi';
import { aggiornaNav } from '../../app/navigazione';
import { etichettaGiorno, scadInfo } from '../../app/tempo';
import { render } from '../../app/app';
import { apriScheda } from '../../app/viste/attivita';

function segnaFatta(b: Attivita): void {
  conAnnulla('Attività completata.', 'check', () => {
    const a = LM.backlogInOggi(b.id);
    if (a) LM.completaAzione(a.id);
  });
  render();
}
function portaInOggi(b: Attivita): void {
  if (b.steps && b.steps.length) {
    const passo = LM.prossimoPassoInOggi(b.id);
    toast(passo ? 'Prossimo passo aggiunto a Oggi.' : 'Nessun passo da aggiungere: sono tutti pianificati o completati.', 0, passo ? 'arrowRight' : 'check');
  } else {
    LM.backlogInOggi(b.id);
    toast('Attività aggiunta a Oggi.', 0, 'arrowRight');
  }
  aggiornaNav(); render();
}

export function RigaAttivita({ b, motivo, da }: { b: Attivita; motivo?: string | undefined; da?: string | undefined }) {
  const passi = (b.steps || []).length > 0, av = passi ? LM.avanzamentoProgetto(b) : null;
  const pianificate = LM.snapshot().azioni.filter((a) => !a.done && a.data >= LM.todayKey() &&
    (passi ? a.passoDi && a.passoDi.b === b.id : a.passoDi === null && a.testo === b.testo)).sort((x, y) => (x.data < y.data ? -1 : 1));
  const sotto: ReactNode[] = [];
  /* i passi stanno sotto il nome, non accanto: accanto gli toglievano un terzo
     della riga e sul telefono il titolo andava a capo tre volte */
  if (av) sotto.push(<span>{av.fatti + ' di ' + av.tot + ' passi'}</span>);
  if (b.scadenza) {
    const si = scadInfo(b.scadenza);
    sotto.push(<span className={'sub-scad ' + si.cls}>{(si.d < 0 ? 'scaduta ' : 'scade ') + si.testo}</span>);
  }
  const prima = pianificate[0];
  if (prima) sotto.push(<span className="sub-agenda">{passi && pianificate.length > 1 ? pianificate.length + ' passi pianificati' : 'pianificata per ' + etichettaGiorno(prima.data).toLowerCase()}</span>);
  /* il motivo si scrive solo se dice qualcosa che la riga non dice già */
  if (!sotto.length && motivo && !passi && !(da === 'scadenza' && b.scadenza)) sotto.push(<span>{motivo}</span>);
  return (
    <div className={'lista-riga att-riga' + (b.mancata ? ' mancata-riga' : '')} data-bid={b.id}>
      {/* chi è diviso in passi non si spunta in un colpo: allo stesso posto ha un
          anello che dice a che punto è, dentro al tasto che apre la scheda */}
      {passi ? null : <button className="spunta-tonda" data-bkfatta={b.id} aria-label={'Segna come fatta ' + b.testo} onClick={() => segnaFatta(b)} />}
      <button className="lista-apri" data-bkapri={b.id} aria-label={'Apri ' + b.testo} onClick={() => apriScheda(b.id)}>
        {av ? <span className="spunta-passi" aria-hidden="true" style={{ '--p': av.tot ? av.fatti / av.tot : 0 }} /> : null}
        <span className="lista-corpo">
          <span className="lista-tit">
            {b.pin ? <span className="tit-pin" title="Fissata in alto"><Segno nome="pin" dim={11} /></span> : null}
            <SegnoArea area={areaById(b.areaId)} piu="tit-area" />{b.testo}
          </span>
          {sotto.length ? <span className="lista-sub">{sotto.map((x, i) => <Fragment key={i}>{i ? ' · ' : null}{x}</Fragment>)}</span> : null}
        </span>
      </button>
      {/* «PORTA IN OGGI» NON È UNA SPUNTA: a sinistra, quadrato, tutti lo
          prendevano per quella. Sta a destra, con scritto cosa fa. */}
      <button className="va-oggi" data-bkoggi={b.id} aria-label={(passi ? 'Sposta in Oggi il prossimo passo di ' : 'Sposta in Oggi ') + b.testo} onClick={() => portaInOggi(b)}>
        <Segno nome="plus" dim={13} /><span>Oggi</span></button>
    </div>
  );
}
