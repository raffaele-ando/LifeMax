/* LA GRIGLIA DELLE ORE: i blocchi occupano il tempo che durano.

   La geometria sta anche in attributi sull'elemento (`data-gs`, `data-pxh`): la
   legge il trascinamento, che non sa niente di React. */
import type { ReactNode } from 'react';
import { LM } from '../../dati/dati';
import type { Giorno } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { areaById } from '../../app/righe';
import type { Disposto, NodiDelGiorno, Nodo } from '../../app/stato';
import { feedbackSpunta } from '../../app/messaggi';
import { fmtMin } from '../../app/tempo';
import { render } from '../../app/app';
import { apriItemGiornata, asseDi, disponiBlocchi, setOrizzonte } from '../../app/viste/giornata';
import type { Asse } from '../../app/viste/giornata';

export const fatto = (e: Nodo): boolean => !!(e.tipo === 'azione' ? e.done : e.fatto);
export const apriVoce = (k: Giorno, e: Nodo, spuntabile: boolean) => () => apriItemGiornata(k, e.id || '', e.tipo === 'azione' ? 'azione' : 'abitudine', spuntabile);

export function Spunta({ e, k, piu, dim }: { e: Nodo; k: Giorno; piu: string; dim: number }) {
  const az = e.tipo === 'azione';
  return <button className={piu} {...{ [az ? 'data-tl-az' : 'data-tl-ab']: e.id }} aria-label="Fatto" onClick={(ev) => {
    /* il blocco sotto apre la scheda: la spunta no */
    ev.stopPropagation();
    if (az) feedbackSpunta(ev, LM.completaAzione(e.id || ''), 'Attività completata.', 'check');
    else feedbackSpunta(ev, LM.completaAbitudine(e.id || '', k), 'Abitudine completata.', 'flame');
    render();
  }}><Segno nome="check" dim={dim} /></button>;
}

/* QUANTO CI STA DENTRO UN BLOCCO. È alto quanto DURA, e quello che avanza esce da
   sopra e da sotto, tagliando le lettere a metà:
     · nella settimana ogni riga vale 12,32px (11 di corpo per 1,12) e 6px se ne
       vanno in cornice: se non ne sta nemmeno una, il titolo non si scrive;
     · nel giorno, sotto i 38px l'orario se ne va (sta già sul righello);
     · sotto i 46px un dito non ci sta: la spunta sparisce, e si apre la scheda.
   `prove/design/disegno.js` tiene fermi questi numeri. */
function Blocco({ it, k, asse, pxh, mini, spuntabile }: { it: Disposto; k: Giorno; asse: Asse; pxh: number; mini: boolean; spuntabile: boolean }) {
  const e = it.e, dur = e.dur || 30, alto = Math.max(mini ? 15 : 24, dur / 60 * pxh - 2), w = 100 / (it.ncols || 1), righe = mini ? Math.floor((alto - 6) / 12.32) : -1;
  const posto = { top: asse.y(asse.effettivo(e.min ?? 0)) + 'px', height: alto + 'px', left: 'calc(' + (it.col || 0) * w + '% + 1px)', width: 'calc(' + w + '% - 3px)', ...(righe >= 1 ? { '--righe': righe } : {}) };
  if (e.tipo === 'pasto') {
    return <div className="tl-blk tl-blk-pasto" style={posto}><Segno nome={e.icona || 'utensils'} dim={13} />{mini ? null : <span className="tl-blk-t">{e.nome}</span>}</div>;
  }
  const az = e.tipo === 'azione', corto = alto < 38;
  /* si trascinano le attività (ora e giorno) e le abitudini (l'ora di QUEL
     giorno). Nella settimana il blocco è minuscolo e fa da manico a sé stesso. */
  const dati = { 'data-dur': dur, ...(az ? { 'data-drag-az': e.id } : { 'data-drag-ab': e.id, 'data-drag-k': k }),
    ...(mini ? { 'data-tl-giorno': k, 'data-drop-giorno': k, 'data-manico': '' } : { [az ? 'data-blk-az' : 'data-blk-ab']: e.id }) };
  return (
    <div className={'tl-blk tl-blk-att' + (az ? '' : ' tl-blk-abit') + (fatto(e) ? ' fatta' : '') + (e.mancata ? ' mancata' : '') + (alto < 46 ? ' tl-blk-basso' : '') + (corto ? ' tl-blk-corto' : '') + (mini ? '' : ' tl-blk-clic')}
      {...dati} style={{ ...posto, '--c-area': LM.coloreArea(areaById(e.areaId)) }} title={e.testo} onClick={mini ? undefined : apriVoce(k, e, spuntabile)}>
      {spuntabile && !mini ? <Spunta e={e} k={k} piu="tl-blk-check" dim={11} /> : null}
      {mini ? null : <span className="manico" data-manico="" aria-hidden="true"><Segno nome="presa" dim={13} /></span>}
      {righe === 0 ? null : <span className="tl-blk-t">
        {e.mit ? <><Segno nome="star" dim={11} /> </> : null}{!az && !mini ? <><Segno nome="refresh" dim={11} /> </> : null}{e.esterno && !mini ? <><Segno nome="calendarioCollegato" dim={11} /> </> : null}{e.testo}</span>}
      {!corto && !mini ? <span className="tl-blk-ora">{e.ora + '–' + fmtMin((e.min ?? 0) + dur)}</span> : null}
    </div>
  );
}

export function Griglia({ d, pxh, mini = false, spuntabile = false, adesso }: { d: NodiDelGiorno; pxh: number; mini?: boolean; spuntabile?: boolean; adesso: number | null }) {
  const asse = asseDi(d, pxh), ore: ReactNode[] = [];
  for (let h = asse.gs; h <= asse.ge; h += 60) ore.push(<div className="tl-hr" key={h} style={{ top: asse.y(h) + 'px' }}>{mini ? null : <span className="tl-hr-eti">{fmtMin(h)}</span>}</div>);
  const ora = adesso == null ? null : asse.effettivo(adesso);
  return (
    <div className={'tl-grid' + (mini ? ' tl-grid-mini tl-grid-norail' : '')} style={{ height: asse.alto + 'px' }}
      data-adesso={adesso == null ? undefined : '1'} data-drop-ora={mini ? undefined : '1'}
      data-gs={asse.gs} data-ge={asse.ge} data-pxh={pxh} data-wake={asse.wake} data-bed={asse.bed}>
      <div className="tl-lines">{ore}</div>
      <div className="tl-blocks">
        {asse.wake > asse.gs ? <div className="tl-sleep" style={{ top: 0, height: asse.y(asse.wake) + 'px' }} /> : null}
        {asse.bed < asse.ge ? <div className="tl-sleep" style={{ top: asse.y(asse.bed) + 'px', height: asse.alto - asse.y(asse.bed) + 'px' }} /> : null}
        {disponiBlocchi(d.placed).map((it, i) => <Blocco key={(it.e.id || it.e.pastoId || '') + i} it={it} k={d.k} asse={asse} pxh={pxh} mini={mini} spuntabile={spuntabile} />)}
        {ora != null && adesso != null && ora >= asse.gs && ora <= asse.ge ? <div className="tl-now-line" style={{ top: asse.y(ora) + 'px' }}><span>{fmtMin(adesso)}</span></div> : null}
      </div>
    </div>
  );
}

/* le celle dei giorni si toccano per aprire quel giorno */
export const apriGiorno = (k: Giorno) => () => setOrizzonte('giorno', k);
