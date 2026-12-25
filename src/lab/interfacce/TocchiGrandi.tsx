/* TOCCHI GRANDI — pochi elementi, molto grandi. Pulsanti da
   56 px, testi larghi, il resto dietro un pulsante «Mostra». */
import { Segno } from '../../componenti/componenti';
import { C, perc } from '../contenuto';
import type { Interfaccia } from '../contenuto';

export const TocchiGrandi: Interfaccia = {
  id: 'grandi', nome: 'Tocchi grandi',
  stanza: 'Pochi elementi, tutti grandi: pulsanti alti, testo largo, tre voci per volta e il resto dietro «Mostra». Si usa con una mano e senza mirare.',
  oggi: () => (
    <div className="g8">
      <div className="g8-scorri">
        <header className="g8-testa">
          <span>{C.giorno}</span>
          <h2 className="lab-h">Oggi</h2>
          <div className="g8-avanz"><i><b style={{ width: perc() + '%' }} /></i><span>{C.fatte} di {C.totali}</span></div>
        </header>
        <section className="g8-ades">
          <span className="g8-eti">Adesso</span>
          <h2>{C.mit}</h2>
          <p>{C.mitOra} · {C.mitArea}</p>
          <button className="g8-mega"><Segno nome="check" dim={26} />Fatto</button>
          <button className="g8-btn">Rinvia di un’ora</button>
        </section>
        <h2 className="g8-sez">Altre oggi</h2>
        {C.blocchi.slice(3).concat(C.senzaOra).map((b, i) => <label key={i} className="g8-riga"><input type="checkbox" /><span><b>{b.t}</b><i>{b.da ? b.da : 'senza ora'} · {b.area}</i></span></label>)}
        <button className="g8-btn g8-largo"><Segno nome="chevronGiu" dim={18} />Mostra tutta la giornata</button>
        <h2 className="g8-sez">Abitudini</h2>
        {C.abitudini.map((a, i) => <label key={i} className="g8-riga">
      <input type="checkbox" defaultChecked={!!a.fatta} />
      <span><b>{a.t}</b><i>{a.serie ? <>{a.serie} giorni di fila</> : 'da cominciare'}</i></span>
    </label>)}
      </div>
      <nav className="g8-basso">
        {C.pagine.slice(0, 4).map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={26} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  ),
  attivita: () => (
    <div className="g8">
      <div className="g8-scorri">
        <header className="g8-testa"><span>{C.totaleDaFare} cose da fare</span><h2 className="lab-h">Attività</h2></header>
        <form className="g8-agg">
          <input type="text" placeholder="Cosa devi fare?" />
          <button className="g8-mega g8-corto" type="submit"><Segno nome="plus" dim={18} />Aggiungi</button>
        </form>
        <h2 className="g8-sez">Importanti</h2>
        {C.prima.map((b, i) => <div key={i} className="g8-cosa">
      <label>
        <input type="checkbox" />
        <span>
          <b>{b.t}</b>
          <i>{b.area}{b.quando ? <> · <em className={b.urgente ? 'rosso' : undefined}>{b.quando}</em></> : null}</i>
        </span>
      </label>
      <button className="g8-mega g8-corto">Fai oggi</button>
    </div>)}
        <h2 className="g8-sez">Altre</h2>
        {C.poi.map((b, i) => <label key={i} className="g8-riga">
      <input type="checkbox" />
      <span><b>{b.t}</b><i>{b.area}{b.quando ? <> · {b.quando}</> : null}</i></span>
    </label>)}
        <button className="g8-btn g8-largo"><Segno nome="chevronGiu" dim={18} />Mostra le altre {C.altre}</button>
        <p className="g8-piede">{C.ferme} inattive da tre settimane</p>
      </div>
      <nav className="g8-basso">
        {C.pagine.slice(0, 4).map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={26} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  )
};
