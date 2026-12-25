/* NETTO — bordi invece di ombre, angoli quasi quadri, molto
   contrasto, navigazione in alto a schede. */
import { Fragment } from 'react';
import { Segno } from '../../componenti/componenti';
import { Marchio } from '../../grafica/Marchi';
import { C, perc } from '../contenuto';
import type { Interfaccia, DaFare } from '../contenuto';

export const Netto: Interfaccia = {
  id: 'netto', nome: 'Netto',
  stanza: 'Bordi invece di ombre, angoli quasi quadri, contrasto alto, navigazione in alto a schede. Ogni confine è visibile: niente si confonde con lo sfondo.',
  oggi: () => (
    <div className="n4">
      <div className="n4-cima">
        <b><Marchio dim={16} />LifeMax</b>
        <nav>
          {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}>{p.nome}{p.badge ? <> <em>{p.badge}</em></> : null}</a>)}
        </nav>
        <button className="n4-btn n4-pieno"><Segno nome="plus" dim={15} />Aggiungi</button>
      </div>
      <div className="n4-corpo">
        <div className="n4-testa"><h2 className="lab-h">Oggi</h2><span>{C.giorno} · {C.ora}</span></div>
        <section className="n4-ades">
          <div className="n4-adestesto"><span className="n4-eti">Adesso</span><h2>{C.mit}</h2><p>{C.mitOra} · {C.mitArea} · {C.mitTra}</p></div>
          <div className="n4-adesbtn">
            <button className="n4-btn n4-pieno"><Segno nome="check" dim={15} />Fatto</button>
            <button className="n4-btn">Rinvia</button>
          </div>
        </section>
        <div className="n4-quadri">
          <section className="n4-box">
            <h3>La giornata <b>{C.fatte}/{C.totali}</b></h3>
            <div className="n4-barra"><i style={{ width: perc() + '%' }} /></div>
            {C.blocchi.concat(C.senzaOra).map((b, i) => <label key={i} className="n4-riga">
      <input type="checkbox" defaultChecked={!!b.fatto} />
      <span className="n4-ora">{b.da || '--:--'}</span>
      <span className="n4-nome">{b.t}</span>
      <span className="n4-tag">{b.area}</span>
    </label>)}
          </section>
          <section className="n4-box">
            <h3>Abitudini <b>1/3</b></h3>
            {C.abitudini.map((a, i) => <label key={i} className="n4-riga">
      <input type="checkbox" defaultChecked={!!a.fatta} />
      <span className="n4-nome">{a.t}</span>
      <span className="n4-tag">{a.serie ? <>{a.serie} gg</> : 'nuova'}</span>
    </label>)}
          </section>
        </div>
      </div>
    </div>
  ),
  attivita: function () {
    const riga = function (b: DaFare, primo: boolean) {
      return <div className="n4-cosa"><input type="checkbox" aria-label="Segna fatta" /><div className="n4-cosatesto">
        <b>{b.t}</b>
        <span><i className="n4-tag">{b.area}</i>{b.quando ? <i className={'n4-tag' + (b.urgente ? ' rosso' : '')}>{b.quando}</i> : null}</span>
      </div>{primo ? <button className="n4-btn n4-pieno n4-mini">Fai oggi</button> : <button className="n4-btn n4-mini">Pianifica</button>}<button className="n4-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button></div>;
    };
    return <div className="n4">
      <div className="n4-cima">
        <b><Marchio dim={16} />LifeMax</b>
        <nav>
          {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}>{p.nome}{p.badge ? <> <em>{p.badge}</em></> : null}</a>)}
        </nav>
      </div>
      <div className="n4-corpo">
        <div className="n4-testa"><h2 className="lab-h">Attività</h2><span>{C.totaleDaFare} cose da fare</span></div>
        <form className="n4-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="n4-btn n4-pieno" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
        </form>
        <div className="n4-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <section className="n4-box"><h3>Importanti <b>3</b></h3>{C.prima.map((b, i) => <Fragment key={i}>{riga(b, true)}</Fragment>)}</section>
        <section className="n4-box">
          <h3>Altre <b>3</b></h3>
          {C.poi.map((b, i) => <Fragment key={i}>{riga(b, false)}</Fragment>)}
          <button className="n4-largo"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
        </section>
        <p className="n4-piede">{C.ferme} inattive da tre settimane. <button className="n4-link">Rivedile</button></p>
      </div>
    </div>;
  }
};
