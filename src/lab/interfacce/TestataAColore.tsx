/* TESTATA A COLORE — una fascia colorata in cima con il
   riepilogo e l'azione, il contenuto bianco che le sale sopra. */
import { Segno } from '../../componenti/componenti';
import { C, perc } from '../contenuto';
import type { Interfaccia } from '../contenuto';

export const TestataAColore: Interfaccia = {
  id: 'testata', nome: 'Testata a colore',
  stanza: 'Una fascia colorata in cima con il riepilogo e l’azione principale, il contenuto bianco che le sale sopra. Il colore fa da segnale: quello che conta sta lì.',
  oggi: () => (
    <div className="t6">
      <header className="t6-fascia">
        <div className="t6-riga1">
          <span>{C.giorno}</span>
          <button className="t6-ico" aria-label="Impostazioni"><Segno nome="ingranaggio" dim={18} /></button>
        </div>
        <h2 className="lab-h">Oggi</h2>
        <div className="t6-ades">
          <span className="t6-eti">Adesso · {C.mitTra}</span>
          <b>{C.mit}</b>
          <span className="t6-min">{C.mitOra} · {C.mitArea}</span>
          <div className="t6-azioni">
            <button className="t6-btn t6-chiaro"><Segno nome="check" dim={15} />Fatto</button>
            <button className="t6-btn t6-vuoto">Rinvia</button>
          </div>
        </div>
        <div className="t6-avanz"><i><b style={{ width: perc() + '%' }} /></i><span>{C.fatte} di {C.totali} fatte</span></div>
      </header>
      <div className="t6-foglio">
        <h2 className="t6-sez">La giornata<button className="t6-link">Modifica</button></h2>
        {C.blocchi.concat(C.senzaOra).map((b, i) => <label key={i} className="t6-riga">
      <input type="checkbox" defaultChecked={!!b.fatto} />
      <span className="t6-testo"><b>{b.t}</b><i>{b.da ? <>{b.da} – {b.a}</> : 'senza ora'} · {b.area}</i></span>
      <button className="t6-ico2" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </label>)}
        <h2 className="t6-sez">Abitudini<span>1 di 3</span></h2>
        {C.abitudini.map((a, i) => <label key={i} className="t6-riga">
      <input type="checkbox" defaultChecked={!!a.fatta} />
      <span className="t6-testo"><b>{a.t}</b><i>{a.serie ? <>{a.serie} giorni di fila</> : 'da cominciare'}</i></span>
    </label>)}
      </div>
      <nav className="t6-basso">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  ),
  attivita: () => (
    <div className="t6">
      <header className="t6-fascia t6-corta">
        <div className="t6-riga1">
          <span>{C.totaleDaFare} cose da fare</span>
          <button className="t6-ico" aria-label="Impostazioni"><Segno nome="ingranaggio" dim={18} /></button>
        </div>
        <h2 className="lab-h">Attività</h2>
        <form className="t6-agg">
          <input type="text" placeholder="Aggiungi una cosa da fare" />
          <button className="t6-btn t6-chiaro" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
        </form>
      </header>
      <div className="t6-foglio">
        <div className="t6-chip">
          {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
        </div>
        <h2 className="t6-sez">Importanti<span>3</span></h2>
        {C.prima.map((b, i) => <div key={i} className="t6-cosa">
      <input type="checkbox" aria-label="Segna fatta" />
      <div className="t6-testo">
        <b>{b.t}</b>
        <i>{b.area}{b.quando ? <> · <em className={b.urgente ? 'rosso' : undefined}>{b.quando}</em></> : null}</i>
      </div>
      <button className="t6-btn t6-forte">Fai oggi</button>
    </div>)}
        <h2 className="t6-sez">Altre<span>3</span></h2>
        {C.poi.map((b, i) => <div key={i} className="t6-cosa">
      <input type="checkbox" aria-label="Segna fatta" />
      <div className="t6-testo"><b>{b.t}</b><i>{b.area}{b.quando ? <> · {b.quando}</> : null}</i></div>
      <button className="t6-ico2" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </div>)}
        <button className="t6-largo"><Segno nome="chevronGiu" dim={15} />Mostra le altre {C.altre}</button>
        <p className="t6-piede">{C.ferme} inattive da tre settimane</p>
      </div>
      <nav className="t6-basso">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  )
};
