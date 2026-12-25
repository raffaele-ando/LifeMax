/* AGENDA A ORE — la giornata come la vede un calendario:
   ore nella colonna a sinistra, blocchi accanto, la riga
   dell'ora attuale. Le cose da fare restano un elenco normale. */
import { Fragment } from 'react';
import { Segno } from '../../componenti/componenti';
import { Marchio } from '../../grafica/Marchi';
import { presa } from '../../tipi/presa';
import { C, pc } from '../contenuto';
import type { Interfaccia, DaFare } from '../contenuto';

export const AgendaAOre: Interfaccia = {
  id: 'agenda', nome: 'Agenda a ore',
  stanza: 'La giornata come in un calendario: le ore nella colonna a sinistra, i blocchi accanto, una riga che segna adesso. Si vede subito quanto tempo resta libero.',
  oggi: function () {
    var ore = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
    var H = 540; /* altezza della pista in pixel: 16 ore in 540 px */
    const px = function (hhmm: string) { return Math.round(pc(hhmm) * H / 100); };
    return <div className="a9">
      <div className="a9-cima">
        <b><Marchio dim={15} />LifeMax</b>
        <nav>{C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}>{p.nome}</a>)}</nav>
        <button className="a9-btn a9-pieno"><Segno nome="plus" dim={15} />Aggiungi</button>
      </div>
      <div className="a9-testa">
        <h2 className="lab-h">Oggi</h2>
        <span>{C.giorno} · {C.ora}</span>
        <span className="a9-conta">{C.fatte} di {C.totali} fatte</span>
      </div>
      <div className="a9-ades">
        <span className="a9-eti">Adesso · {C.mitTra}</span>
        <b>{C.mit}</b>
        <span className="a9-min">{C.mitOra} · {C.mitArea}</span>
        <button className="a9-btn a9-pieno"><Segno nome="check" dim={15} />Fatto</button>
        <button className="a9-btn">Rinvia</button>
      </div>
      <div className="a9-tela">
        <div className="a9-ore" style={{ height: H + 'px' }}>{ore.map((o, i) => <span key={i} style={{ top: px(o) + 'px' }}>{o}</span>)}</div>
        <div className="a9-pista" style={{ height: H + 'px' }}>
          {ore.map((o, i) => <i key={i} className="a9-linea" style={{ top: px(o) + 'px' }} />)}
          {C.blocchi.map((b, i) => { const t = px(presa(b.da)), h = px(presa(b.a)) - t, corto = h < 48; return <button key={i} className={'a9-blocco' + (b.fatto ? ' fatto' : '') + (b.adesso ? ' ades' : '') + (corto ? ' corto' : '')} style={{ top: t + 'px', height: Math.max(38, h) + 'px' }}><b>{b.t}</b><span>{b.da}–{b.a} · {b.area}</span></button>; })}
          <div className="a9-adessolinea" style={{ top: px(C.ora) + 'px' }}><i /><span>{C.ora}</span></div>
        </div>
      </div>
      <div className="a9-senza">
        <h2>Senza ora<span>1</span></h2>
        {C.senzaOra.map((b, i) => <label key={i} className="a9-riga">
      <input type="checkbox" />
      <span className="a9-nome">{b.t}</span>
      <span className="a9-tag">{b.area}</span>
      <button className="a9-btn a9-mini">Dagli un’ora</button>
    </label>)}
      </div>
    </div>;
  },
  attivita: function () {
    const riga = function (b: DaFare, primo: boolean) {
      return <label className="a9-riga"><input type="checkbox" /><span className="a9-nome">{b.t}</span><span className="a9-tag">{b.area}</span>{b.quando ? <span className={'a9-tag' + (b.urgente ? ' rosso' : '')}>{b.quando}</span> : null}<button className={'a9-btn a9-mini' + (primo ? ' a9-pieno' : '')}>{primo ? 'Fai oggi' : 'Pianifica'}</button><button className="a9-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button></label>;
    };
    return <div className="a9">
      <div className="a9-cima">
        <b><Marchio dim={15} />LifeMax</b>
        <nav>{C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}>{p.nome}</a>)}</nav>
      </div>
      <div className="a9-testa"><h2 className="lab-h">Attività</h2><span>{C.totaleDaFare} cose da fare</span></div>
      <div className="a9-senza a9-pieno-largo">
        <form className="a9-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="a9-btn a9-pieno" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
        </form>
        <div className="a9-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <h2>Importanti<span>3</span></h2>
        {C.prima.map((b, i) => <Fragment key={i}>{riga(b, true)}</Fragment>)}
        <h2>Altre<span>3</span></h2>
        {C.poi.map((b, i) => <Fragment key={i}>{riga(b, false)}</Fragment>)}
        <div className="a9-coda">
          <button className="a9-btn"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
          <span>{C.ferme} inattive da tre settimane</span>
        </div>
      </div>
    </div>;
  }
};
