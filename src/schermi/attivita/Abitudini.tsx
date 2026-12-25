/* ABITUDINI. Quelle di oggi con la spunta: prima chi ha un'ora, in ordine, poi
   quelle che si fanno quando capita, in fondo le fatte. Gli altri giorni e le
   finite stanno sotto, più piccole. */
import { segnoNoto } from '../../grafica/icone';
import { useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import { ora as comeOra } from '../../tipi/stato';
import type { Abitudine, Giorno, GiornoSettimana, Stato } from '../../tipi/stato';
import { IlloSettimana } from '../../grafica/Illustrazioni';
import { Segno } from '../../componenti/componenti';
import { SceltaArea } from '../../componenti/aree';
import { Giorni, TUTTI_I_GIORNI } from '../../componenti/Giorni';
import { RigaAggiunta } from '../../componenti/RigaAggiunta';
import { Vuoto } from '../../componenti/Vuoto';
import { areaById, areaNuova } from '../../app/aree';
import { feedbackSpunta, toast } from '../../app/messaggi';
import { render } from '../../app/app';
import { GIORNI_LAB, GIORNI_ORD, apriDettaglioAbitudine, riepilogoGiorni } from '../../app/viste/abitudini';

function CartaOggi({ h, oggi }: { h: Abitudine; oggi: Giorno }) {
  const ar = areaById(h.areaId), ora = LM.oraAbitudine(h, oggi), fatta = !!h.fatti[oggi], serie = LM.streakAbitudine(h);
  return (
    <div className={'ab-carta' + (fatta ? ' fatta' : '')} style={{ '--c-area': LM.coloreArea(ar) }}>
      <button className="ab-spunta" data-toggle-ab={h.id} aria-pressed={fatta} aria-label={(fatta ? 'Segna come da fare: ' : 'Segna come completata: ') + h.testo}
        onClick={(e) => { feedbackSpunta(e, LM.completaAbitudine(h.id), 'Abitudine completata', 'flame'); render(); }}><Segno nome="check" dim={13} /></button>
      <button className="ab-apri" data-abdett={h.id} onClick={() => apriDettaglioAbitudine(h.id, render)}>
        <span className="ab-nome">{h.testo}</span>
        <span className="ab-sub">{ora ? <><b className="ab-ora">{ora}</b><span className="ab-punto">·</span></> : null}<Segno nome={segnoNoto(ar.icona)} dim={11} />{ar.nome}
          {serie > 0 ? <span className="ab-serie"><Segno nome="flame" dim={11} piu="fiamma" />{serie}</span> : null}</span>
      </button>
    </div>
  );
}

/* un'abitudine di altri giorni: il nome e la settimana a lettere */
function RigaAltra({ h, finita }: { h: Abitudine; finita?: boolean }) {
  const suoi = h.giorni && h.giorni.length ? h.giorni : TUTTI_I_GIORNI;
  return (
    <button className={'ab-altra' + (finita ? ' finita' : '')} data-abdett={h.id} style={{ '--c-area': LM.coloreArea(areaById(h.areaId)) }}
      onClick={() => apriDettaglioAbitudine(h.id, render)}>
      <span className="ab-pallino" /><span className="ab-nome">{h.testo}</span>
      {finita ? <span className="ab-fine">finita</span>
        : <span className="ab-sett" aria-label={riepilogoGiorni(h.giorni)}>{GIORNI_ORD.map((d) => <i key={d} className={suoi.includes(d) ? 'si' : undefined}>{GIORNI_LAB[d]}</i>)}</span>}
    </button>
  );
}

/* Un riquadro solo, come la scheda dell'abitudine: i giorni in fila tonda, poi
   ora e area. L'ora si decide adesso, mentre l'intenzione è fresca. */
function Nuova() {
  const [giorni, mettiGiorni] = useState<GiornoSettimana[]>(TUTTI_I_GIORNI), [giro, rifai] = useState(0);
  const ora = useRef<HTMLInputElement>(null), area = useRef(''), base = areaNuova('salute');
  const quando = riepilogoGiorni(giorni);
  const aggiungi = (testo: string) => {
    const v = ora.current ? ora.current.value : '', o = v ? comeOra(v) : null;
    LM.aggiungiAbitudine(testo, area.current || base, giorni, { ora: o });
    toast('«' + testo + '» ' + quando + (o ? ' alle ' + o : '') + ', da oggi.', 0, 'refresh');
    /* la scelta valeva per quell'abitudine, non per la prossima */
    mettiGiorni(TUTTI_I_GIORNI); area.current = ''; rifai(giro + 1); render();
  };
  return (
    <RigaAggiunta id="agg-ab" segnaposto="Nuova abitudine" onInvio={aggiungi}>
      <div className="gr agg-gr" key={giro}>
        <div className="gr-riga"><span className="gr-eti">Giorni</span><span className="gr-fisso" id="agg-ab-quando">{quando.charAt(0).toUpperCase() + quando.slice(1)}</span></div>
        <div className="gr-riga gr-giorni" id="agg-ab-giorni"><Giorni scelti={giorni} onCambia={mettiGiorni} /></div>
        <label className="gr-riga" htmlFor="agg-ab-ora"><span className="gr-eti">Ora</span>
          <span className="gr-data"><input type="time" className="gr-val" id="agg-ab-ora" ref={ora} required aria-label="A che ora (facoltativo)" /><span className="gr-mai" aria-hidden="true">Nessuna</span></span></label>
        <label className="gr-riga" htmlFor="agg-ab-area"><span className="gr-eti">Area</span><SceltaArea id="agg-ab-area" area={base} piu="gr-val" onScegli={(a) => { area.current = a; }} /></label>
      </div>
    </RigaAggiunta>
  );
}

function Anello({ fatte, tutte }: { fatte: number; tutte: number }) {
  const giro = 2 * Math.PI * 26, piena = fatte === tutte;
  return (
    <div className={'ab-testa' + (piena ? ' piena' : '')}>
      <svg className="ab-anello" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26" className="ab-anello-fondo" />
        {fatte ? <circle cx="32" cy="32" r="26" className="ab-anello-pieno" strokeDasharray={(giro * fatte / tutte).toFixed(1) + ' ' + giro.toFixed(1)} transform="rotate(-90 32 32)" /> : null}
      </svg>
      <div className="ab-testa-testo">
        <b>{piena ? 'Tutte completate' : fatte + ' di ' + tutte}</b>
        <span>{piena ? 'per oggi' : 'oggi'}</span>
      </div>
    </div>
  );
}

export function Abitudini({ st }: { st: Stato }) {
  const tk = LM.todayKey(), oggi = LM.abitudiniDiOggi(), idOggi = new Set(oggi.map((h) => h.id));
  /* il posto: le fatte in fondo, poi con l'ora, in ordine */
  const posto = (h: Abitudine) => (h.fatti[tk] ? '3' : LM.oraAbitudine(h, tk) ? '1' + LM.oraAbitudine(h, tk) : '2');
  const perOra = (h: Abitudine) => h.ora || '~';
  const ordinate = oggi.slice().sort((x, y) => { const a = posto(x) + perOra(x), b = posto(y) + perOra(y); return a < b ? -1 : a > b ? 1 : 0; });
  const resto = st.abitudini.filter((h) => !idOggi.has(h.id)), finita = (h: Abitudine) => !!h.a && h.a < tk;
  const altre = resto.filter((h) => !finita(h)), finite = resto.filter(finita);
  return (<>
    {oggi.length ? <>
      <Anello fatte={oggi.filter((h) => !!h.fatti[tk]).length} tutte={oggi.length} />
      <div className="ab-oggi">{ordinate.map((h) => <CartaOggi h={h} oggi={tk} key={h.id} />)}</div>
    </> : st.abitudini.length ? <div className="vuoto">Nessuna abitudine oggi.</div>
      : <div><Vuoto illo={IlloSettimana} titolo="Nessuna abitudine." frase="Aggiungi un’abitudine semplice. Compare nei giorni che scegli." /></div>}
    <div className="ab-nuova"><Nuova /></div>
    {altre.length ? <>
      <div className="gr-titolo">Altri giorni</div>
      <div className="gr">{altre.map((h) => <RigaAltra h={h} key={h.id} />)}</div>
    </> : null}
    {finite.length ? (
      <details className="ab-finite">
        <summary className="gr-titolo">Terminate <span className="lista-eti-n">{finite.length}</span></summary>
        <div className="gr">{finite.map((h) => <RigaAltra h={h} finita key={h.id} />)}</div>
      </details>
    ) : null}
  </>);
}
