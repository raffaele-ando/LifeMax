/* GLI ESPERIMENTI: una modifica, un prima, un dopo.

   Il paragrafo in cima resta, e gli altri no: un confronto A/B su una persona
   sola non si indovina guardando lo schermo, e senza sapere che i primi giorni
   servono come base non si capisce perché l'app chieda di aspettare. */
import { useEffect, useRef } from 'react';
import { LM } from '../../dati/dati';
import type { Esperimento, Verso } from '../../tipi/stato';
import { PrimaEDopo, fmtNum } from '../../grafica/Grafici';
import type { EsitoProva } from '../../grafica/Grafici';
import { illoFlask } from '../../grafica/illustrazioni';
import { Segno } from '../../componenti/componenti';
import { SceltaArea } from '../../componenti/aree';
import { Vuoto } from '../../componenti/Vuoto';
import { areaById, areaNuova } from '../../app/righe';
import { schermo } from '../../app/stato';
import type { ModuloEsperimento } from '../../app/stato';
import { toast } from '../../app/messaggi';
import { render } from '../../app/app';

/* IL MODULO SOPRAVVIVE A UN RIDISEGNO: quello che c'è scritto vive in
   `schermo.formExp`. La pagina si ridisegna da sé quando risponde l'account o
   arriva qualcosa dal cloud, e chi aveva scritto mezza domanda non la perde. */
const moduloNuovo = (): ModuloEsperimento => ({ nome: '', int: '', area: areaNuova(), metrica: '', durata: '14-14', lez: null });
const apriModulo = () => { schermo.formExp = moduloNuovo(); render(); };

function Modulo({ m }: { m: ModuloEsperimento }) {
  const zona = useRef<HTMLDivElement>(null), nome = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (zona.current) zona.current.scrollIntoView({ block: 'nearest' });
    if (!m.nome && nome.current) nome.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tieni = (k: 'nome' | 'int' | 'area' | 'metrica' | 'durata') => (e: { currentTarget: { value: string } }) => { m[k] = e.currentTarget.value; };
  const crea = () => {
    if (!m.nome.trim()) { toast('Scrivi il nome dell’esperimento.', 0, 'flask'); return; }
    /* «14-14»: giorni di base e giorni di prova */
    const [prima, dopo] = m.durata.split('-').map(Number), oggi = LM.todayKey();
    LM.creaEsperimento({
      nome: m.nome.trim(), intervento: m.int.trim(), areaId: m.area, lezioneId: m.lez,
      metrica: m.metrica || (LM.METRICHE_ESPERIMENTO[0] ? LM.METRICHE_ESPERIMENTO[0].id : ''),
      inizioBaseline: LM.addDays(oggi, -(prima || 14)), inizioIntervento: oggi, fine: LM.addDays(oggi, dopo || 14)
    });
    schermo.formExp = null;
    toast('Esperimento avviato.', 0, 'flask');
    render();
  };
  return (
    <div className="card mt" ref={zona}>
      <h2>Nuovo esperimento</h2>
      <label className="campo" htmlFor="exp-nome">Cosa vuoi scoprire</label>
      <input type="text" id="exp-nome" ref={nome} defaultValue={m.nome} placeholder="Per esempio: studio meglio in biblioteca?" onInput={tieni('nome')} />
      <label className="campo" htmlFor="exp-int">La modifica che vuoi testare</label>
      <input type="text" id="exp-int" defaultValue={m.int} placeholder="Per esempio: studiare in biblioteca" onInput={tieni('int')} />
      <div className="griglia griglia-3 mt-s">
        <div><label className="campo" htmlFor="exp-metrica">Cosa misuri</label>
          <select id="exp-metrica" defaultValue={m.metrica || undefined} onChange={tieni('metrica')}>
            {LM.METRICHE_ESPERIMENTO.map((x) => <option value={x.id} key={x.id}>{x.nome}</option>)}
          </select></div>
        <div><label className="campo" htmlFor="exp-area">Area (facoltativa)</label><SceltaArea id="exp-area" area={m.area} onScegli={(a) => { m.area = a; }} /></div>
        <div><label className="campo" htmlFor="exp-durata">Durata</label>
          <select id="exp-durata" defaultValue={m.durata} onChange={tieni('durata')}>
            <option value="7-14">7 giorni prima, 14 con la modifica</option>
            <option value="14-14">14 giorni prima, 14 con la modifica</option>
            <option value="14-21">14 giorni prima, 21 con la modifica</option>
          </select></div>
      </div>
      <div className="riga-flex mt">
        <button className="btn btn-primario" id="exp-crea" onClick={crea}><Segno nome="flask" /> Avvia esperimento</button>
        <button className="btn btn-ghost" id="exp-annulla" onClick={() => { schermo.formExp = null; render(); }}>Annulla</button>
      </div>
    </div>
  );
}

/* la riga imparata da cui è nato un esperimento, se c'è ancora */
const lezDi = (e: Esperimento) => (e.lezioneId ? LM.trovaLezione(e.lezioneId) : null);

/* IL RISULTATO DIVENTA UNA RIGA. Un esperimento che finisce e resta un grafico
   non serve a niente il mese dopo: quello che uno vuole ritrovare è la frase, con
   scritto che quella l'ha misurata. Se è nato da una riga, si aggiorna QUELLA.
   Tutte le misure sono «più è meglio», quindi il verso lo decide il segno. */
function salvaEsito(e: Esperimento, diff: number): void {
  const verso: Verso = diff > 0 ? 'si' : 'no', ico = verso === 'si' ? 'funziona' : 'nonFunziona', l = lezDi(e);
  if (l) {
    LM.modificaLezione(l.id, { verso, forza: 'misurato', espId: e.id });
    toast('Scoperta aggiornata.', 0, ico);
  } else {
    const nuova = LM.aggiungiLezione(e.intervento || e.nome, verso, { forza: 'misurato', areaId: e.areaId, espId: e.id });
    if (nuova) LM.creaLegameEsperimento(e.id, nuova.id);
    toast('Scoperta salvata in «' + (verso === 'si' ? 'Funziona' : 'Non funziona') + '», con l’etichetta «misurato».', 0, ico);
  }
  render();
}

function Verdetto({ e, esito }: { e: Esperimento; esito: EsitoProva }) {
  const { baseline: a, intervento: b, effetto } = esito;
  if (a.n < 2 || b.n < 2 || a.media === null || b.media === null) {
    return <div className="exp-verdetto"><Segno nome="attesa" /><span>Dati non ancora sufficienti. Servono almeno due giorni con un dato in ogni fase.</span></div>;
  }
  const diff = b.media - a.media, forte = Math.abs(effetto ?? 0);
  const forza = forte < 0.2 ? 'trascurabile' : forte < 0.5 ? 'piccola' : forte < 0.8 ? 'media' : 'grande';
  return <>
    <div className="exp-verdetto"><Segno nome="confronto" />
      <span>Prima: media <b>{fmtNum(a.media)}</b> in {a.n} giorni. Con la modifica: media <b>{fmtNum(b.media)}</b> in {b.n} giorni. Differenza: <b>{(diff > 0 ? '+' : '') + fmtNum(diff)}</b>{effetto !== null ? <>, <b>{forza}</b></> : null}.
        <br /><small>Questo risultato è un indizio, non una prova. Per confermarlo, ripeti l’esperimento.</small></span>
    </div>
    <div className="riga-flex mt-s">
      <button className="btn btn-mini" data-expsalva={e.id} onClick={() => salvaEsito(e, diff)}><Segno nome={diff > 0 ? 'funziona' : 'nonFunziona'} /> {
        lezDi(e) ? 'Segna la scoperta come misurata' : diff > 0 ? 'Salva in «Funziona»' : 'Salva in «Non funziona»'}</button>
    </div>
  </>;
}

function SchedaEsperimento({ e, i }: { e: Esperimento; i: number }) {
  const esito = LM.risultatiEsperimento(e), m = LM.METRICHE_ESPERIMENTO.find((x) => x.id === e.metrica);
  const daUnoACinque = m && m.fonte !== 'minuti' && m.fonte !== 'xp';
  return (
    <div className="card exp-card" style={{ '--i': i }}>
      <div className="exp-testa">
        <h2>{e.nome}</h2>
        <span className="chip">{e.stato === 'attivo' ? <><span className="punto-vivo" /> attivo</> : <><Segno nome="concluso" dim={13} /> concluso</>}</span>
        <span className="chip">{(m ? m.nome : e.metrica) + (e.areaId ? ' · ' + areaById(e.areaId).nome : '')}</span>
      </div>
      {e.intervento ? <div className="sotto" style={{ margin: 0 }}>La modifica: {e.intervento}</div> : null}
      <PrimaEDopo id={'exp-chart-' + i} esito={esito} titolo={'Esperimento ' + e.nome} min={0}
        max={daUnoACinque ? 5 : undefined} tacche={daUnoACinque ? [1, 3, 5] : undefined} />
      <Verdetto e={e} esito={esito} />
    </div>
  );
}

export function Esperimenti() {
  const lista = LM.load().esperimenti, m = schermo.formExp;
  const zona = <div id="form-exp-zona">{m ? <Modulo m={m} key={m.lez || 'nuovo'} /> : null}</div>;
  const spiega = <div className="sotto" style={{ margin: 0 }}>Un esperimento ha due fasi. Nella prima registri i dati senza cambiare niente. Nella seconda provi la modifica. Alla fine l’app confronta le due medie.</div>;
  const griglia = { className: 'griglia mt', id: 'lista-exp', style: { gap: '16px' } };
  /* con la lista vuota tutto sta in un riquadro solo, e il pulsante una volta
     sola, dentro il vuoto che spiega cosa manca */
  if (!lista.length) return (
    <div className="card">{spiega}{zona}
      <div {...griglia}><Vuoto illo={illoFlask} titolo="Nessun esperimento." frase="Per esempio, verifica se fare sport al mattino ti aiuta a concentrarti."
        tasto={<button className="btn btn-primario" id="btn-primo-exp" onClick={apriModulo}><Segno nome="plus" /> Crea il primo esperimento</button>} /></div>
    </div>
  );
  return <>
    <div className="card">{spiega}
      <div className="riga-flex mt-s"><button className="btn btn-mini" id="btn-nuovo-exp" onClick={apriModulo}><Segno nome="plus" /> Nuovo esperimento</button></div>
    </div>
    {zona}
    <div {...griglia}>{lista.map((e, i) => <SchedaEsperimento e={e} i={i} key={e.id} />)}</div>
  </>;
}
