/* ELENCO COMPATTO — righe fitte, tutto in vista, barra
   laterale sottile. Per chi vuole vedere molto senza scorrere. */
import { Fragment } from 'react';
import { Segno } from '../../componenti/componenti';
import { C, perc } from '../contenuto';
import type { Interfaccia, DaFare } from '../contenuto';

export const ElencoCompatto: Interfaccia = {
  id: 'compatto', nome: 'Elenco compatto',
  stanza: 'Righe fitte separate da una linea, niente ombre, barra laterale sottile. Vedi molto insieme e scorri poco: utile quando la giornata è piena.',
  oggi: () => (
    <div className="c2">
      <aside className="c2-nav">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={15} /><span>{p.nome}</span>{p.badge ? <em>{p.badge}</em> : null}</a>)}
      </aside>
      <div className="c2-corpo">
        <header className="c2-testa">
          <h2 className="lab-h">Oggi</h2>
          <span className="c2-data">{C.giorno}</span>
          <span className="c2-avanz">{C.fatte}/{C.totali}<i><b style={{ width: perc() + '%' }} /></i></span>
          <button className="c2-btn c2-pieno"><Segno nome="plus" dim={15} />Aggiungi</button>
        </header>
        <div className="c2-adesso">
          <span className="c2-tacca">Adesso</span>
          <b>{C.mit}</b>
          <span className="c2-min">{C.mitOra} · {C.mitArea} · {C.mitTra}</span>
          <button className="c2-btn c2-pieno"><Segno nome="check" dim={15} />Fatto</button>
          <button className="c2-btn">Rinvia</button>
        </div>
        <h2 className="c2-sez">La giornata<span>5</span></h2>
        <ul className="c2-lista">
          {C.blocchi.map((b, i) => <li key={i} className={b.adesso ? 'ades' : undefined}>
      <label className="c2-sp">
        <input type="checkbox" defaultChecked={!!b.fatto} />
        <span className="c2-ora">{b.da}–{b.a}</span>
        <span className="c2-nome">{b.t}</span>
      </label>
      <span className="c2-tag">{b.area}</span>
      <button className="c2-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </li>)}
          {C.senzaOra.map((b, i) => <li key={i}>
      <label className="c2-sp">
        <input type="checkbox" />
        <span className="c2-ora c2-sen">senza ora</span>
        <span className="c2-nome">{b.t}</span>
      </label>
      <span className="c2-tag">{b.area}</span>
      <button className="c2-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </li>)}
        </ul>
        <h2 className="c2-sez">Abitudini di oggi<span>3</span></h2>
        <ul className="c2-lista">
          {C.abitudini.map((a, i) => <li key={i}><label className="c2-sp"><input type="checkbox" defaultChecked={!!a.fatta} /><span className="c2-nome">{a.t}</span></label>{a.serie ? <span className="c2-tag"><Segno nome="flame" dim={11} /> {a.serie} giorni</span> : <span className="c2-tag c2-sen">nuova</span>}</li>)}
        </ul>
      </div>
    </div>
  ),
  attivita: function () {
    const riga = function (b: DaFare, primo: boolean) {
      return <li><label className="c2-sp"><input type="checkbox" /><span className="c2-nome">{b.t}</span></label><span className="c2-tag">{b.area}</span>{b.quando ? <span className={'c2-tag' + (b.urgente ? ' rosso' : '')}>{b.quando}</span> : null}{primo ? <button className="c2-btn c2-mini">Fai oggi</button> : null}<button className="c2-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button></li>;
    };
    return <div className="c2">
      <aside className="c2-nav">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={15} /><span>{p.nome}</span>{p.badge ? <em>{p.badge}</em> : null}</a>)}
      </aside>
      <div className="c2-corpo">
        <header className="c2-testa"><h2 className="lab-h">Attività</h2><span className="c2-data">{C.totaleDaFare} da fare</span></header>
        <form className="c2-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="c2-btn c2-pieno" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
        </form>
        <div className="c2-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <h2 className="c2-sez">Importanti<span>3</span></h2>
        <ul className="c2-lista">{C.prima.map((b, i) => <Fragment key={i}>{riga(b, true)}</Fragment>)}</ul>
        <h2 className="c2-sez">Altre<span>3</span></h2>
        <ul className="c2-lista c2-tenue">{C.poi.map((b, i) => <Fragment key={i}>{riga(b, false)}</Fragment>)}</ul>
        <div className="c2-piede">
          <button className="c2-btn"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
          <span>{C.ferme} inattive da tre settimane</span>
        </div>
      </div>
    </div>;
  }
};
