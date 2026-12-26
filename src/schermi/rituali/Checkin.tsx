/* CHECK-IN: energia, concentrazione e umore da 1 a 5, e com'è andata nei giorni. */
import { Tasto } from '../../componenti/Tasto';
import { useState } from 'react';
import type { MouseEvent } from 'react';
import { LM } from '../../dati/dati';
import { flyXp } from '../../gesti/animazioni';
import { PiuLinee } from '../../grafica/Grafici';
import { Segno } from '../../componenti/componenti';
import { schermo } from '../../app/stato';
import { toast } from '../../app/messaggi';
import { festa } from '../../app/suoni';
import { render } from '../../app/app';
import { DOMANDE, FACCE } from '../../app/viste/rituali';
import type { Voto } from '../../app/viste/rituali';

export function Checkin() {
  const diOggi = LM.load().checkins.filter((c) => c.data === LM.todayKey()).pop();
  const [rifai, mettiRifai] = useState(false);
  if (diOggi && !rifai) {
    return (
      <div className="ck-fatto">
        {DOMANDE.map((d) => <span className="ck-fatto-v" key={d.id}><i>{FACCE[diOggi[d.id] - 1]}</i>{d.eti}</span>)}
        <Tasto tipo="velato" misura="mini" id="ck-rifai" onClick={() => mettiRifai(true)}>Modifica</Tasto>
      </div>
    );
  }
  /* rifacendolo si parte da quello che avevi detto, non da zero */
  return <Scale partenza={diOggi ? { energia: diOggi.energia, focus: diOggi.focus, umore: diOggi.umore } : { energia: 0, focus: 0, umore: 0 }} />;
}

function Scale({ partenza: da }: { partenza: Record<Voto, number> }) {
  const [voti, metti] = useState(da), [partenza] = useState(da);
  /* si registra solo dopo aver toccato qualcosa: «Modifica» e basta non aggiunge un check-in */
  const pronto = voti !== partenza && !!(voti.energia && voti.focus && voti.umore);
  const salva = (e: MouseEvent<HTMLElement>) => {
    const xp = LM.registraCheckin(voti.energia, voti.focus, voti.umore), r = e.currentTarget.getBoundingClientRect();
    flyXp(r.left + r.width / 2, r.top, xp);
    festa(); toast('Check-in fatto', xp, 'check');
    schermo.ritualiAperti = null;
    location.hash = '#/oggi';
    render();
  };
  return <>
    <div className="card">
      <p className="rituale-intro">L’andamento nei giorni conta più del valore di oggi.</p>
      {DOMANDE.map((d) => {
        const solito = LM.baselineCheckin(d.id, 30);
        return (
          <div className="scala-blocco" key={d.id}>
            <label className="campo"><Segno nome={d.ico} dim={13} /> {d.domanda}</label>
            <div className="scala" data-campo={d.id}>
              {d.ancore.map((a, i) => <button key={a} data-v={i + 1} className={voti[d.id] === i + 1 ? 'sel' : ''} aria-pressed={voti[d.id] === i + 1 ? true : undefined}
                aria-label={i + 1 + ', ' + a} onClick={() => metti({ ...voti, [d.id]: i + 1 })}>{i + 1}</button>)}
            </div>
            <div className="scala-legenda"><span>1 · {d.ancore[0]}</span><span>3 · {d.ancore[2]}</span><span>5 · {d.ancore[4]}</span></div>
            {/* la media recente dà un appoggio a chi si sente sempre «nella media» */}
            {solito ? <div className="scala-solito"><Segno nome="solito" dim={13} /><span>La tua media recente <b>{solito.toFixed(1).replace('.', ',')}</b></span></div> : null}
          </div>
        );
      })}
      <div className="riga-flex mt">
        <Tasto tipo="tonale" misura="grande" id="btn-salva-checkin" disabled={!pronto} onClick={salva}>
          <Segno nome="save" /> Registra <small>+{LM.XP_EVENTI.checkin} punti</small></Tasto>
      </div>
    </div>
    <div className="card mt">
      <h2><Segno nome="trendUp" /> Andamento degli ultimi 14 giorni</h2>
      <PiuLinee id="mini-trend" min={1} max={5} h={180} titolo="Andamento di energia, concentrazione e umore"
        serie={DOMANDE.map((d, i) => ({ nome: d.eti, colore: 'var(--dato-' + (i + 1) + ')', punti: LM.serieCheckin(d.id, 14) }))} />
    </div>
  </>;
}
