import type { NomeSegno } from '../../grafica/icone';
import { useEffect, useRef } from 'react';
import { LM } from '../../dati/dati';
import type { Nota, Stato } from '../../tipi/stato';
import { Segno } from '../../componenti/Segno';
import { Etichetta } from '../../componenti/Testa';
import { areeAttive, areaNuova } from '../../app/aree';
import { schermo } from '../../app/stato';
import { animaIngresso } from '../../app/fogli';
import { conAnnulla, toast } from '../../app/messaggi';
import { aggiornaNav } from '../../app/navigazione';
import { render } from '../../app/app';

/* ---------------------------------------------------------------- DA SISTEMARE
   Il lavoro è svuotare una coda: per ogni nota, una decisione fra tre. */
const MOSTRA = 4;
type Esito = 'azione' | 'backlog' | 'scarta';
const PORTE: { fai: Esito; ico: NomeSegno; che: string; nota: string; piu: string }[] = [
  { fai: 'azione', ico: 'target', che: 'Oggi', nota: 'da fare oggi', piu: ' sm-porta-si' },
  { fai: 'backlog', ico: 'daFare', che: 'Da fare', nota: 'da fare più avanti', piu: '' },
  { fai: 'scarta', ico: 'trash', che: 'Scarta', nota: 'non serve', piu: ' sm-porta-no' }
];

export function DaSistemare({ st }: { st: Stato }) {
  const coda: Nota[] = st.inbox.slice().sort((a, b) => (b.creata || 0) - (a.creata || 0));
  const nota = coda[0];
  const resto = coda.slice(1);
  const campo = useRef<HTMLTextAreaElement>(null);
  const area = useRef<HTMLSelectElement>(null);

  /* il campo cresce con quello che ci scrivi: la stessa `adatta()` di prima */
  const adatta = () => {
    const t = campo.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  };
  useEffect(adatta, [nota ? nota.id : '']);

  if (!nota) return null;
  const quella = nota;
  const quando = new Date(quella.creata).toLocaleString('it-IT',
    { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  /* il testo si salva uscendo dal campo: nessun tasto «salva» per una
     correzione di due lettere */
  const salva = () => {
    const t = campo.current;
    if (!t) return;
    const v = t.value.replace(/\s+/g, ' ').trim();
    if (!v) { t.value = quella.testo; adatta(); return; }
    if (v !== quella.testo) LM.modificaInbox(quella.id, v);
  };

  /* Le tre porte, con gli stessi messaggi di prima — e «Scarta» passa da
     `conAnnulla`, che dà il tempo di rimettere a posto: scartare è l'unica
     delle tre che butta via qualcosa. */
  const decidi = (esito: Esito) => {
    const t = campo.current;
    const v = t ? t.value.replace(/\s+/g, ' ').trim() : '';
    if (v && v !== quella.testo) LM.modificaInbox(quella.id, v);
    const areaVal = area.current ? area.current.value : 'altro';

    const fatto = () => {
      LM.triageInbox(quella.id, esito, areaVal);
      aggiornaNav();
      if (!LM.load().inbox.length) {
        schermo.att.tab = 'dafare';
        render();
        toast('Nessuna nota da sistemare.', 0, 'check');
        return;
      }
      render();
      animaIngresso(document.getElementById('att-corpo'));
    };

    if (esito === 'scarta') { conAnnulla('Nota scartata.', 'trash', fatto); return; }
    toast(esito === 'azione' ? 'Nota aggiunta a Oggi.' : 'Attività aggiunta a «Da fare».',
      LM.XP_EVENTI.triage, esito === 'azione' ? 'arrowRight' : 'daFare');
    fatto();
  };

  return (
    <div className="sm-uno">
      <Etichetta testo="Da sistemare" ico="inbox" />
      {/* LA `key` QUI NON È UN DETTAGLIO: È QUELLO CHE C'È SCRITTO DENTRO.
          `defaultValue` vale solo al montaggio, e questa coda AVANZA: appena
          smisti una nota, React ridisegna con la nota dopo e riusa il nodo che
          sta nella stessa posizione — dentro ci resta il testo di quella di
          prima. Chi guarda vede la nota precedente al posto della nuova.
          E poi succede il peggio: `decidi()` legge il campo e, trovandolo
          diverso dal testo della nota, lo salva — cioè RIBATTEZZA la nota
          nuova col nome di quella appena smistata. Una coda intera diventa
          copie della prima. È un difetto vero e l'ha trovato chi usa l'app.
          Il codice di prima non ce l'aveva perché rifaceva tutto #vista a
          ogni giro: la casella era un elemento nuovo, e ripartiva dai dati.
          Con la chiave sull'id della nota il nodo rinasce, che è esattamente
          quello che succedeva prima. `prove/schermate/note-da-sistemare.ts` è la prova che lo
          pretende, nota per nota, fino a svuotare la coda. */}
      <div className="sm-nota">
        <textarea key={'t' + quella.id} className="sm-titolo" id="sm-testo" rows={1} aria-label="Testo della nota"
          ref={campo} defaultValue={quella.testo}
          onInput={adatta} onBlur={salva}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        <div className="sm-meta">
          <select key={'a' + quella.id} id="sm-area" className="sm-area-sel" aria-label="Area"
            ref={area} defaultValue={quella.areaSug || areaNuova()}>
            {areeAttive().map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
          <span className="sm-quando">aggiunta {quando}</span>
        </div>
      </div>

      <div className="sm-scelte" role="group" aria-label="Cosa vuoi fare con questa nota">
        {PORTE.map((p) => (
          <button key={p.fai} className={'sm-porta' + p.piu} data-fai={p.fai} onClick={() => decidi(p.fai)}>
            <span className="sm-porta-ico"><Segno nome={p.ico} dim={18} /></span>
            <span className="sm-porta-che">{p.che}</span>
            <span className="sm-porta-nota">{p.nota}</span>
          </button>
        ))}
      </div>

      {resto.length ? <>
        <Etichetta testo="Altre note da sistemare" conta={resto.length} />
        <div className="sm-coda">
          {resto.slice(0, MOSTRA).map((x) => <p key={x.id}>{x.testo}</p>)}
          {resto.length > MOSTRA &&
            <p className="sm-coda-piu">e {resto.length - MOSTRA === 1 ? 'un’altra' : 'altre ' + (resto.length - MOSTRA)}</p>}
        </div>
      </> : <p className="lista-nota">È l’ultima nota da sistemare.</p>}
    </div>
  );
}
