/* SONNO E PASTI DEL GIORNO, in cima alla pagina: un riassunto sempre visibile, e
   un pannello che si apre per modificarli. */
import { Fragment, useState } from 'react';
import { LM } from '../../dati/dati';
import { ora as comeOra } from '../../tipi/stato';
import type { Pasto } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { CampoOra } from '../../componenti/CampoOra';
import type { NodiDelGiorno } from '../../app/stato';
import { toast } from '../../app/messaggi';
import { fmtOre } from '../../app/tempo';
import { render } from '../../app/app';
import { DURATE, apriRitmo } from '../../app/viste/giornata';

const icona = (p: Pasto) => (/colaz|coffee/i.test((p.id || '') + p.nome) ? 'coffee' : 'utensils');
/* resta aperto anche cambiando giorno o tornando più tardi */
let aperto = false;

function RigaPasto({ p, i, cambia }: { p: Pasto; i: number; cambia: (fai: (l: Pasto[]) => void) => void }) {
  const mio = (fai: (x: Pasto) => void) => cambia((l) => { const x = l[i]; if (x) fai(x); });
  return (
    <div className="sp-riga" data-pi={i}>
      <span className="sp-ico"><Segno nome={icona(p)} /></span>
      <input type="text" className="sp-nome" data-sp-nome={i} key={p.nome} defaultValue={p.nome} aria-label="Nome del pasto"
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        onBlur={(e) => { const v = e.currentTarget.value.trim() || 'Pasto'; if (v !== p.nome) mio((x) => { x.nome = v; }); }} />
      <CampoOra className="tl-time" data-sp-ora={String(i)} valore={p.ora || ''} aria-label="Orario" onScelta={(v) => mio((x) => { x.ora = comeOra(v); })} />
      <select className="tl-dur" data-sp-dur={i} aria-label="Durata" value={String(p.durata || '')} onChange={(e) => { const v = e.target.value; mio((x) => { x.durata = v ? +v : 30; }); }}>
        {DURATE.map((o) => <option value={String(o.v)} key={String(o.v)}>{o.t}</option>)}</select>
      <button className="icona-btn" data-sp-del={i} title="Rimuovi" aria-label="Rimuovi" onClick={() => cambia((l) => { l.splice(i, 1); })}><Segno nome="trash" dim={13} /></button>
    </div>
  );
}

export function SonnoEPasti({ d }: { d: NodiDelGiorno }) {
  const [, rifai] = useState(0), pasti = d.pasti || [], dormi = fmtOre(LM.minutiSonno(d.k));
  const cambia = (fai: (l: Pasto[]) => void) => { const l = JSON.parse(JSON.stringify(pasti)) as Pasto[]; fai(l); LM.setRitmoGiorno(d.k, { pasti: l }); render(); };
  const orario = (q: 'sonno' | 'sveglia') => (v: string) => { LM.setRitmoGiorno(d.k, { [q]: v ? comeOra(v) : d[q] }); render(); };
  return (
    <div className="gio-sonno">
      <button className="gio-sonno-testa" id="gio-sonno-toggle" aria-expanded={aperto} onClick={() => { aperto = !aperto; rifai((n) => n + 1); }}>
        <span className="gs-riass"><Segno nome="bed" dim={13} /> <b>{d.sonno}</b>→<b>{d.sveglia}</b> · {dormi} · {
          /* i segni dicono già quanti sono; il gruppo però deve avere un nome, o
             con la voce i pasti non esistono */
          pasti.length ? <span role="img" aria-label={pasti.length + (pasti.length === 1 ? ' pasto' : ' pasti')}>{pasti.slice(0, 5).map((p, i) => <Fragment key={p.id}>{i ? ' ' : null}<Segno nome={icona(p)} dim={13} /></Fragment>)}</span>
            : <span>nessun pasto</span>}</span>
        <span className={'bk-chevron' + (aperto ? ' aperta' : '')}><Segno nome="chevronGiu" /></span>
      </button>
      <div className="gio-sonno-corpo" hidden={!aperto}>
        <div className="sp-sonno">
          <label className="sp-lab" htmlFor="sp-aletto"><Segno nome="bed" dim={13} /> A letto</label><CampoOra id="sp-aletto" className="tl-time" valore={d.sonno} onScelta={orario('sonno')} />
          <label className="sp-lab" htmlFor="sp-sveglia"><Segno nome="sun" dim={13} /> Sveglia</label><CampoOra id="sp-sveglia" className="tl-time" valore={d.sveglia} onScelta={orario('sveglia')} />
          <span className="sp-dorm"><Segno nome="durata" dim={13} /> dormi <b id="sp-dorm">{dormi}</b></span>
        </div>
        <div className="sp-pasti" id="sp-pasti">{pasti.map((p, i) => <RigaPasto p={p} i={i} cambia={cambia} key={p.id} />)}</div>
        <div className="sp-piede">
          <button className="sp-link" id="sp-add" onClick={() => cambia((l) => { l.push({ id: 'p' + Date.now().toString(36), nome: 'Pasto', ora: comeOra(''), durata: 30 }); })}><Segno nome="plus" dim={13} /> Pasto</button>
          {d.dalRegistro ? <button className="sp-link" id="sp-reset" onClick={() => { LM.azzeraRitmoGiorno(d.k); toast('Orari ripristinati.', 0, 'annulla'); render(); }}>Annulla modifiche</button> : null}
          <button className="sp-link" id="sp-base" onClick={apriRitmo}>Usa orari abituali</button>
        </div>
      </div>
    </div>
  );
}
