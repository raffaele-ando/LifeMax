/* LA SETTIMANA. Sul telefono: in alto i sette giorni (fermi mentre scorri, e sono
   anche i posti dove lasciare una cosa trascinata), sotto le cose di ogni giorno in
   fila. Sette colonne larghe un dito tagliavano ogni nome a tre lettere. Sullo
   schermo largo resta la griglia. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import type { Giorno } from '../../tipi/stato';
import { abilitaTrascina } from '../../gesti/trascina';
import { Segno } from '../../componenti/componenti';
import { usaAdesso } from '../../componenti/usaAdesso';
import { areaById } from '../../app/righe';
import { schermo } from '../../app/stato';
import { toast } from '../../app/messaggi';
import { suona } from '../../app/suoni';
import { etichettaGiorno, fmtMin } from '../../app/tempo';
import { render } from '../../app/app';
import { asseDi, nodiGiorno, spostaSuGiorno } from '../../app/viste/giornata';
import { AnelloGiorno } from './AnelloGiorno';
import { Griglia, apriGiorno, apriVoce, fatto } from './Griglia';
import { Navigatore } from './Navigatore';

const NOMI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
const data = (k: Giorno) => new Date(k + 'T12:00:00');

/* spostare a tocchi: si sceglie la cosa, poi il giorno d'arrivo */
export function sposta(id: string, k: Giorno): void {
  if (LM.spostaAzione(id, k)) { toast('Attività spostata a ' + etichettaGiorno(k).toLowerCase(), 0, 'calendar'); suona('leggero'); }
}
export function Spostando({ testo, id, onAnnulla }: { testo: string; id: string; onAnnulla: () => void }) {
  return <div className="me-modo"><Segno nome="calendar" /><span>Scegli il giorno in cui spostare <b>{testo}</b></span><button className="sp-link" id={id} onClick={onAnnulla}>Annulla</button></div>;
}

function Agenda({ giorni }: { giorni: Giorno[] }) {
  const [portando, porta] = useState<string | null>(null), rif = useRef<HTMLDivElement>(null), oggi = LM.todayKey();
  useEffect(() => { if (rif.current) abilitaTrascina(rif.current, spostaSuGiorno); });
  const cosa = portando ? LM.snapshot().azioni.find((a) => a.id === portando) : null;
  const tutti = giorni.map((k) => { const d = nodiGiorno(k), voci = d.placed.filter((e) => e.tipo !== 'pasto').concat(d.tray); return { k, voci, fatte: voci.filter(fatto).length }; });
  const tocca = (k: Giorno) => () => {
    if (portando) { sposta(portando, k); porta(null); render(); return; }
    const sez = document.getElementById('se-' + k);
    if (sez) window.scrollTo({ top: sez.getBoundingClientRect().top + window.scrollY - 200, behavior: 'smooth' });
  };
  return <>
    <div className="se-striscia">
      {cosa ? <Spostando id="se-annulla" testo={cosa.testo} onAnnulla={() => porta(null)} />
        : <div className="se-somma"><b>{tutti.reduce((n, g) => n + g.fatte, 0)}</b> di {tutti.reduce((n, g) => n + g.voci.length, 0)} fatte questa settimana</div>}
      <div className="se-giorni">
        {tutti.map(({ k, voci, fatte }) => (
          <button key={k} className={'se-g' + (k === oggi ? ' oggi' : '') + (cosa ? ' bersaglio' : '')} data-se-g={k} data-drop-giorno={k} onClick={tocca(k)}>
            <small>{(NOMI[data(k).getDay()] || '').charAt(0)}</small>
            <AnelloGiorno quota={k > oggi || !voci.length ? 0 : fatte / voci.length} num={data(k).getDate()} cls={k === oggi ? 'oggi' : k > oggi ? 'futuro' : ''} />
          </button>
        ))}
      </div>
    </div>
    <div className="se-agenda" ref={rif}>
      {tutti.map(({ k, voci }) => (
        <section className={'se-giorno' + (k === oggi ? ' oggi' : '') + (k < oggi ? ' passato' : '')} id={'se-' + k} key={k}>
          <button className="se-testa" data-se-apri={k} onClick={apriGiorno(k)}><b>{NOMI[data(k).getDay()]} {data(k).getDate()}</b>{k === oggi ? <span className="se-oggi">Oggi</span> : null}<Segno nome="chevronGiu" dim={13} /></button>
          {voci.length ? <div className="se-lista">
            {voci.map((e) => {
              const az = e.tipo === 'azione', ok = fatto(e);
              return (
                <div key={e.id} className={'se-riga' + (ok ? ' fatta' : '') + (az ? '' : ' abit')} style={{ '--c-area': LM.coloreArea(areaById(e.areaId)) }} {...(az ? { 'data-drag-az': e.id, 'data-dur': e.dur || 30 } : {})}>
                  <span className="se-ora">{e.ora || ''}</span>
                  <button className="se-apri" {...{ [az ? 'data-se-az' : 'data-se-ab']: e.id }} data-se-k={k} onClick={apriVoce(k, e, k <= oggi)}>
                    {az ? <span className="se-segno" /> : <span className="se-segno-ab"><Segno nome="refresh" dim={13} /></span>}<span className="se-nome">{e.testo}</span></button>
                  {az && !ok ? <button className="sp-link se-sposta" data-se-sposta={e.id} onClick={() => porta(e.id || null)}>Sposta</button> : null}
                </div>
              );
            })}
          </div> : <div className="se-vuoto">Libero</div>}
        </section>
      ))}
    </div>
  </>;
}

const PXH = 42;
function Colonne({ giorni }: { giorni: Giorno[] }) {
  const oggi = LM.todayKey(), minuti = usaAdesso(), rif = useRef<HTMLDivElement>(null), rail = asseDi({ ...nodiGiorno(oggi), placed: [] }, PXH), ore: number[] = [];
  for (let h = rail.gs; h <= rail.ge; h += 60) ore.push(h);
  /* LE ORE STANNO SULLA LORO RIGA: le testate sono alte tutte come la più alta, e
     le ore partono da dove parte la griglia */
  useLayoutEffect(() => {
    const c = rif.current;
    if (!c) return;
    const teste = [...c.querySelectorAll<HTMLElement>('.wk-col-head')];
    teste.forEach((t) => { t.style.height = ''; });
    const alta = Math.max(...teste.map((t) => t.offsetHeight));
    teste.forEach((t) => { t.style.height = alta + 'px'; });
    const colonna = c.querySelector<HTMLElement>('.wk-rail'), prima = c.querySelector<HTMLElement>('.wk-col .tl-grid');
    if (colonna && prima && colonna.parentElement) colonna.style.marginTop = prima.getBoundingClientRect().top - colonna.parentElement.getBoundingClientRect().top + 'px';
  });
  /* ripianificare la settimana muovendo i blocchi, senza aprire niente */
  useEffect(() => { if (rif.current) abilitaTrascina(rif.current, spostaSuGiorno); });
  return (
    <div className="card" ref={rif}><div className="wk-wrap">
      <div className="wk-rail" style={{ height: rail.alto + 'px' }}>{ore.map((h) => <div className="wk-rail-h" key={h} style={{ top: rail.y(h) + 'px' }}>{fmtMin(h)}</div>)}</div>
      <div className="wk-cols">
        {giorni.map((k) => {
          const d = nodiGiorno(k), scad = LM.snapshot().backlog.filter((b) => b.scadenza === k).length, nome = LM.weekdayShort(k);
          return (
            <div className={'wk-col' + (k === oggi ? ' oggi' : '')} data-tl-giorno={k} data-drop-giorno={k} key={k} onClick={apriGiorno(k)}>
              <div className="wk-col-head"><b>{nome.charAt(0).toUpperCase() + nome.slice(1)}</b><span>{LM.fmtShort(k)}</span>
                {d.tray.length ? <span className="wk-untimed" title={d.tray.length + ' senza orario'}>{d.tray.length} senza ora</span> : null}
                {scad ? <div className="wk-scad" title="scadenze"><Segno nome="scadenza" dim={11} /> {scad}</div> : null}</div>
              <Griglia d={d} pxh={PXH} mini adesso={k === oggi ? minuti : null} />
            </div>
          );
        })}
      </div>
    </div></div>
  );
}

export function Settimana() {
  const lunedi = LM.weekKey(schermo.giornataAncora), giorni = Array.from({ length: 7 }, (_, i) => LM.addDays(lunedi, i));
  return <><Navigatore orizz="settimana" da={lunedi} a={LM.addDays(lunedi, 6)} />{window.innerWidth >= 861 ? <Colonne giorni={giorni} /> : <Agenda giorni={giorni} />}</>;
}
