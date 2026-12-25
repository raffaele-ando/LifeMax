/* SCHEDE — il taglio classico: barra laterale a sinistra,
   schede bianche su fondo tenue, una scheda per argomento. */
import { Segno } from '../../componenti/componenti';
import { Marchio } from '../../grafica/Marchi';
import { C, perc } from '../contenuto';
import type { Interfaccia } from '../contenuto';

export const Schede: Interfaccia = {
  id: 'schede', nome: 'Schede',
  stanza: 'Barra laterale a sinistra, schede bianche su fondo tenue, un pulsante pieno per schermata. Il taglio più riconoscibile: si sa dove guardare senza impararlo.',
  oggi: () => (
    <div className="s1">
      <aside className="s1-nav">
        <div className="s1-marchio"><Marchio dim={18} /><b>LifeMax</b></div>
        <nav>
          {C.pagine.map((p, i) => <a key={i} className={'s1-voce' + (p.id === 'oggi' ? ' qui' : '')}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span>{p.badge ? <em>{p.badge}</em> : null}</a>)}
        </nav>
      </aside>
      <div className="s1-corpo">
        <header className="s1-testa">
          <div><h2 className="lab-h">Oggi</h2><p>{C.giorno} · {C.ora}</p></div>
          <button className="s1-btn"><Segno nome="plus" dim={15} />Aggiungi</button>
        </header>
        <section className="s1-adesso">
          <p className="s1-eti">Adesso · {C.mitTra}</p>
          <h2>{C.mit}</h2>
          <p className="s1-sotto">{C.mitOra} · {C.mitArea}</p>
          <div className="s1-azioni">
            <button className="s1-btn s1-pieno"><Segno nome="check" dim={15} />Fatto</button>
            <button className="s1-btn">Rinvia</button>
          </div>
        </section>
        <div className="s1-griglia">
          <section className="s1-card">
            <div className="s1-cardtesta"><h3>La giornata</h3><span>{C.fatte} di {C.totali}</span></div>
            <div className="s1-barra"><i style={{ width: perc() + '%' }} /></div>
            {C.blocchi.map((b, i) => <label key={i} className={'s1-riga' + (b.adesso ? ' ades' : '')}>
      <input type="checkbox" defaultChecked={!!b.fatto} />
      <span className="s1-orario">{b.da}</span>
      <span className="s1-nome">{b.t}</span>
      <span className="s1-tag">{b.area}</span>
    </label>)}
            {C.senzaOra.map((b, i) => <label key={i} className="s1-riga">
      <input type="checkbox" />
      <span className="s1-orario s1-vuoto">—</span>
      <span className="s1-nome">{b.t}</span>
      <span className="s1-tag">{b.area}</span>
    </label>)}
          </section>
          <section className="s1-card">
            <div className="s1-cardtesta"><h3>Abitudini</h3><span>1 di 3</span></div>
            {C.abitudini.map((a, i) => <label key={i} className="s1-riga"><input type="checkbox" defaultChecked={!!a.fatta} /><span className="s1-nome">{a.t}</span>{a.serie ? <span className="s1-serie"><Segno nome="flame" dim={13} />{a.serie}</span> : null}</label>)}
          </section>
        </div>
      </div>
    </div>
  ),
  attivita: () => (
    <div className="s1">
      <aside className="s1-nav">
        <div className="s1-marchio"><Marchio dim={18} /><b>LifeMax</b></div>
        <nav>
          {C.pagine.map((p, i) => <a key={i} className={'s1-voce' + (p.id === 'attivita' ? ' qui' : '')}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span>{p.badge ? <em>{p.badge}</em> : null}</a>)}
        </nav>
      </aside>
      <div className="s1-corpo">
        <header className="s1-testa"><div><h2 className="lab-h">Attività</h2><p>{C.totaleDaFare} cose da fare</p></div></header>
        <form className="s1-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="s1-btn s1-pieno" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
        </form>
        <div className="s1-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <section className="s1-card">
          <div className="s1-cardtesta"><h3>Importanti</h3><span>3</span></div>
          {C.prima.map((b, i) => <div key={i} className="s1-cosa">
      <input type="checkbox" aria-label="Segna fatta" />
      <div className="s1-cosatesto">
        <b>{b.t}</b>
        <span className="s1-meta"><i className="s1-tag">{b.area}</i>{b.quando ? <i className={'s1-quando' + (b.urgente ? ' rosso' : '')}>{b.quando}</i> : null}</span>
      </div>
      <button className="s1-btn s1-mini">Fai oggi</button>
      <button className="s1-icona" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </div>)}
        </section>
        <section className="s1-card s1-tenue">
          <div className="s1-cardtesta"><h3>Altre</h3><span>3</span></div>
          {C.poi.map((b, i) => <div key={i} className="s1-cosa">
      <input type="checkbox" aria-label="Segna fatta" />
      <div className="s1-cosatesto">
        <b>{b.t}</b>
        <span className="s1-meta"><i className="s1-tag">{b.area}</i>{b.quando ? <i className="s1-quando">{b.quando}</i> : null}</span>
      </div>
      <button className="s1-icona" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </div>)}
          <button className="s1-altre"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
        </section>
        <p className="s1-piede">{C.ferme} inattive da tre settimane. <button className="s1-link">Rivedile</button></p>
      </div>
    </div>
  )
};
