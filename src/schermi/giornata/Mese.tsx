/* IL MESE: un cerchio per giorno, e sotto le cose del giorno che tocchi. Per
   spostare una cosa si preme «Sposta» e poi si tocca il giorno d'arrivo: niente da
   trascinare sotto il dito. */
import { useState } from 'react';
import { LM } from '../../dati/dati';
import { giorno as comeGiorno } from '../../tipi/stato';
import type { Giorno } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { areaById } from '../../app/righe';
import { schermo } from '../../app/stato';
import { etichettaGiorno } from '../../app/tempo';
import { render } from '../../app/app';
import { apriItemGiornata } from '../../app/viste/giornata';
import { AnelloGiorno } from './AnelloGiorno';
import { apriGiorno } from './Griglia';
import { Navigatore } from './Navigatore';
import { Spostando, sposta } from './Settimana';

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/* il giorno scelto resta quello anche uscendo e tornando */
let scelto: Giorno | null = null;

function delGiorno(k: Giorno) {
  const az = LM.azioniDelGiorno(k), ab = LM.snapshot().abitudini.filter((h) => LM.abitudinePrevista(h, k));
  return { az, ab, tot: az.length + ab.length, azFatte: az.filter((a) => a.done).length, fatte: az.filter((a) => a.done).length + ab.filter((h) => h.fatti[k]).length };
}

function Riga({ id, tipo, k, testo, sotto, colore, ok, onSposta }: {
  id: string; tipo: 'azione' | 'abitudine'; k: Giorno; testo: string; sotto: React.ReactNode; colore: string; ok: boolean; onSposta?: () => void;
}) {
  const az = tipo === 'azione';
  return (
    <div className={'lista-riga me-riga' + (ok ? ' fatta' : '')}>
      <button className="lista-apri" {...{ [az ? 'data-me-az' : 'data-me-ab']: id }} onClick={() => apriItemGiornata(k, id, tipo, k <= LM.todayKey())}>
        <span className={'me-pallino' + (az ? '' : ' abit')} style={{ '--c-area': colore }} />
        <span className="lista-corpo"><span className="lista-tit">{testo}</span><span className="lista-sub">{sotto}</span></span></button>
      {az && !ok ? <button className="sp-link me-sposta" data-me-sposta={id} onClick={onSposta}>Sposta</button> : null}
    </div>
  );
}

export function Mese() {
  const [portando, porta] = useState<string | null>(null), oggi = LM.todayKey(), s = LM.snapshot();
  const prefisso = schermo.giornataAncora.slice(0, 7), anno = +prefisso.slice(0, 4), mese = +prefisso.slice(5) - 1;
  if (!scelto || scelto.slice(0, 7) !== prefisso) scelto = oggi.slice(0, 7) === prefisso ? oggi : comeGiorno(prefisso + '-01');
  const sel = scelto, primo = new Date(anno, mese, 1), parte = 1 - (primo.getDay() + 6) % 7;
  /* cinque settimane, e i giorni del mese che non ci stanno */
  const quante = Math.max(35, new Date(anno, mese + 1, 0).getDate() - parte + 1);
  const giorni = Array.from({ length: quante }, (_, i) => LM.dayKey(new Date(anno, mese, parte + i)));
  const dentro = giorni.filter((k) => k.slice(0, 7) === prefisso), cosa = portando ? s.azioni.find((a) => a.id === portando) : null;
  const tocca = (k: Giorno) => () => {
    /* UN GIORNO GRIGIO PORTA AL SUO MESE, e il giorno resta quello */
    if (k.slice(0, 7) !== prefisso) schermo.giornataAncora = k;
    if (portando) { sposta(portando, k); porta(null); }
    scelto = k; render();
  };
  const g = delGiorno(sel), tardi = (o: string | null | undefined) => o || '99';
  const righe = [
    ...g.ab.map((h) => { const o = LM.oraAbitudine(h, sel); return { o, el: <Riga key={h.id} id={h.id} tipo="abitudine" k={sel} testo={h.testo} ok={!!h.fatti[sel]} colore={LM.coloreArea(areaById(h.areaId))} sotto={<><Segno nome="refresh" dim={11} />{' Abitudine' + (o ? ' · ' + o : '')}</>} /> }; }),
    ...g.az.map((a) => { const ar = areaById(a.areaId); return { o: a.ora, el: <Riga key={a.id} id={a.id} tipo="azione" k={sel} testo={a.testo} ok={a.done} colore={LM.coloreArea(ar)} sotto={ar.nome + (a.ora ? ' · ' + a.ora : '')}
      onSposta={() => { porta(a.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} /> }; })
  ].sort((x, y) => (tardi(x.o) < tardi(y.o) ? -1 : tardi(x.o) > tardi(y.o) ? 1 : 0));
  return <>
    <Navigatore orizz="mese" da={schermo.giornataAncora} testo={MESI[mese] + ' ' + anno} />
    {cosa ? <Spostando id="me-annulla" testo={cosa.testo} onAnnulla={() => porta(null)} />
      : <div className="me-somma"><span><b>{dentro.filter((k) => LM.giornoAttivo(k)).length}</b> giorni attivi</span><span><b>{dentro.reduce((n, k) => n + delGiorno(k).azFatte, 0)}</b> attività fatte</span></div>}
    <div className="card me-carta">
      <div className="me-dow">{['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((x, i) => <span key={i}>{x}</span>)}</div>
      <div className="me-griglia">
        {giorni.map((k) => {
          const q = delGiorno(k);
          return (
            <button key={k} className={'me-g' + (k.slice(0, 7) !== prefisso ? ' fuori' : '') + (k === sel ? ' sel' : '') + (portando ? ' bersaglio' : '')} data-me-g={k} onClick={tocca(k)}
              aria-label={LM.weekdayShort(k) + ' ' + LM.fmtShort(k) + (q.tot ? ', ' + q.fatte + ' di ' + q.tot + ' fatte' : '')}>
              <AnelloGiorno quota={k > oggi || !q.tot ? 0 : q.fatte / q.tot} num={+k.slice(8)} cls={(k === oggi ? 'oggi' : '') + (k > oggi ? ' futuro' : '')} />
              <span className="me-punti">{q.az.filter((a) => !a.done).slice(0, 3).map((a) => <i key={a.id} style={{ background: LM.coloreArea(areaById(a.areaId)) }} />)}{s.backlog.some((b) => b.scadenza === k) ? <b /> : null}</span>
            </button>
          );
        })}
      </div>
    </div>
    <div className="me-giorno">
      <div className="me-giorno-testa"><h2>{etichettaGiorno(sel)}</h2><button className="sp-link" id="me-apri" onClick={apriGiorno(sel)}>Apri il giorno <Segno nome="chevronGiu" dim={13} /></button></div>
      {righe.length ? <div className="lista">{righe.map((x) => x.el)}</div> : <div className="me-vuoto">Nessuna attività in programma.</div>}
    </div>
  </>;
}
