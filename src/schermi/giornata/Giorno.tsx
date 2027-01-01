/* UN GIORNO, ora per ora.

   Tre modi: il passato si guarda e si sistema, oggi si fa, il futuro si PIANIFICA.
   Nel futuro si aggiunge e si sposta, ma non si spunta: una cosa di domani non si
   può aver già fatta. */
import { Tasto } from '../../componenti/Tasto';
import { useEffect, useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import { giorno as comeGiorno, ora as comeOra } from '../../tipi/stato';
import type { Giorno as Data } from '../../tipi/stato';
import { abilitaTrascina } from '../../gesti/trascina';
import { Segno } from '../../componenti/Segno';
import { Etichetta } from '../../componenti/Testa';
import { SceltaArea, SegnoArea } from '../../componenti/aree';
import { CampoOra } from '../../componenti/CampoOra';
import { RigaAggiunta } from '../../componenti/RigaAggiunta';
import { usaAdesso } from '../../componenti/usaAdesso';
import { areaById, areaNuova } from '../../app/aree';
import { schermo } from '../../app/stato';
import type { Nodo } from '../../app/stato';
import { toast } from '../../app/messaggi';
import { etichettaGiorno } from '../../app/tempo';
import { render } from '../../app/app';
import { nodiGiorno, oraNelPunto } from '../../app/viste/giornata';
import { Griglia, Spunta, apriVoce, fatto } from './Griglia';
import { Navigatore } from './Navigatore';
import { SonnoEPasti } from './SonnoEPasti';

/* Le cose SENZA orario stanno sotto al grafico: si toccano per aprirle, e
   l'orologio dà l'ora e basta. */
function SenzaOrario({ voci, k, spuntabile }: { voci: Nodo[]; k: Data; spuntabile: boolean }) {
  return (
    <div className="gio-so" data-drop-senzaora="1">
      <Etichetta testo="Senza orario" ico="clock" conta={voci.length} />
      {voci.map((e) => {
        const az = e.tipo === 'azione', ar = areaById(e.areaId), id = e.id || '';
        return (
          <div className={'gio-so-riga' + (fatto(e) ? ' fatta' : '')} key={id} style={{ '--c-area': LM.coloreArea(ar) }} data-dur={e.dur || 30}
            {...(az ? { 'data-drag-az': id } : { 'data-drag-ab': id, 'data-drag-k': k })}>
            {spuntabile ? <Spunta e={e} k={k} piu="tl-check" dim={13} /> : null}
            <span className="manico" data-manico="" aria-hidden="true"><Segno nome="presa" dim={13} /></span>
            <button className="gio-so-corpo" {...{ [az ? 'data-blk-az' : 'data-blk-ab']: id }} onClick={apriVoce(k, e, spuntabile)}>
              <SegnoArea area={ar} piu="tl-tag" /><span className="gio-so-testo">{e.testo}{e.mit ? <> <Segno nome="star" dim={11} /></> : null}</span></button>
            <label className="gio-so-ora" data-apri-campo="1" aria-label={'Aggiungi orario a ' + e.testo}><Segno nome="clock" />
              <CampoOra className="campo-velato gio-so-ora-campo" data-so-ora={id} data-so-tipo={e.tipo} valore="" aria-label={'Orario di ' + e.testo} onScelta={(v) => {
                if (!v) return;
                if (az) { LM.setOraAzione(id, comeOra(v)); LM.spostaAzione(id, k); } else LM.spostaAbitudineIlGiorno(id, k, comeOra(v));
                toast('Alle ' + v + '.', 0, 'clock'); render();
              }} /></label>
          </div>
        );
      })}
    </div>
  );
}

/* Ripianificare in blocco: la sera si porta al giorno dopo quello che non è stato
   fatto. LE RIUNIONI CHE «RIMANDA» NON SPOSTA DA SOLO restano sotto, una per una,
   con il perché e tre risposte. */
function Piede({ k, restano }: { k: Data; restano: number }) {
  const [aperte, apri] = useState<Data | null>(null), [sposta, mettiSposta] = useState(''), data = useRef<HTMLInputElement>(null);
  const domani = LM.addDays(k, 1), dove = etichettaGiorno(domani).toLowerCase(), riu = aperte === k ? LM.riunioniDaDecidere(k) : [];
  const rimanda = () => {
    const n = LM.rimandaNonFatte(k, domani), decidi = LM.riunioniDaDecidere(k).length;
    apri(decidi ? k : null); mettiSposta('');
    toast((n === 1 ? 'Attività spostata al giorno dopo.' : n ? n + ' attività spostate al giorno dopo.' : 'Nessuna attività spostata.') +
      (decidi ? (decidi === 1 ? ' Una riunione non si sposta in automatico: scegli cosa farne.' : ' ' + decidi + ' riunioni non si spostano in automatico: scegli cosa farne.') : ''), 0, 'rimanda');
    render();
  };
  const fai = (f: () => void) => () => { f(); mettiSposta(''); render(); };
  return <>
    {restano ? <div className="tl-piede"><Tasto misura="mini" id="tl-rimanda" onClick={rimanda}><Segno nome="rimanda" />
      {restano === 1 ? ' Rimanda a ' + dove + ' l’attività rimasta' : ' Rimanda a ' + dove + ' le ' + restano + ' attività rimaste'}</Tasto></div> : null}
    {riu.length ? <div className="tl-riunioni" id="tl-riunioni">
      <div className="tl-riunioni-eti">{riu.length === 1 ? 'Questa attività non si sposta in automatico' : 'Queste attività non si spostano in automatico'}</div>
      {riu.map((x) => (
        <div className="tl-riu" data-riu={x.id} key={x.id}>
          <div className="tl-riu-testo"><b>{x.testo}</b>{x.ora ? <> <span className="tl-riu-ora">{x.ora}</span></> : null}<span className="tl-riu-perche">{x.perche}</span></div>
          <div className="tl-riu-tasti">
            <Tasto misura="mini" data-riu-fatta={x.id} onClick={fai(() => { LM.completaAzione(x.id); })}>Fatto</Tasto>
            <Tasto misura="mini" data-riu-saltata={x.id} onClick={fai(() => { LM.segnaMancata(x.id, 'altro', '', 'niente'); })}>Saltata</Tasto>
            <Tasto misura="mini" data-riu-sposta={x.id} onClick={() => mettiSposta(sposta === x.id ? '' : x.id)}>Sposta</Tasto>
          </div>
          {sposta === x.id ? <div className="tl-riu-dove"><label className="tl-riu-eti" htmlFor="tl-riu-data">Al giorno</label>
            <input type="date" id="tl-riu-data" ref={data} defaultValue={domani} min={LM.todayKey()} />
            <Tasto tipo="pieno" misura="mini" data-riu-ok={x.id} data-riu-stacca={x.stacca ? '1' : ''} onClick={fai(() => {
              const g = data.current && data.current.value ? comeGiorno(data.current.value) : domani;
              if (x.stacca) LM.spostaStaccata(x.id, g); else LM.spostaAzione(x.id, g);
              toast('Attività spostata a ' + etichettaGiorno(g).toLowerCase() + '.', 0, 'calendar');
            })}>Sposta</Tasto></div> : null}
        </div>
      ))}
    </div> : null}
  </>;
}

/* TRASCINARE: sulla griglia dà l'ora del punto in cui lasci, sulla zona «senza
   orario» la toglie. */
function rilascia(k: Data, id: string, dove: HTMLElement, y: number): void {
  const via = dove.hasAttribute('data-drop-senzaora'), ora = dove.hasAttribute('data-drop-ora') ? oraNelPunto(dove, y) : null;
  if (id.indexOf('ab:') === 0) {
    const hid = id.split(':')[1] || '';
    if (via) { LM.spostaAbitudineIlGiorno(hid, k, '-'); toast('Orario rimosso. L’attività resta in Oggi.', 0, 'clock'); }
    else if (ora) { LM.spostaAbitudineIlGiorno(hid, k, ora); toast('Oggi alle ' + ora, 0, 'clock'); }
    else { toast('Di un’abitudine puoi cambiare solo l’ora, non il giorno.', 0, 'clock'); return; }
  } else if (via) { LM.setOraAzione(id, null); toast('Orario rimosso.', 0, 'clock'); }
  else if (ora) { LM.setOraAzione(id, ora); LM.spostaAzione(id, k); toast('Attività spostata alle ' + ora + '.', 0, 'clock'); }
  else {
    const g = dove.getAttribute('data-drop-giorno');
    if (!g || !LM.spostaAzione(id, comeGiorno(g))) return;
    toast('Attività spostata a ' + etichettaGiorno(comeGiorno(g)).toLowerCase() + '.', 0, 'calendar');
  }
  render();
}

export function Giorno({ k }: { k: Data }) {
  const d = nodiGiorno(k), futuro = k > LM.todayKey(), minuti = usaAdesso(), scheda = useRef<HTMLDivElement>(null), area = useRef(''), base = areaNuova();
  useEffect(() => { if (scheda.current) abilitaTrascina(scheda.current, (id, dove, _x, y) => rilascia(k, id, dove, y)); });
  const nelDiario = () => { schermo.diario = { da: k, cerca: '', tutto: true, giorni: 21 }; schermo.sezPlancia = 'diario'; location.hash = '#/plancia'; window.scrollTo(0, 0); };
  const vuota = !d.placed.length && !d.tray.length, restano = d.placed.concat(d.tray).filter((e) => e.tipo === 'azione' && !e.done).length;
  return <>
    <div className="card giornata" ref={scheda}>
      {/* il navigatore è l'intestazione della scheda: dice DI CHE GIORNO si stanno
          guardando le ore */}
      <Navigatore orizz="giorno" da={k} />
      {d.isToday ? null : <div className="tl-head"><div><div className="sotto">{futuro ? 'Giorno futuro. Potrai segnare le attività quel giorno.'
        : <>Giorno passato. Puoi ancora segnare le attività. <button className="sp-link" data-nel-diario={k} onClick={nelDiario}>Apri nel Diario</button></>}</div></div></div>}
      <SonnoEPasti d={d} />
      <div id="tl-grid-host">{vuota ? <div className="vuoto"><b>Nessuna attività in questo giorno.</b></div> : <Griglia d={d} pxh={56} spuntabile={!futuro} adesso={d.isToday ? minuti : null} />}</div>
      {d.tray.length ? <SenzaOrario voci={d.tray} k={k} spuntabile={!futuro} /> : null}
      {/* solo il testo e l'area: l'orario si dà dopo, toccando la cosa */}
      <div className="tl-add">
        <RigaAggiunta id="agg-gio" segnaposto="Nuova attività" onInvio={(testo) => { LM.aggiungiAzione(testo, area.current || base, { data: k, mit: LM.serveMit(k) }); render(); }}>
          <label className="agg-area"><span className="agg-eti">in</span><SceltaArea id="agg-gio-area" area={base} onScegli={(a) => { area.current = a; }} /></label>
        </RigaAggiunta>
      </div>
      <Piede k={k} restano={futuro ? 0 : restano} />
    </div>
    {/* togliere l'orario si può sempre: mentre trascini compare in basso una zona
        dove lasciarla */}
    <div className="gio-so-drop" data-drop-senzaora="1"><Segno nome="clock" /><span>Rimuovi orario</span></div>
  </>;
}
