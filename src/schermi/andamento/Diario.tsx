/* IL DIARIO: gli eventi giorno per giorno, e «Annulla» da lì. */
import type { NomeSegno } from '../../grafica/icone';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LM } from '../../dati/dati';
import type { VoceDiario } from '../../dati/dati';
import type { Giorno } from '../../tipi/stato';
import { IlloDiario, IlloLente } from '../../grafica/Illustrazioni';
import { Segno } from '../../componenti/componenti';
import { SegnoArea } from '../../componenti/aree';
import { Vuoto } from '../../componenti/Vuoto';
import { usaCambioNativo } from '../../componenti/nativo';
import { areaById } from '../../app/aree';
import { schermo } from '../../app/stato';
import { avviso, toast } from '../../app/messaggi';
import { etichettaGiorno, oraDi } from '../../app/tempo';
import { render } from '../../app/app';
import { apriSessioni } from '../../app/viste/timer';

/* Chi porta il tasto «Annulla», fra due righe che raccontano lo stesso
   cambiamento (la nota annotata e la riga di registro che la racconta). Vince
   quella che ha un dato da togliere: disfare il dato tocca solo quella cosa,
   mentre il punto di ritorno riporta indietro anche tutto quello che è venuto
   dopo. A pari merito, la più recente. */
function conAnnullaSulla(giorni: { eventi: VoceDiario[] }[]): Set<VoceDiario> {
  const perPunto = new Map<string, VoceDiario>();
  giorni.forEach((g) => g.eventi.forEach((ev) => {
    const pt = LM.puntoDiRitorno(ev.ts);
    if (!pt) return;
    const gia = perPunto.get(pt.id);
    if (!gia || (ev.chiave && !gia.chiave)) perPunto.set(pt.id, ev);
  }));
  return new Set(perPunto.values());
}

/* Nel diario ogni riga porta il segno della cosa di cui parla, gli stessi segni
   del resto dell'app: il registro si legge a colpo d'occhio. */
const SEGNO_DI: Record<string, NomeSegno> = { azione: 'target', abitudine: 'refresh', backlog: 'daFare', inbox: 'inbox',
  area: 'aree', giornata: 'giornata', focus: 'mirino', impostazioni: 'ingranaggio', dati: 'dati',
  /* due categorie e non una: si deve vedere da lontano se quella riga racconta
     una cosa che funziona o una che no */
  'lezione-si': 'funziona', 'lezione-no': 'nonFunziona' };

const Sec = ({ children }: { children: ReactNode }) => <span className="diario-sec">{children}</span>;

/* che segno, che testo, e se è una riga minore */
function racconto(ev: VoceDiario): { ico: NomeSegno; testo: ReactNode; minore?: boolean; ok?: boolean } {
  switch (ev.tipo) {
    case 'azione': return { ico: 'check', ok: true, testo: <>Completata · <b>{ev.testo}</b>{ev.mit ? <> <span className="tag-mit"><Segno nome="star" dim={11} />Priorità</span></> : null}</> };
    /* il check-in ha il suo segno (il battito): il fulmine è la nota rapida */
    case 'checkin': return { ico: 'polso', testo: <>Check-in · energia <b>{ev.energia}</b> · concentrazione <b>{ev.focus}</b> · umore <b>{ev.umore}</b></> };
    case 'mattina': return { ico: 'sun', testo: <>Piano del giorno{ev.intenzione ? <> · <Sec>{ev.intenzione}</Sec></> : null}</> };
    case 'sera': return { ico: 'moon', testo: <>Fine giornata{ev.vittoria ? <> · <Sec>{'andata bene: ' + ev.vittoria}</Sec></> : null}{ev.blocco ? <> · <Sec>{'ostacolo: ' + ev.blocco}</Sec></> : null}</> };
    case 'settimana': return { ico: 'bilancio', testo: <>Bilancio della settimana{ev.imparato ? <> · <Sec>{ev.imparato}</Sec></> : null}</> };
    case 'registro': return { ico: SEGNO_DI[ev.cat || ''] || 'lista', minore: !ev.imp, testo: <span className="diario-log">{ev.testo}</span> };
    case 'cosa': return { ico: ev.ico || 'lista', minore: !ev.imp, testo: <>{ev.titolo} · {ev.imp ? <b>{ev.testo}</b> : ev.testo}{ev.sec ? <> · <Sec>{ev.sec}</Sec></> : null}</> };
    default: return { ico: 'inbox', testo: <>Annotato · <b>{ev.testo}</b></> };
  }
}

function Evento({ ev, padrone }: { ev: VoceDiario; padrone: boolean }) {
  const testo = useRef<HTMLDivElement>(null);
  const r = racconto(ev);
  /* il diario racconta, non si modifica da qui: l'area si legge e basta */
  const area = ev.areaId && (ev.tipo === 'cosa' || (ev.tipo === 'azione' && ev.id)) ? ev.areaId : '';
  /* QUI SI ANNULLA. Il diario è la lista di quello che hai fatto, quindi è il
     posto dove disfarlo. Due strade, e si prende la più precisa che c'è:
       · la riga È un dato salvato (una spunta, un check-in, una nota) → si
         toglie quel dato, a qualunque distanza di tempo;
       · la riga racconta un cambiamento senza esserlo → il punto di ritorno, se
         c'è ancora.
     Un tasto per cambiamento, non per riga: quale lo porta lo decide
     `conAnnullaSulla`. */
  const mostra = !ev.arc && (LM.puntoDiRitorno(ev.ts) ? padrone : !!ev.chiave);
  const annulla = () => annullaDalDiario(ev.ts,
    /* l'etichetta è il testo della riga: è quello che si sta guardando, e
       finisce nella riga «Annullato: …» */
    ((testo.current && testo.current.textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 60),
    ev.chiave ? ev.tipoDisfa || ev.tipo : undefined, ev.chiave ? String(ev.chiave) : undefined);
  return (
    <div className={'diario-evento' + (r.minore ? ' minore' : '')}>
      <span className={'diario-ico' + (r.ok ? ' ok' : '') + (r.minore ? ' minore' : '')}><Segno nome={r.ico} dim={ev.tipo === 'registro' || r.minore ? 13 : 15} /></span>
      <div className="diario-testo" ref={testo}>
        {r.testo}
        {area ? <> <span className="diario-area"><SegnoArea area={areaById(area)} /> {(LM.areaDiAllora(area) || areaById(area)).nome}</span></> : null}
      </div>
      {ev.arc ? <button className="btn btn-mini btn-ghost diario-rimetti" data-rimetti={ev.arc} onClick={() => {
        const fatto = LM.ripristinaArchivio(ev.arc || '');
        render(); toast(fatto ? 'Voce ripristinata.' : 'Questa voce è già presente.', 0, fatto ? 'check' : 'avviso');
      }}>Ripristina</button> : null}
      {mostra ? <button className="diario-annulla" data-annulla={ev.ts} data-tipo={ev.chiave ? ev.tipoDisfa || ev.tipo : undefined} data-chiave={ev.chiave || undefined}
        aria-label="Annulla" title="Annulla questa modifica" onClick={annulla}><Segno nome="annulla" dim={13} /><span className="da-eti">Annulla</span></button> : null}
      <span className="diario-ora">{oraDi(ev.ts)}</span>
    </div>
  );
}

/* quello che i vecchi tagli e le eliminazioni avevano portato via: i backup ne
   hanno ancora. Si aggiunge soltanto. */
function CercaNeiBackup() {
  const [cerca, mettiCerca] = useState(false);
  const vai = () => {
    mettiCerca(true);
    const nube = window.LMCloud;
    const dalCloud = nube && nube.available && nube.statiDelleCopie ? nube.statiDelleCopie() : Promise.resolve([]);
    void dalCloud.catch(() => []).then((st) => {
      const n = LM.recuperaDiario(st) + LM.recuperaArchivio(st), ses = LM.sessioniNelleCopie(st).length;
      if (n) schermo.diario.tutto = true;
      mettiCerca(false);
      render();
      const trovato = [n ? n + (n === 1 ? ' voce ripristinata' : ' voci ripristinate') : '', ses ? ses + (ses === 1 ? ' sessione del timer' : ' sessioni del timer') : ''].filter(Boolean).join(' e ');
      toast(trovato ? trovato + '.' : 'Nessun altro dato nei backup.', 0, 'archivio', ses ? { eti: 'Vedi', fai: () => { apriSessioni(); } } : undefined);
    });
  };
  return <button className="btn mt" id="diario-cerca" disabled={cerca} onClick={vai}>
    {cerca ? 'Ricerca nei backup in corso…' : <><Segno nome="archivio" /> Cerca nei backup</>}</button>;
}

function Testata({ primo, saltato }: { primo: Giorno | undefined; saltato: boolean }) {
  const { da, cerca, tutto } = schermo.diario;
  const attesa = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const salti = useRef<HTMLDivElement>(null);
  useEffect(() => () => { clearTimeout(attesa.current); }, []);
  usaCambioNativo(salti, (n) => { vaiAl((n as HTMLInputElement).value); }, [da]);
  const filtro = (v: boolean) => () => { schermo.diario.tutto = v; render(); };
  return (
    <div className="card-testa diario-testa">
      <div className="segmenti mini-seg" id="diario-filtro">
        <button data-tutto="0" className={tutto ? '' : 'attivo'} onClick={filtro(false)}>Cose importanti</button>
        <button data-tutto="1" className={tutto ? 'attivo' : ''} onClick={filtro(true)}>Tutto</button>
      </div>
      <label className="diario-cerca"><Segno nome="lente" />
        <input type="search" id="diario-q" placeholder="Cerca nel diario" aria-label="Cerca nel diario" defaultValue={cerca} onChange={(e) => {
          const v = e.target.value;
          clearTimeout(attesa.current);
          attesa.current = setTimeout(() => { schermo.diario = { ...schermo.diario, cerca: v, da: '', giorni: 21 }; render(); }, 250);
        }} />
      </label>
      <div className="diario-salti" ref={salti} key={da}>
        <input type="date" id="diario-vai" aria-label="Vai al giorno" max={LM.todayKey()} min={primo && !cerca ? primo : undefined} defaultValue={da} />
        {primo && da !== primo ? <button className="btn btn-mini" id="diario-primo" onClick={() => vaiAl(primo)}>Primo giorno</button> : null}
        {saltato ? <button className="btn btn-mini" id="diario-oggi" onClick={() => vaiAl('')}>Oggi</button> : null}
      </div>
    </div>
  );
}

function vaiAl(k: string): void {
  schermo.diario = { ...schermo.diario, da: k, giorni: 21 };
  render(); window.scrollTo({ top: 0 });
}

export function Diario() {
  const { da, cerca, tutto, giorni: quanti } = schermo.diario;
  const tutti = LM.diario(0, tutto, cerca), primo = tutti[tutti.length - 1];
  /* la data scelta può essere un giorno vuoto: si parte dal primo prima di lei */
  let inizio = da ? tutti.findIndex((g) => g.data <= da) : 0;
  if (inizio < 0) inizio = Math.max(0, tutti.length - 1);
  const giorni = tutti.slice(inizio, inizio + quanti), padroni = conAnnullaSulla(giorni);
  const restano = tutti.length - inizio - giorni.length, anno = LM.todayKey().slice(0, 4);
  return <>
    <div className="card diario">
      <Testata primo={primo && primo.data} saltato={inizio > 0 || !!da} />
      {!giorni.length ? (cerca
        ? <Vuoto key="q" illo={IlloLente} titolo="Nessun risultato." frase={'Nessuna voce del Diario contiene «' + cerca + '».'} />
        : <Vuoto key="v" illo={IlloDiario} titolo="Il Diario è vuoto." frase="Qui trovi quello che fai, giorno per giorno." />
      ) : <>
        {inizio > 0 ? <button className="lista-altre" id="diario-dopo" onClick={() => {
          const k = tutti[Math.max(0, inizio - 21)]; vaiAl(k && inizio > 21 ? k.data : '');
        }}>Giorni più recenti</button> : null}
        {giorni.map((g) => (
          <div className="diario-giorno" key={g.data}>
            <div className="diario-data">{etichettaGiorno(g.data) + (g.data.slice(0, 4) !== anno ? ' ' + g.data.slice(0, 4) : '')}</div>
            <div className="diario-eventi">{g.eventi.map((ev, i) => <Evento key={ev.ts + ev.tipo + i} ev={ev} padrone={padroni.has(ev)} />)}</div>
          </div>
        ))}
        {restano > 0
          ? <button className="lista-altre" id="diario-altro" onClick={() => { schermo.diario.giorni += 30; render(); }}>Mostra altri giorni ({restano})</button>
          : <p className="lista-nota diario-fine">{cerca ? 'Fine dei risultati.' : 'Inizio del Diario.'}</p>}
      </>}
    </div>
    <CercaNeiBackup />
  </>;
}

/* Annullare dal diario, per qualunque riga e a qualunque distanza di tempo.
   Se la riga ha un dato dietro si toglie quel dato: è un'operazione esatta, non
   tocca nient'altro e si fa subito, col «Ripeti» nel messaggio. Solo per le
   righe di registro serve il punto di ritorno, che riporta indietro anche tutto
   quello che è venuto dopo: per una più vecchia si dice quante altre rientrano e
   si chiede conferma — una sorpresa qui costa più di un tocco in più. */
function annullaDalDiario(ts: number, etichetta: string, tipo?: string, chiave?: string): void {
  /* `fai` torna `false` quando non c'è più niente da disfare; e «Ripeti» rifà
     solo quello che l'annulla ha cambiato (V4-01) */
  const conRipeti = (fai: () => boolean) => {
    const foto = LM.fotografa();
    if (!fai()) { toast(LM.motivoRifiuto() || 'Questa modifica non si può più annullare.', 0, 'avviso'); return; }
    const cambio = LM.cambioDa(foto);
    render();
    toast('Annullato.', 0, 'annulla', { eti: 'Ripeti', fai: () => {
      if (!LM.disfa(cambio, 'Ripetuta la modifica: «' + etichetta + '»')) {
        toast(LM.motivoRifiuto() || 'Questa modifica non si può più ripetere.', 0, 'avviso'); return;
      }
      render();
      toast('Ripristinato.', 0, 'check');
    } });
  };
  if (tipo && chiave) { conRipeti(() => LM.annullaRecord(tipo, chiave)); return; }
  const punto = LM.puntoDiRitorno(ts);
  if (!punto) { toast('Questa modifica non si può più annullare.', 0, 'avviso'); return; }
  const fallo = () => { conRipeti(() => LM.tornaAlPunto(ts, etichetta)); };
  /* l'ultima cosa fatta si annulla senza chiedere: non tocca nient'altro */
  if (!punto.dopo) { fallo(); return; }
  avviso({
    titolo: 'Annullare anche le modifiche successive?',
    testo: 'Per annullare questa modifica ' + (punto.dopo === 1 ? 'si annulla anche quella successiva' : 'si annullano anche le ' + punto.dopo + ' successive') + '. Subito dopo puoi ripeterle.',
    azione: 'Annulla modifiche', annulla: 'Mantieni'
  }, fallo);
}
