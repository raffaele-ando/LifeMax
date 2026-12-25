/* SCURO — fondo scuro, superfici sollevate, un accento solo.
   Stessa struttura di sempre, meno luce addosso. */
import { Fragment } from 'react';
import { Segno } from '../../componenti/componenti';
import { Marchio } from '../../grafica/Marchi';
import { C, perc } from '../contenuto';
import type { Interfaccia, DaFare } from '../contenuto';

export const Scuro: Interfaccia = {
  id: 'scuro', nome: 'Scuro',
  stanza: 'Fondo scuro, superfici sollevate a gradini, un accento solo che indica sempre la stessa cosa: cosa fare adesso. Comodo di sera e per chi tiene lo schermo alto.',
  oggi: () => (
    <div className="k7">
      <aside className="k7-nav">
        <div className="k7-marchio"><Marchio dim={17} /><b>LifeMax</b></div>
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span>{p.badge ? <em>{p.badge}</em> : null}</a>)}
      </aside>
      <div className="k7-corpo">
        <header className="k7-testa">
          <div><h2 className="lab-h">Oggi</h2><p>{C.giorno} · {C.ora}</p></div>
          <button className="k7-btn k7-pieno"><Segno nome="plus" dim={15} />Aggiungi</button>
        </header>
        <section className="k7-ades">
          <span className="k7-eti"><Segno nome="bolt" dim={13} />Adesso · {C.mitTra}</span>
          <h2>{C.mit}</h2>
          <p>{C.mitOra} · {C.mitArea}</p>
          <div className="k7-azioni">
            <button className="k7-btn k7-pieno"><Segno nome="check" dim={15} />Fatto</button>
            <button className="k7-btn">Rinvia</button>
            <button className="k7-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
          </div>
        </section>
        <div className="k7-griglia">
          <section className="k7-box">
            <div className="k7-boxtesta"><h3>La giornata</h3><span>{C.fatte}/{C.totali}</span></div>
            <div className="k7-barra"><i style={{ width: perc() + '%' }} /></div>
            {C.blocchi.concat(C.senzaOra).map((b, i) => <label key={i} className={'k7-riga' + (b.adesso ? ' ades' : '')}>
      <input type="checkbox" defaultChecked={!!b.fatto} />
      <span className="k7-ora">{b.da || '—'}</span>
      <span className="k7-nome">{b.t}</span>
      <span className="k7-tag">{b.area}</span>
    </label>)}
          </section>
          <section className="k7-box">
            <div className="k7-boxtesta"><h3>Abitudini</h3><span>1/3</span></div>
            {C.abitudini.map((a, i) => <label key={i} className="k7-riga">
      <input type="checkbox" defaultChecked={!!a.fatta} />
      <span className="k7-nome">{a.t}</span>
      <span className="k7-tag">{a.serie ? <><Segno nome="flame" dim={11} /> {a.serie}</> : 'nuova'}</span>
    </label>)}
          </section>
        </div>
      </div>
    </div>
  ),
  attivita: function () {
    const riga = function (b: DaFare, primo: boolean) {
      return <div className="k7-cosa"><input type="checkbox" aria-label="Segna fatta" /><div className="k7-cosatesto">
        <b>{b.t}</b>
        <span><i className="k7-tag">{b.area}</i>{b.quando ? <i className={'k7-tag' + (b.urgente ? ' rosso' : '')}>{b.quando}</i> : null}</span>
      </div>{primo ? <button className="k7-btn k7-pieno k7-mini">Fai oggi</button> : <button className="k7-btn k7-mini">Pianifica</button>}<button className="k7-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button></div>;
    };
    return <div className="k7">
      <aside className="k7-nav">
        <div className="k7-marchio"><Marchio dim={17} /><b>LifeMax</b></div>
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span>{p.badge ? <em>{p.badge}</em> : null}</a>)}
      </aside>
      <div className="k7-corpo">
        <header className="k7-testa"><div><h2 className="lab-h">Attività</h2><p>{C.totaleDaFare} cose da fare</p></div></header>
        <form className="k7-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="k7-btn k7-pieno" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
        </form>
        <div className="k7-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <section className="k7-box">
          <div className="k7-boxtesta"><h3>Importanti</h3><span>3</span></div>
          {C.prima.map((b, i) => <Fragment key={i}>{riga(b, true)}</Fragment>)}
        </section>
        <section className="k7-box">
          <div className="k7-boxtesta"><h3>Altre</h3><span>3</span></div>
          {C.poi.map((b, i) => <Fragment key={i}>{riga(b, false)}</Fragment>)}
          <button className="k7-largo"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
        </section>
        <p className="k7-piede">{C.ferme} inattive da tre settimane. <button className="k7-link">Rivedile</button></p>
      </div>
    </div>;
  }
};
