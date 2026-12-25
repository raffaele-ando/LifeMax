/* GUIDATO — una cosa in primo piano con i suoi pulsanti, e
   appena sotto «dopo questa». Il resto si apre quando lo chiedi. */
import { Segno } from '../../componenti/componenti';
import { presa } from '../../tipi/presa';
import { C } from '../contenuto';
import type { Interfaccia } from '../contenuto';

export const Guidato: Interfaccia = {
  id: 'guidato', nome: 'Guidato',
  stanza: 'Una cosa in primo piano con i suoi pulsanti e, appena sotto, quella dopo. Il resto della lista si apre quando lo chiedi: la schermata non ti mette davanti nove scelte.',
  oggi: () => (
    <div className="p10">
      <div className="p10-scorri">
        <header className="p10-testa">
          <div className="p10-riga1">
            <span>Oggi · {C.giorno}</span>
            <button className="p10-ico" aria-label="Impostazioni"><Segno nome="ingranaggio" dim={18} /></button>
          </div>
          <div className="p10-passi"><i className="on" /><i /><span>{C.fatte} di {C.totali} fatte</span></div>
        </header>
        <section className="p10-carta">
          <span className="p10-eti">Da fare adesso · {C.mitTra}</span>
          <h2 className="lab-h">{C.mit}</h2>
          <p className="p10-quando">{C.mitOra} · {C.mitArea}</p>
          <button className="p10-primo"><Segno nome="check" dim={18} />Fatto</button>
          <div className="p10-due"><button className="p10-btn">Rinvia</button><button className="p10-btn">Cambia</button></div>
        </section>
        <section className="p10-dopo">
          <span className="p10-eti2">Dopo questa</span>
          <div className="p10-riga"><span className="p10-ora">18:30</span><b>Camminata</b><span className="p10-tag">Salute</span></div>
          <button className="p10-apri"><Segno nome="chevronGiu" dim={15} />Vedi tutta la giornata (5)</button>
        </section>
        <section className="p10-abit">
          <span className="p10-eti2">Abitudini di oggi</span>
          {C.abitudini.map((a, i) => <label key={i} className="p10-riga p10-cliccabile"><input type="checkbox" defaultChecked={!!a.fatta} /><b>{a.t}</b>{a.serie ? <span className="p10-tag"><Segno nome="flame" dim={11} /> {a.serie}</span> : null}</label>)}
        </section>
      </div>
      <nav className="p10-basso">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'oggi' ? 'qui' : ''}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  ),
  attivita: () => (
    <div className="p10">
      <div className="p10-scorri">
        <header className="p10-testa">
          <div className="p10-riga1">
            <span>Attività · {C.totaleDaFare} da fare</span>
            <button className="p10-ico" aria-label="Impostazioni"><Segno nome="ingranaggio" dim={18} /></button>
          </div>
          <form className="p10-agg">
            <input type="text" placeholder="Aggiungi una cosa da fare" />
            <button className="p10-tondo" type="submit" aria-label="Aggiungi"><Segno nome="plus" dim={18} /></button>
          </form>
        </header>
        <section className="p10-carta">
          <span className="p10-eti">La più urgente</span>
          <h2 className="lab-h">{presa(C.prima[0]).t}</h2>
          <p className="p10-quando p10-rosso">{presa(C.prima[0]).quando} · {presa(C.prima[0]).area}</p>
          <button className="p10-primo"><Segno nome="check" dim={18} />Fatta</button>
          <div className="p10-due"><button className="p10-btn">Mettila oggi</button><button className="p10-btn">Sposta</button></div>
        </section>
        <section className="p10-dopo">
          <span className="p10-eti2">Altre queste due</span>
          {C.prima.slice(1).map((b, i) => <div key={i} className="p10-riga p10-cliccabile">
      <input type="checkbox" aria-label="Segna fatta" />
      <b>{b.t}</b>
      <span className="p10-tag">{b.quando}</span>
      <button className="p10-btn p10-mini">Oggi</button>
    </div>)}
          <button className="p10-apri"><Segno nome="chevronGiu" dim={15} />Vedi tutte le {C.totaleDaFare}</button>
        </section>
        <section className="p10-abit">
          <span className="p10-eti2">Per area</span>
          <div className="p10-aree">{C.aree.map((a, i) => <button key={i}>{a}</button>)}</div>
          <p className="p10-piede">{C.ferme} inattive da tre settimane. <button className="p10-link">Rivedile</button></p>
        </section>
      </div>
      <nav className="p10-basso">
        {C.pagine.map((p, i) => <a key={i} className={p.id === 'attivita' ? 'qui' : ''}><Segno nome={p.ico} dim={18} /><span>{p.nome}</span></a>)}
      </nav>
    </div>
  )
};
