/* DUE COLONNE — a sinistra la cosa da fare adesso e la
   giornata, a destra le cose da fare. Niente cambio di pagina. */
import { Segno } from '../../componenti/componenti';
import { Marchio } from '../../grafica/Marchi';
import { C, perc } from '../contenuto';
import type { Interfaccia } from '../contenuto';

export const DueColonne: Interfaccia = {
  id: 'duecolonne', nome: 'Due colonne',
  stanza: 'A sinistra cosa fare adesso e la giornata, a destra le cose da fare: le due domande stanno nella stessa schermata, senza cambiare pagina. Sul telefono le colonne si impilano.',
  oggi: () => (
    <div className="d5">
      <div className="d5-cima">
        <b><Marchio dim={16} />LifeMax</b>
        <nav>
          {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={15} />{p.nome}</a>)}
        </nav>
        <button className="d5-btn d5-pieno"><Segno nome="plus" dim={15} />Aggiungi</button>
      </div>
      <div className="d5-due">
        <section className="d5-col">
          <h2 className="lab-h d5-h">Oggi <span>{C.giorno}</span></h2>
          <div className="d5-ades">
            <span className="d5-eti">Adesso · {C.mitTra}</span>
            <h2>{C.mit}</h2>
            <p>{C.mitOra} · {C.mitArea}</p>
            <div className="d5-azioni">
              <button className="d5-btn d5-pieno"><Segno nome="check" dim={15} />Fatto</button>
              <button className="d5-btn">Rinvia</button>
            </div>
          </div>
          <div className="d5-avanz"><span>{C.fatte} di {C.totali} fatte</span><i><b style={{ width: perc() + '%' }} /></i></div>
          {C.blocchi.concat(C.senzaOra).map((b, i) => <label key={i} className={'d5-riga' + (b.adesso ? ' ades' : '')}>
      <input type="checkbox" defaultChecked={!!b.fatto} />
      <span className="d5-ora">{b.da || '—'}</span>
      <span className="d5-nome">{b.t}</span>
      <span className="d5-tag">{b.area}</span>
    </label>)}
        </section>
        <section className="d5-col d5-lato">
          <h2 className="d5-h2">Da fare <span>{C.totaleDaFare}</span></h2>
          <form className="d5-agg">
            <input type="text" placeholder="Aggiungi" />
            <button className="d5-btn" type="submit" aria-label="Aggiungi"><Segno nome="plus" dim={15} /></button>
          </form>
          <p className="d5-eti2">Importanti</p>
          {C.prima.map((b, i) => <div key={i} className="d5-cosa">
      <input type="checkbox" aria-label="Segna fatta" />
      <div>
        <b>{b.t}</b>
        <span><i className="d5-tag">{b.area}</i>{b.quando ? <i className={'d5-quando' + (b.urgente ? ' rosso' : '')}>{b.quando}</i> : null}</span>
      </div>
      <button className="d5-btn d5-mini">Oggi</button>
    </div>)}
          <p className="d5-eti2">Altre</p>
          {C.poi.map((b, i) => <div key={i} className="d5-cosa d5-tenue">
      <input type="checkbox" aria-label="Segna fatta" />
      <div><b>{b.t}</b><span><i className="d5-tag">{b.area}</i></span></div>
    </div>)}
          <button className="d5-largo">Mostra le altre {C.altre}</button>
        </section>
      </div>
    </div>
  ),
  attivita: () => (
    <div className="d5">
      <div className="d5-cima">
        <b><Marchio dim={16} />LifeMax</b>
        <nav>
          {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={15} />{p.nome}</a>)}
        </nav>
      </div>
      <div className="d5-due d5-rovescio">
        <section className="d5-col">
          <h2 className="lab-h d5-h">Attività <span>{C.totaleDaFare} da fare</span></h2>
          <form className="d5-agg d5-aggl">
            <input type="text" placeholder="Aggiungi una cosa da fare" />
            <button className="d5-btn d5-pieno" type="submit"><Segno nome="plus" dim={15} />Aggiungi</button>
          </form>
          <div className="d5-chip">
            {['Tutte'].concat(C.aree).map((a, i) => <button key={i} className={i === 0 ? 'on' : ''}>{a}</button>)}
          </div>
          <p className="d5-eti2">Importanti <b>3</b></p>
          {C.prima.map((b, i) => <div key={i} className="d5-cosa d5-grande">
      <input type="checkbox" aria-label="Segna fatta" />
      <div>
        <b>{b.t}</b>
        <span><i className="d5-tag">{b.area}</i>{b.quando ? <i className={'d5-quando' + (b.urgente ? ' rosso' : '')}>{b.quando}</i> : null}</span>
      </div>
      <button className="d5-btn d5-pieno d5-mini">Fai oggi</button>
      <button className="d5-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </div>)}
          <p className="d5-eti2">Altre <b>3</b></p>
          {C.poi.map((b, i) => <div key={i} className="d5-cosa d5-grande d5-tenue">
      <input type="checkbox" aria-label="Segna fatta" />
      <div>
        <b>{b.t}</b>
        <span><i className="d5-tag">{b.area}</i>{b.quando ? <i className="d5-quando">{b.quando}</i> : null}</span>
      </div>
      <button className="d5-btn d5-mini">Pianifica</button>
      <button className="d5-ico" aria-label="Altre opzioni"><Segno nome="altreOpzioni" dim={15} /></button>
    </div>)}
          <button className="d5-largo">Mostra le altre {C.altre}</button>
        </section>
        <section className="d5-col d5-lato">
          <h2 className="d5-h2">Oggi</h2>
          <div className="d5-ades d5-piccolo">
            <span className="d5-eti">Adesso</span>
            <b>{C.mit}</b>
            <p>{C.mitOra}</p>
            <button className="d5-btn d5-pieno"><Segno nome="check" dim={15} />Fatto</button>
          </div>
          <p className="d5-eti2">Dopo</p>
          {C.blocchi.slice(3).concat(C.senzaOra).map((b, i) => <label key={i} className="d5-riga">
      <input type="checkbox" />
      <span className="d5-ora">{b.da || '—'}</span>
      <span className="d5-nome">{b.t}</span>
    </label>)}
          <p className="d5-eti2">Abitudini</p>
          {C.abitudini.map((a, i) => <label key={i} className="d5-riga"><input type="checkbox" defaultChecked={!!a.fatta} /><span className="d5-nome">{a.t}</span></label>)}
        </section>
      </div>
    </div>
  )
};
