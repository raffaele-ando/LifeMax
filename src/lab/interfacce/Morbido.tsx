/* MORBIDO — angoli larghi, spazi generosi, pulsanti grandi,
   navigazione in basso. Pensato prima per il telefono. */
import { Segno } from '../../componenti/componenti';
import { C, perc } from '../contenuto';
import type { Interfaccia } from '../contenuto';

export const Morbido: Interfaccia = {
  id: 'morbido', nome: 'Morbido',
  stanza: 'Angoli larghi, spazi generosi, pulsanti larghi quanto lo schermo, navigazione in basso dove arriva il pollice. Pensato prima per il telefono.',
  oggi: () => (
    <div className="m3">
      <div className="m3-scorri">
        <header className="m3-testa"><p>{C.giorno}</p><h2 className="lab-h">Oggi</h2></header>
        <section className="m3-ades">
          <span className="m3-eti">Adesso</span>
          <h2>{C.mit}</h2>
          <p>{C.mitOra} · {C.mitArea}</p>
          <button className="m3-grosso"><Segno nome="check" dim={18} />Fatto</button>
          <div className="m3-due"><button className="m3-btn">Rinvia</button><button className="m3-btn">Cambia ora</button></div>
        </section>
        <section className="m3-box">
          <div className="m3-boxtesta"><h3>La giornata</h3><span>{C.fatte} di {C.totali}</span></div>
          <div className="m3-barra"><i style={{ width: perc() + '%' }} /></div>
          {C.blocchi.concat(C.senzaOra).map((b, i) => <label key={i} className="m3-riga">
      <input type="checkbox" defaultChecked={!!b.fatto} />
      <span className="m3-testo"><b>{b.t}</b><i>{b.da ? <>{b.da} – {b.a}</> : 'senza ora'} · {b.area}</i></span>
    </label>)}
        </section>
        <section className="m3-box">
          <div className="m3-boxtesta"><h3>Abitudini</h3><span>1 di 3</span></div>
          {C.abitudini.map((a, i) => <label key={i} className="m3-riga">
      <input type="checkbox" defaultChecked={!!a.fatta} />
      <span className="m3-testo"><b>{a.t}</b><i>{a.serie ? <>{a.serie} giorni di fila</> : 'da cominciare'}</i></span>
    </label>)}
        </section>
      </div>
      <nav className="m3-barrabasso">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={26} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  ),
  attivita: () => (
    <div className="m3">
      <div className="m3-scorri">
        <header className="m3-testa"><p>{C.totaleDaFare} cose da fare</p><h2 className="lab-h">Attività</h2></header>
        <form className="m3-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="m3-tondo" type="submit" aria-label="Aggiungi"><Segno nome="plus" dim={18} /></button>
        </form>
        <div className="m3-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <h2 className="m3-sez">Importanti</h2>
        {C.prima.map((b, i) => <div key={i} className="m3-cosa">
      <label className="m3-riga m3-nudo">
        <input type="checkbox" />
        <span className="m3-testo">
          <b>{b.t}</b>
          <i>{b.area}{b.quando ? <> · <em className={b.urgente ? 'rosso' : undefined}>{b.quando}</em></> : null}</i>
        </span>
      </label>
      <div className="m3-due"><button className="m3-btn m3-forte">Fai oggi</button><button className="m3-btn">Sposta</button></div>
    </div>)}
        <h2 className="m3-sez">Altre</h2>
        <section className="m3-box">
          {C.poi.map((b, i) => <label key={i} className="m3-riga">
      <input type="checkbox" />
      <span className="m3-testo"><b>{b.t}</b><i>{b.area}{b.quando ? <> · {b.quando}</> : null}</i></span>
    </label>)}
        </section>
        <button className="m3-largo"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
        <p className="m3-piede">{C.ferme} inattive da tre settimane</p>
      </div>
      <nav className="m3-barrabasso">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={26} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  )
};
