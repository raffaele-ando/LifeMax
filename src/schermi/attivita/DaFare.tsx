/* DA FARE: una lista sola e una fila di filtri. */
import { useEffect, useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import { giorno as comeGiorno } from '../../tipi/stato';
import type { Attivita, Stato } from '../../tipi/stato';
import { illoInbox, illoLente } from '../../grafica/illustrazioni';
import { Riga, Segno } from '../../componenti/componenti';
import { SceltaArea } from '../../componenti/aree';
import { RigaAggiunta } from '../../componenti/RigaAggiunta';
import { Vuoto } from '../../componenti/Vuoto';
import { areaById, areaNuova } from '../../app/righe';
import { schermo } from '../../app/stato';
import { toast } from '../../app/messaggi';
import { aggiornaNav } from '../../app/navigazione';
import { apriFoglio } from '../../app/iscrizioni';
import { etichettaGiorno } from '../../app/tempo';
import { render } from '../../app/app';
import { progetto, proposte, rispondi } from '../../ponte/ponte';
import { RigaAttivita } from './RigaAttivita';

const att = schermo.att;
/* quante ne mostra il gruppo «Altre» prima di chiedere se vuoi le altre */
const MURO = 12;

/* i due filtri che non sono aree */
const areaFiltro = () => (att.area === 'tutte' || att.area === 'data' || att.area === 'progetti' ? null : att.area);
function passaFiltro(b: Attivita): boolean {
  if (att.area === 'data') return !!b.scadenza;
  if (att.area === 'progetti') return !!(b.steps && b.steps.length);
  return true;
}
function nomeFiltro(): string {
  if (att.area === 'data') return 'Con una data';
  if (att.area === 'progetti') return 'Progetti';
  return att.area === 'tutte' ? 'Tutte' : areaById(att.area).nome;
}

/* Le opzioni compaiono mentre scrivi, su una riga sola: si capiscono senza
   un'etichetta sopra. */
function Nuova() {
  const oggi = LM.todayKey(), base = areaFiltro() || areaNuova();
  const [quando, vedi] = useState(''), [area, mettiArea] = useState('');
  /* anche in `scelto`: chi tocca e invia nello stesso istante arriva prima del
     ridisegno */
  const scelto = useRef({ quando: '', area: '' });
  const scegli = (k: string) => { scelto.current.quando = k; vedi(k); };
  const aggiungi = (testo: string) => {
    const s = scelto.current, nuova = LM.aggiungiBacklog(testo, s.area || base);
    if (s.quando) {
      const g = comeGiorno(s.quando);
      LM.backlogInOggi(nuova.id, g);
      toast('«' + testo + '» pianificata ' + etichettaGiorno(g).toLowerCase() + '.', 0, 'calendar');
    } else toast('«' + testo + '» aggiunta a «Da fare».', 0, 'lista');
    scegli('');
    aggiornaNav(); render();
  };
  const giorni: [string, string][] = [[oggi, 'Oggi'], [LM.addDays(oggi, 1), 'Domani'], ['', 'Senza data']];
  return (
    <RigaAggiunta id="agg-bk" segnaposto="Nuova attività" onInvio={aggiungi}>
      {giorni.map(([k, eti]) => <button type="button" key={eti} className={'q-chip' + (quando === k ? ' on' : '')} data-nuovoq={k} onClick={() => scegli(k)}>{eti}</button>)}
      <SceltaArea key={base} id="agg-bk-area" area={area || base} piu="agg-sel-area" onScegli={(a) => { scelto.current.area = a; mettiArea(a); }} />
    </RigaAggiunta>
  );
}

/* LE PROPOSTE DEL SECOND BRAIN. Stanno sopra l'elenco e fuori dai dati:
   diventano attività solo con un sì. Al massimo tre: è un invito, non una
   seconda coda da svuotare. */
function DalSecondBrain() {
  const [, ridisegna] = useState(0);
  useEffect(() => {
    const via = () => ridisegna((n) => n + 1);
    window.addEventListener('lm:ponte', via);
    return () => window.removeEventListener('lm:ponte', via);
  }, []);
  const voci = proposte().slice(0, 3);
  if (!voci.length) return null;
  return (<div id="dal-second-brain">
    <div className="lista-eti"><Segno nome="lightbulb" dim={11} />Proposte dal second brain</div>
    <div className="lista">
      {voci.map((p) => {
        const pr = progetto(p.progetto);
        return (
          <Riga key={p.id} mestiere="ferma" piu="sb-riga" titolo={p.testo} sotto={pr ? pr.titolo : undefined} coda={<>
            <button className="btn btn-mini btn-ghost" onClick={() => rispondi(p, false)}>Ignora</button>
            <button className="btn btn-mini btn-tinta" onClick={() => { rispondi(p, true); toast('Attività aggiunta a «Da fare».', 0, 'lista'); aggiornaNav(); }}>Aggiungi</button>
          </>} />
        );
      })}
    </div>
  </div>);
}

/* un gruppo che si apre toccando il suo titolo */
function Apribile({ titolo, quanti, aperto, dati, onTocca }: { titolo: string; quanti: number; aperto: boolean; dati: Record<string, string>; onTocca: () => void }) {
  return <button className="lista-eti lista-eti-btn" {...dati} aria-expanded={aperto} onClick={onTocca}>{titolo} <span>{quanti}</span>
    <span className={'lista-chev' + (aperto ? ' aperta' : '')}><Segno nome="chevronGiu" /></span></button>;
}

/* I PROGETTI FINITI NON SPARISCONO: stanno in fondo, in un gruppo chiuso, con i
   passi che avevano. «Riapri» li rimette fra le cose da fare. */
function Completate() {
  const l = LM.completate(), aperto = att.completateAperte;
  if (!l.length) return null;
  return <>
    <Apribile titolo="Completate" quanti={l.length} aperto={aperto} dati={{ 'data-completate': '1' }} onTocca={() => { att.completateAperte = !aperto; render(); }} />
    <div className="lista" hidden={!aperto}>
      {aperto ? l.map((v) => {
        const b = v.dato as Attivita, n = (b.steps || []).length;
        return <Riga key={v.id} mestiere="ferma" titolo={b.testo}
          sotto={new Date(v.ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) + (n ? ' · ' + n + (n === 1 ? ' passo' : ' passi') : '')}
          coda={<button className="btn btn-mini btn-ghost" data-riapri={v.id} onClick={() => {
            LM.ripristinaArchivio(v.id); toast('Attività riaperta.', 0, 'lista'); aggiornaNav(); render();
          }}>Riapri</button>} />;
      }) : null}
    </div>
  </>;
}

type Voce = ReturnType<typeof LM.backlogPerImportanza>['ora'][number];
const righe = (voci: Voce[]) => voci.map((x) => <RigaAttivita key={x.b.id} b={x.b} motivo={x.i.motivo} da={x.i.da} />);

/* il gruppo «Altre» può essere lungo: si taglia, e il tasto resta sotto al dito */
function Altre({ voci }: { voci: Voce[] }) {
  const tasto = useRef<HTMLButtonElement>(null), lunga = voci.length > MURO, tutte = att.tutteAperte;
  const tocca = () => {
    const prima = tasto.current ? tasto.current.getBoundingClientRect().top : 0;
    att.tutteAperte = !tutte; render();
    requestAnimationFrame(() => {
      if (!tasto.current) return;
      const delta = tasto.current.getBoundingClientRect().top - prima;
      if (delta) window.scrollBy(0, delta);
      tasto.current.focus({ preventScroll: true });
    });
  };
  return <>
    <Titolo testo="Altre" quanti={voci.length} />
    <div className="lista lista-poi">{righe(lunga && !tutte ? voci.slice(0, MURO) : voci)}</div>
    {lunga ? <button ref={tasto} className={'lista-altre' + (tutte ? ' aperto' : '')} data-tutte="1" aria-expanded={tutte} onClick={tocca}>
      <Segno nome="chevronGiu" />{tutte ? ' Mostra solo le prime ' + MURO : ' Mostra le altre ' + (voci.length - MURO)}</button> : null}
  </>;
}
const Titolo = ({ testo, quanti }: { testo: string; quanti: number }) => <div className="lista-eti">{testo}{quanti > 1 ? <> <span>{quanti}</span></> : null}</div>;

/* L'ELENCO: due file per importanza, e il gruppo «Non attive oggi» che si apre. */
function Lista() {
  const g = LM.backlogPerImportanza({ areaId: areaFiltro() || 'tutte', tetto: 3 });
  const buona = (x: Voce) => passaFiltro(x.b) && !x.b.mancata;
  const ora = g.ora.filter(buona), poi = g.poi.filter(buona), ferme = g.parcheggio.filter(buona), aperto = att.parcheggioAperto;
  const perse = g.ora.concat(g.poi, g.parcheggio).some((x) => passaFiltro(x.b) && x.b.mancata);
  if (!ora.length && !poi.length && !ferme.length && !perse) {
    return <><p className="lista-nota">Nessuna attività in «{nomeFiltro()}».</p><Completate /></>;
  }
  return <>
    {ora.length ? <><Titolo testo="In evidenza" quanti={ora.length} /><div className="lista lista-ora">{righe(ora)}</div></> : null}
    {poi.length ? <Altre voci={poi} /> : null}
    {ferme.length ? <>
      <Apribile titolo="Non attive oggi" quanti={ferme.length} aperto={aperto} dati={{ 'data-parcheggio': '1' }} onTocca={() => { att.parcheggioAperto = !aperto; render(); }} />
      <div className="lista lista-parcheggio" hidden={!aperto}>{ferme.map((x) => <RigaAttivita key={x.b.id} b={x.b} motivo={x.i.motivo} />)}</div>
    </> : null}
    <Completate />
  </>;
}

function Risultati({ st, query, onVia }: { st: Stato; query: string; onVia: () => void }) {
  const q = query.trim().toLowerCase(), ris = st.backlog.filter((b) => b.testo.toLowerCase().includes(q));
  return <>
    <div className="lista-eti">{ris.length + (ris.length === 1 ? ' risultato' : ' risultati')}</div>
    {ris.length ? <div className="lista">{ris.map((b) => <RigaAttivita key={b.id} b={b} />)}</div>
      : <Vuoto illo={illoLente} titolo="Nessun risultato." frase={'Nessuna attività contiene «' + query.trim() + '».'}
        tasto={<button className="btn" data-viaricerca="" onClick={onVia}>Cancella ricerca</button>} />}
  </>;
}

export function DaFare({ st }: { st: Stato }) {
  const campo = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(att.query);
  const cerca = (v: string) => { att.query = v; setQ(v); };
  if (!st.backlog.length) {
    return (<>
      <Nuova key="nuova" />
      <DalSecondBrain />
      <div><Vuoto illo={illoInbox} titolo="Nessuna attività." frase={'Aggiungi un’attività' + (st.inbox.length ? ', o sistema le note in «Da sistemare».' : '.')} /></div>
      <div><Completate /></div>
    </>);
  }
  return (<>
    <Nuova key="nuova" />
    <DalSecondBrain />
    <div className="att-barra">
      {st.backlog.length >= 10 || q ? (
        <label className="att-cerca">
          <Segno nome="lente" />
          <input type="text" id="att-q" ref={campo} placeholder="Cerca" aria-label="Cerca un’attività" value={q} onChange={(e) => cerca(e.target.value)} />
        </label>
      ) : null}
      <button className={'att-filtro' + (att.area === 'tutte' ? '' : ' on')} id="att-filtro" aria-haspopup="dialog"
        onClick={() => apriFoglio('Mostra solo', 'filtri', { dopo: render })}>
        <Segno nome="imbuto" />
        <span>{nomeFiltro()}</span>
        <span className="lista-chev"><Segno nome="chevronGiu" /></span>
      </button>
    </div>
    <div id="dafare-lista">
      {q.trim() ? <Risultati st={st} query={q} onVia={() => { cerca(''); if (campo.current) campo.current.focus(); }} /> : <Lista />}
    </div>
  </>);
}
