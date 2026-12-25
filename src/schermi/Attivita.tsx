/* ATTIVITÀ — la schermata dei due lavori: svuotare la coda delle note appena
   catturate, e scegliere cosa fare da una lista.

   Dove il markup lo produce un aiutante di `app/` — la riga di un'attività,
   il selettore delle aree, l'etichetta di gruppo — si usa quello invece di
   riscriverlo: riscriverlo vorrebbe dire avere due sorgenti per la stessa
   forma, che è esattamente il problema da cui viene tutto questo lavoro. */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usaLM } from '../componenti/usaLM';
import { Riga, Segno, Testa } from '../componenti/componenti';
import { LM } from '../dati/dati';
import { ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import type { Stato, Nota, Abitudine, Attivita } from '../tipi/stato';
import { esc, riga } from '../componenti/stringhe';
import { ora as comeOra } from '../tipi/stato';
import { schermo } from '../app/stato';
import { MURO, attRigaHtml, opzDaFare, wireAggiunta, areaFiltro, passaFiltro, nomeFiltro, apriScheda } from '../app/viste/attivita';
import { areeAttive, wireRigaAggiunta, areaById, areaNuova } from '../app/righe';
import { aggiornaNav } from '../app/navigazione';
import { animaIngresso } from '../app/fogli';
import { toast, conAnnulla, feedbackSpunta } from '../app/messaggi';
import { apriFoglio } from '../app/iscrizioni';
import { apriDettaglioAbitudine, opzioniNuovaAbitudine, toccaGiornoNuovo, riepilogoGiorni, leggiGiorni } from '../app/viste/abitudini';
import { render } from '../app/app';
import { html } from '../componenti/grezzo';
import { illoInbox, illoSettimana, illoLente, vuoto } from '../grafica/illustrazioni';
import { progetto, proposte, rispondi } from '../ponte/ponte';

/* ---------------------------------------------------------------- LE LINGUETTE
   La prima esiste solo finché c'è una coda da svuotare: una destinazione
   sempre a zero è una parola in più da scartare ogni volta. */
type Tab = 'sistemare' | 'dafare' | 'abitudini';
function Linguetta({ id, ico, eti, n, attiva, onScegli }: {
  id: Tab; ico: string; eti: string; n: number; attiva: boolean; onScegli: (t: Tab) => void;
}) {
  return (
    <button data-att={id} className={attiva ? 'attivo' : ''} onClick={() => onScegli(id)}>
      <span className="seg-ico"><Segno nome={ico} /></span>
      <span className="seg-eti">{eti}</span>
      {n ? <span className="att-badge">{n}</span> : null}
    </button>
  );
}

/* ---------------------------------------------------------------- DA SISTEMARE
   Il lavoro è svuotare una coda: per ogni nota, una decisione fra tre. */
const MOSTRA = 4;
type Esito = 'azione' | 'backlog' | 'scarta';
const PORTE: { fai: Esito; ico: string; che: string; nota: string; piu: string }[] = [
  { fai: 'azione', ico: 'target', che: 'Oggi', nota: 'da fare oggi', piu: ' sm-porta-si' },
  { fai: 'backlog', ico: 'lista', che: 'Da fare', nota: 'da fare più avanti', piu: '' },
  { fai: 'scarta', ico: 'trash', che: 'Scarta', nota: 'non serve', piu: ' sm-porta-no' }
];

function Smista({ st }: { st: Stato }) {
  const coda: Nota[] = st.inbox.slice().sort((a, b) => (b.creata || 0) - (a.creata || 0));
  const nota = coda[0];
  const resto = coda.slice(1);
  const campo = useRef<HTMLTextAreaElement>(null);
  const area = useRef<HTMLSelectElement>(null);

  /* il campo cresce con quello che ci scrivi: la stessa `adatta()` di prima */
  const adatta = () => {
    const t = campo.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  };
  useEffect(adatta, [nota ? nota.id : '']);

  if (!nota) return null;
  const quella = nota;
  const quando = new Date(quella.creata).toLocaleString('it-IT',
    { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  /* il testo si salva uscendo dal campo: nessun tasto «salva» per una
     correzione di due lettere */
  const salva = () => {
    const t = campo.current;
    if (!t) return;
    const v = t.value.replace(/\s+/g, ' ').trim();
    if (!v) { t.value = quella.testo; adatta(); return; }
    if (v !== quella.testo) LM.modificaInbox(quella.id, v);
  };

  /* Le tre porte, con gli stessi messaggi di prima — e «Scarta» passa da
     `conAnnulla`, che dà il tempo di rimettere a posto: scartare è l'unica
     delle tre che butta via qualcosa. */
  const decidi = (esito: Esito) => {
    const t = campo.current;
    const v = t ? t.value.replace(/\s+/g, ' ').trim() : '';
    if (v && v !== quella.testo) LM.modificaInbox(quella.id, v);
    const areaVal = area.current ? area.current.value : 'altro';

    const fatto = () => {
      LM.triageInbox(quella.id, esito, areaVal);
      aggiornaNav();
      if (!LM.load().inbox.length) {
        schermo.att.tab = 'dafare';
        render();
        toast('Nessuna nota da sistemare.', 0, 'check');
        return;
      }
      render();
      animaIngresso(document.getElementById('att-corpo'));
    };

    if (esito === 'scarta') { conAnnulla('Nota scartata.', 'trash', fatto); return; }
    toast(esito === 'azione' ? 'Nota aggiunta a Oggi.' : 'Attività aggiunta a «Da fare».',
      LM.XP_EVENTI.triage, esito === 'azione' ? 'arrowRight' : 'lista');
    fatto();
  };

  return (
    <div className="sm-uno">
      {/* `etichetta()` restituisce già il suo <div class="lista-eti">:
          avvolgerlo in un altro div aggiungeva un livello all'albero */}
      <div className="lista-eti" {...html(ICO('inbox', 11) + 'Da sistemare')} />
      {/* LA `key` QUI NON È UN DETTAGLIO: È QUELLO CHE C'È SCRITTO DENTRO.
          `defaultValue` vale solo al montaggio, e questa coda AVANZA: appena
          smisti una nota, React ridisegna con la nota dopo e riusa il nodo che
          sta nella stessa posizione — dentro ci resta il testo di quella di
          prima. Chi guarda vede la nota precedente al posto della nuova.
          E poi succede il peggio: `decidi()` legge il campo e, trovandolo
          diverso dal testo della nota, lo salva — cioè RIBATTEZZA la nota
          nuova col nome di quella appena smistata. Una coda intera diventa
          copie della prima. È un difetto vero e l'ha trovato chi usa l'app.
          Il codice di prima non ce l'aveva perché rifaceva tutto #vista a
          ogni giro: la casella era un elemento nuovo, e ripartiva dai dati.
          Con la chiave sull'id della nota il nodo rinasce, che è esattamente
          quello che succedeva prima. `prove/schermate/note-da-sistemare.js` è la prova che lo
          pretende, nota per nota, fino a svuotare la coda. */}
      <div className="sm-nota">
        <textarea key={'t' + quella.id} className="sm-titolo" id="sm-testo" rows={1} aria-label="Testo della nota"
          ref={campo} defaultValue={quella.testo}
          onInput={adatta} onBlur={salva}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        <div className="sm-meta">
          <select key={'a' + quella.id} id="sm-area" className="sm-area-sel" aria-label="Area"
            ref={area} defaultValue={quella.areaSug || areaNuova()}>
            {areeAttive().map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
          <span className="sm-quando">aggiunta {quando}</span>
        </div>
      </div>

      <div className="sm-scelte" role="group" aria-label="Cosa vuoi fare con questa nota">
        {PORTE.map((p) => (
          <button key={p.fai} className={'sm-porta' + p.piu} data-fai={p.fai} onClick={() => decidi(p.fai)}>
            <span className="sm-porta-ico"><Segno nome={p.ico} dim={18} /></span>
            <span className="sm-porta-che">{p.che}</span>
            <span className="sm-porta-nota">{p.nota}</span>
          </button>
        ))}
      </div>

      {resto.length ? <>
        <div className="lista-eti">Altre note da sistemare <span>{resto.length}</span></div>
        <div className="sm-coda">
          {resto.slice(0, MOSTRA).map((x) => <p key={x.id}>{x.testo}</p>)}
          {resto.length > MOSTRA &&
            <p className="sm-coda-piu">e {resto.length - MOSTRA === 1 ? 'un’altra' : 'altre ' + (resto.length - MOSTRA)}</p>}
        </div>
      </> : <p className="lista-nota">È l’ultima nota da sistemare.</p>}
    </div>
  );
}

/* L'ELENCO. Le tre file per importanza, le non riuscite che escono dalle
   file, il gruppo «Inattive» che si apre — e le righe le fa `attRigaHtml`,
   la stessa funzione che le fa in ogni altro posto dell'app. */
/* I PROGETTI FINITI NON SPARISCONO: stanno in fondo, in un gruppo chiuso, con i
   passi che avevano. «Riapri» li rimette fra le cose da fare. */
function completateHtml(): string {
  const l = LM.completate();
  if (!l.length) return '';
  const aperto = schermo.att.completateAperte;
  return '<button class="lista-eti lista-eti-btn" data-completate="1" aria-expanded="' + aperto + '">Completate <span>' + l.length + '</span>' +
    '<span class="lista-chev' + (aperto ? ' aperta' : '') + '">' + ICO('chevronGiu', 15) + '</span></button>' +
    '<div class="lista"' + (aperto ? '' : ' hidden') + '>' + (aperto ? l.map((v) => {
      const b = v.dato as Attivita, n = (b.steps || []).length;
      return riga({ mestiere: 'ferma', titolo: b.testo,
        sotto: new Date(v.ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) + (n ? ' · ' + n + (n === 1 ? ' passo' : ' passi') : ''),
        coda: '<button class="btn btn-mini btn-ghost" data-riapri="' + esc(v.id) + '">Riapri</button>' }, (nome, dim) => (nome ? ICO(nome, dim || 15) : ''));
    }).join('') : '') + '</div>';
}

function listaHtml(st: Stato, query: string): string {
  const q = (query || '').trim().toLowerCase();
  if (q) {
    const ris = st.backlog.filter((b) => b.testo.toLowerCase().indexOf(q) >= 0);
    return '<div class="lista-eti">' + ris.length + (ris.length === 1 ? ' risultato' : ' risultati') + '</div>' +
      (ris.length
        ? '<div class="lista">' + ris.map((b) => attRigaHtml(b, {})).join('') + '</div>'
        : vuoto(illoLente(), 'Nessun risultato.', 'Nessuna attività contiene «' + esc(query.trim()) + '».',
          '<button class="btn" data-viaricerca>Cancella ricerca</button>'));
  }
  const g = LM.backlogPerImportanza({ areaId: areaFiltro() || 'tutte', tetto: 3 });
  type Voce = typeof g.ora[number];
  const senzaEsito = (x: Voce) => passaFiltro(x.b) && !x.b.mancata;
  const ora = g.ora.filter(senzaEsito);
  const poi = g.poi.filter(senzaEsito);
  const parch = g.parcheggio.filter(senzaEsito);
  const perse = g.ora.concat(g.poi, g.parcheggio).filter((x) => passaFiltro(x.b) && x.b.mancata);
  if (!ora.length && !poi.length && !parch.length && !perse.length) {
    return '<p class="lista-nota">Nessuna attività in «' + esc(nomeFiltro()) + '».</p>' + completateHtml();
  }

  function gruppo(titolo: string, voci: Voce[], cls: string, opts?: { taglia?: boolean }): string {
    if (!voci.length) return '';
    const lunga = !!(opts && opts.taglia) && voci.length > MURO;
    const tutte = schermo.att.tutteAperte;
    const taglia = lunga && !tutte;
    const mostrate = taglia ? voci.slice(0, MURO) : voci;
    return '<div class="lista-eti">' + titolo + (voci.length > 1 ? ' <span>' + voci.length + '</span>' : '') + '</div>' +
      '<div class="lista lista-' + cls + '">' +
      mostrate.map((x, i) => attRigaHtml(x.b, { primo: cls === 'ora' && i === 0, motivo: x.i.motivo, da: x.i.da })).join('') +
      '</div>' +
      (lunga ? '<button class="lista-altre' + (tutte ? ' aperto' : '') + '" data-tutte="1" aria-expanded="' + tutte + '">' +
        ICO('chevronGiu', 15) + (taglia ? ' Mostra le altre ' + (voci.length - MURO) : ' Mostra solo le prime ' + MURO) + '</button>' : '');
  }

  const apertoParcheggio = schermo.att.parcheggioAperto;
  return gruppo('In evidenza', ora, 'ora') +
    gruppo('Altre', poi, 'poi', { taglia: true }) +
    (parch.length
      ? '<button class="lista-eti lista-eti-btn" data-parcheggio="1" aria-expanded="' + apertoParcheggio + '">' +
        'Non attive oggi <span>' + parch.length + '</span>' +
        '<span class="lista-chev' + (apertoParcheggio ? ' aperta' : '') + '">' + ICO('chevronGiu', 15) + '</span></button>' +
        '<div class="lista lista-parcheggio"' + (apertoParcheggio ? '' : ' hidden') + '>' +
        parch.map((x) => attRigaHtml(x.b, { motivo: x.i.motivo })).join('') + '</div>'
      : '') + completateHtml();
}

/* LA RIGA PER AGGIUNGERE. Qui e non in `app/` perché `rigaAggiunta()`
   restituisce già il suo <form>: avvolgerlo aggiungeva un livello
   all'albero. Le opzioni dentro (le pastiglie del quando, la scelta
   dell'area) restano quelle di `app/` — sono un modulo a sé — e i fili li
   attacca ancora `wireAggiunta`. */
function Aggiunta({ id, segnaposto, opzioni }: { id: string; segnaposto: string; opzioni?: string }) {
  return (
    <form className="agg" id={id} autoComplete="off" noValidate>
      <div className="agg-riga">
        <input type="text" className="agg-testo" placeholder={segnaposto}
          aria-label={segnaposto} enterKeyHint="done" />
        <button className="btn btn-mini btn-tinta agg-ok" type="submit" aria-label="Aggiungi">
          <Segno nome="plus" />
          <span className="agg-ok-eti">Aggiungi</span>
        </button>
      </div>
      {opzioni ? <div className="agg-opz" hidden {...html(opzioni)} /> : null}
    </form>
  );
}

/* ---------------------------------------------------------------------- DA FARE
   La struttura è di qui; il markup delle RIGHE no: quello lo fa `attRigaHtml`.
   Non è pigrizia — è l'unico modo di essere certi che la riga sia la STESSA
   riga e non una che le somiglia.
   I comandi sono di React: niente `wireLista`, un ascoltatore solo sul
   contenitore che guarda da quale `data-` arriva il tocco. */
/* LE PROPOSTE DEL SECOND BRAIN. Stanno sopra l'elenco e fuori dai dati:
   diventano attività solo con un sì. Al massimo tre: è un invito, non una
   seconda coda da svuotare. */
function DalSecondBrain() {
  const [, ridisegna] = useState(0);
  useEffect(() => {
    const via = () => ridisegna((n) => n + 1);
    window.addEventListener('lm:ponte', via);
    return () => window.removeEventListener('lm:ponte', via);
  }, []);
  const voci = proposte().slice(0, 3);
  if (!voci.length) return null;
  return (<div id="dal-second-brain">
    <div className="lista-eti"><Segno nome="lightbulb" dim={11} />Proposte dal second brain</div>
    <div className="lista">
      {voci.map((p) => {
        const pr = progetto(p.progetto);
        return (
          <Riga key={p.id} mestiere="ferma" piu="sb-riga" titolo={p.testo} sotto={pr ? pr.titolo : undefined} coda={<>
            <button className="btn btn-mini btn-ghost" onClick={() => rispondi(p, false)}>Ignora</button>
            <button className="btn btn-mini btn-tinta" onClick={() => { rispondi(p, true); toast('Attività aggiunta a «Da fare».', 0, 'lista'); aggiornaNav(); }}>Aggiungi</button>
          </>} />
        );
      })}
    </div>
  </div>);
}

function DaFare({ st }: { st: Stato }) {
  const [q, setQ] = useState(() => schermo.att.query);
  const [, ridisegna] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const totale = st.backlog.length;

  /* i fili della riga per aggiungere: si riattaccano a ogni disegno, perché
     React può aver rifatto il <form>. `wireAggiunta` cerca per id dentro allo
     scopo che gli si dà, e #att-corpo c'è sempre. */
  useEffect(() => {
    const corpo = document.getElementById('att-corpo');
    if (corpo) wireAggiunta(corpo);
  });

  const cerca = totale >= 10 || !!q;

  /* un tocco sulla lista: si guarda da quale `data-` viene e si fa quello.
     È la delega che faceva `wireLista`, ma dichiarata invece che agganciata. */
  const tocca = (e: React.MouseEvent<HTMLDivElement>) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const fatta = t.closest('[data-bkfatta]');
    if (fatta) {
      const id = fatta.getAttribute('data-bkfatta') || '';
      conAnnulla('Attività completata.', 'check', () => {
        const a = LM.backlogInOggi(id);
        if (a) LM.completaAzione(a.id);
      });
      aggiornaNav();
      return;
    }
    const oggi = t.closest('[data-bkoggi]');
    if (oggi) {
      const id = oggi.getAttribute('data-bkoggi') || '';
      const it = LM.load().backlog.find((x) => x.id === id);
      if (!it) return;
      if (it.steps && it.steps.length) {
        const passo = LM.prossimoPassoInOggi(id);
        toast(passo ? 'Prossimo passo aggiunto a Oggi.'
          : 'Nessun passo da aggiungere: sono tutti pianificati o completati.', 0, passo ? 'arrowRight' : 'check');
      } else {
        LM.backlogInOggi(id);
        toast('Attività aggiunta a Oggi.', 0, 'arrowRight');
      }
      aggiornaNav();
      return;
    }
    if (t.closest('[data-completate]')) { schermo.att.completateAperte = !schermo.att.completateAperte; ridisegna((n) => n + 1); return; }
    const riapri = t.closest('[data-riapri]');
    if (riapri) { LM.ripristinaArchivio(riapri.getAttribute('data-riapri') || ''); toast('Attività riaperta.', 0, 'lista'); aggiornaNav(); return; }
    if (t.closest('[data-viaricerca]')) {
      schermo.att.query = ''; setQ('');
      const campo = document.getElementById('att-q');
      if (campo) campo.focus();
      return;
    }
    const apri = t.closest('[data-bkapri]');
    if (apri) {
      const it = LM.load().backlog.find((x) => x.id === apri.getAttribute('data-bkapri'));
      if (it) apriScheda(it.id);
      return;
    }
    const tutte = t.closest('[data-tutte]');
    if (tutte) {
      const primaY = tutte.getBoundingClientRect().top;
      schermo.att.tutteAperte = !schermo.att.tutteAperte;
      ridisegna((n) => n + 1);
      /* si torna dov'eri: il tasto che hai premuto resta sotto al dito */
      requestAnimationFrame(() => {
        const nuovo = box.current ? box.current.querySelector<HTMLElement>('[data-tutte]') : null;
        if (!nuovo) return;
        const delta = nuovo.getBoundingClientRect().top - primaY;
        if (delta) window.scrollBy(0, delta);
        nuovo.focus({ preventScroll: true });
      });
      return;
    }
    const parch = t.closest('[data-parcheggio]');
    if (parch) {
      schermo.att.parcheggioAperto = !schermo.att.parcheggioAperto;
      ridisegna((n) => n + 1);
    }
  };

  if (!totale) {
    return (<>
      <Aggiunta id="agg-bk" segnaposto="Nuova attività" opzioni={opzDaFare()} />
      <DalSecondBrain />
      <div {...html(vuoto(illoInbox(), 'Nessuna attività.', 'Aggiungi un’attività' +
        (st.inbox.length ? ', o sistema le note in «Da sistemare».' : '.')))} />
      <div onClick={tocca} {...html(completateHtml())} />
    </>);
  }

  return (<>
      <Aggiunta id="agg-bk" segnaposto="Nuova attività" opzioni={opzDaFare()} />
      <DalSecondBrain />
      <div className="att-barra">
        {cerca ? (
          <label className="att-cerca">
            <Segno nome="lente" />
            <input type="text" id="att-q" placeholder="Cerca" aria-label="Cerca un’attività"
              value={q} onChange={(e) => { schermo.att.query = e.target.value; setQ(e.target.value); }} />
          </label>
        ) : null}
        <button className={'att-filtro' + (schermo.att.area === 'tutte' ? '' : ' on')} id="att-filtro"
          aria-haspopup="dialog"
          onClick={() => apriFoglio('Mostra solo', 'filtri', { dopo: () => ridisegna((n) => n + 1) })}>
          <Segno nome="imbuto" />
          <span>{nomeFiltro()}</span>
          <span className="lista-chev"><Segno nome="chevronGiu" /></span>
        </button>
      </div>
      <div id="dafare-lista" ref={box} onClick={tocca} {...html(listaHtml(st, q))} />
  </>);
}

/* UNA ABITUDINE DI OGGI: il cerchio da spuntare a sinistra, come in ogni altro
   elenco, poi il nome con l'ora e la serie. */
const LETTERE = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
const ORDINE_SETT = [1, 2, 3, 4, 5, 6, 0];
function cartaOggi(h: Abitudine, tk: string): string {
  const ar = areaById(h.areaId), o = LM.oraAbitudine(h, tk as never), fatta = !!h.fatti[tk];
  const serie = LM.streakAbitudine(h);
  return '<div class="ab-carta' + (fatta ? ' fatta' : '') + '" style="--c-area:' + LM.coloreArea(ar) + '">' +
    '<button class="ab-spunta" data-toggle-ab="' + h.id + '" aria-pressed="' + fatta + '" aria-label="' + (fatta ? 'Segna come da fare: ' : 'Segna come completata: ') + esc(h.testo) + '">' + ICO('check', 13) + '</button>' +
    '<button class="ab-apri" data-abdett="' + h.id + '"><span class="ab-nome">' + esc(h.testo) + '</span>' +
    '<span class="ab-sub">' + (o ? '<b class="ab-ora">' + esc(o) + '</b><span class="ab-punto">·</span>' : '') + ICO(ar.icona, 11) + esc(ar.nome) +
    (serie > 0 ? '<span class="ab-serie">' + ICO('flame', 11, 'fiamma') + serie + '</span>' : '') + '</span></button>' +
    '</div>';
}
/* un'abitudine di altri giorni: il nome e la settimana a lettere */
function rigaAltra(h: Abitudine, finita: boolean): string {
  const ar = areaById(h.areaId);
  const gg = h.giorni && h.giorni.length ? h.giorni : [0, 1, 2, 3, 4, 5, 6];
  return '<button class="ab-altra' + (finita ? ' finita' : '') + '" data-abdett="' + h.id + '" style="--c-area:' + LM.coloreArea(ar) + '">' +
    '<span class="ab-pallino"></span><span class="ab-nome">' + esc(h.testo) + '</span>' +
    (finita ? '<span class="ab-fine">finita</span>'
      : '<span class="ab-sett" aria-label="' + esc(riepilogoGiorni(h.giorni)) + '">' + ORDINE_SETT.map((d) =>
        '<i' + (gg.indexOf(d as never) >= 0 ? ' class="si"' : '') + '>' + LETTERE[d] + '</i>').join('') + '</span>') +
    '</button>';
}

/* ------------------------------------------------------------------- ABITUDINI
   Con un orario la lista prende la forma della giornata: prima quelle che
   hanno un'ora, in ordine, poi quelle che si fanno quando capita.
   Le righe le fa ancora `rigaAbitudine` — stessa ragione delle righe di «Da
   fare»: dev'essere la stessa riga, non una che le somiglia. */
function Abitudini({ st }: { st: Stato }) {
  const [, ridisegna] = useState(0);
  const oggi: Abitudine[] = LM.abitudiniDiOggi().slice().sort((x, y) => {
    if (x.ora && y.ora) return x.ora < y.ora ? -1 : (x.ora > y.ora ? 1 : 0);
    if (x.ora) return -1;
    if (y.ora) return 1;
    return 0;
  });
  const idOggi: Record<string, true> = {};
  oggi.forEach((h) => { idOggi[h.id] = true; });
  const tk = LM.todayKey();
  const finite = st.abitudini.filter((h) => !idOggi[h.id] && !!h.a && h.a < tk);
  const altre = st.abitudini.filter((h) => !idOggi[h.id] && !(h.a && h.a < tk));
  const daFare = oggi.filter((h) => !h.fatti[tk]);
  const conOra = daFare.filter((h) => !!LM.oraAbitudine(h, tk));
  const senzaOra = daFare.filter((h) => !LM.oraAbitudine(h, tk));
  const fatteOggi = oggi.filter((h) => !!h.fatti[tk]);
  const fatte = oggi.filter((h) => !!h.fatti[LM.todayKey()]).length;
  const tutte = oggi.length > 0 && fatte === oggi.length;

  /* i fili della riga per aggiungere: le pastiglie dei giorni e il resto */
  useEffect(() => {
    const corpo = document.getElementById('att-corpo');
    if (!corpo) return;
    const g = corpo.querySelector<HTMLElement>('#agg-ab-giorni');
    if (g) g.querySelectorAll<HTMLElement>('.giorno-chip').forEach((chip) => {
      chip.onclick = () => toccaGiornoNuovo(corpo, chip);
    });
    wireRigaAggiunta(corpo, 'agg-ab', (testo, opz) => {
      const giorni = leggiGiorni(presa(opz.querySelector<HTMLElement>('#agg-ab-giorni')));
      const scritta = presa(opz.querySelector<HTMLInputElement>('#agg-ab-ora')).value;
      const ora = scritta ? comeOra(scritta) : null;
      LM.aggiungiAbitudine(testo, presa(opz.querySelector<HTMLSelectElement>('#agg-ab-area')).value, giorni, { ora: ora });
      toast('«' + testo + '» ' + riepilogoGiorni(giorni) + (ora ? ' alle ' + ora : '') + ', da oggi.', 0, 'refresh');
      ridisegna((n) => n + 1);
      const i = corpo.querySelector<HTMLElement>('#agg-ab .agg-testo');
      if (i) i.focus({ preventScroll: true });
    });
  });

  /* Il tocco si delega su #att-corpo invece che su un contenitore proprio:
     un <div> attorno a tutto sarebbe un elemento in più nell'albero. */
  useEffect(() => {
    const corpo = document.getElementById('att-corpo');
    if (!corpo) return undefined;
    const tocca = (e: Event) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const sp = t.closest('[data-toggle-ab]');
      if (sp) {
        feedbackSpunta(e, LM.completaAbitudine(sp.getAttribute('data-toggle-ab') || ''),
          'Abitudine completata', 'flame');
        ridisegna((n) => n + 1);
        return;
      }
      const d = t.closest('[data-abdett]');
      if (d) apriDettaglioAbitudine(d.getAttribute('data-abdett') || '', () => ridisegna((n) => n + 1));
    };
    corpo.addEventListener('click', tocca);
    return () => corpo.removeEventListener('click', tocca);
  }, []);

  const opzioni = opzioniNuovaAbitudine();

  const ordinate = conOra.slice().sort((x, y) => String(LM.oraAbitudine(x, tk)) < String(LM.oraAbitudine(y, tk)) ? -1 : 1)
    .concat(senzaOra, fatteOggi);
  const quota = oggi.length ? fatte / oggi.length : 0;
  const C = 2 * Math.PI * 26;
  return (<>
    {oggi.length ? (
      <div className={'ab-testa' + (tutte ? ' piena' : '')}>
        <svg className="ab-anello" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="26" className="ab-anello-fondo" />
          {quota > 0 ? <circle cx="32" cy="32" r="26" className="ab-anello-pieno" strokeDasharray={(C * quota).toFixed(1) + ' ' + C.toFixed(1)} transform="rotate(-90 32 32)" /> : null}
        </svg>
        <div className="ab-testa-testo">
          <b>{tutte ? 'Tutte completate' : fatte + ' di ' + oggi.length}</b>
          <span>{tutte ? 'per oggi' : 'oggi'}</span>
        </div>
      </div>
    ) : null}
    {oggi.length ? <div className="ab-oggi" {...html(ordinate.map((h) => cartaOggi(h, tk)).join(''))} /> : (st.abitudini.length
      ? <div className="vuoto">Nessuna abitudine oggi.</div>
      : <div {...html(vuoto(illoSettimana(), 'Nessuna abitudine.', 'Aggiungi un’abitudine semplice. Compare nei giorni che scegli.'))} />)}
    <div className="ab-nuova">
      <Aggiunta id="agg-ab" segnaposto="Nuova abitudine" opzioni={opzioni} />
    </div>
    {altre.length ? <>
      <div className="gr-titolo">Altri giorni</div>
      <div className="gr" {...html(altre.map((h) => rigaAltra(h, false)).join(''))} />
    </> : null}
    {finite.length ? (
      <details className="ab-finite">
        <summary className="gr-titolo">Terminate <span className="lista-eti-n">{finite.length}</span></summary>
        <div className="gr" {...html(finite.map((h) => rigaAltra(h, true)).join(''))} />
      </details>
    ) : null}
  </>);
}

/* ------------------------------------------------------------------ LA SCHERMATA */
/* La fila delle linguette la crea il registro come figlia diretta di #vista,
   perché `sottoNav` la sposta appena dopo. Qui si dice solo com'è fatta.
   Il numero di note in coda decide fra tre linguette e due, e quello si sa
   solo leggendo i dati: per questo è una funzione. */
export const lingueAttivita = () => ({
  id: 'att-tabs',
  classi: 'segmenti sez-nav tabs-fisse' +
    (LM.load().inbox.length ? '' : ' tabs-due') + ' att-tabs'
});

export default function Attivita({ fila }: { fila: HTMLElement | null }) {
  const s = usaLM((lm) => lm.load());
  const nInbox = s.inbox.length;

  /* «Da sistemare» esiste solo con una coda da svuotare: se ci si stava
     dentro e la coda finisce, si scivola su «Da fare» invece di restare su
     una linguetta che non c'è più */
  const ammessi: Record<string, boolean> = { dafare: true, abitudini: true, sistemare: nInbox > 0 };
  const [tab, setTab] = useState<Tab>(() => {
    const t = schermo.att.tab;
    return (t && t !== 'sistemare' && ammessi[t]) || (t === 'sistemare' && nInbox)
      ? t as Tab
      : (nInbox ? 'sistemare' : 'dafare');
  });
  const quale: Tab = ammessi[tab] ? tab : (nInbox ? 'sistemare' : 'dafare');
  useEffect(() => { schermo.att.tab = quale; }, [quale]);

  /* il corpo entra quando cambia linguetta */
  const corpo = useRef<HTMLDivElement>(null);
  const vistaPrima = useRef<Tab | null>(null);
  useEffect(() => {
    /* anche al primo disegno: nel codice di prima la linguetta mostrata
       partiva indefinita, quindi il corpo entrava. Saltarlo qui voleva dire
       che la prima apertura non si muoveva e tutte le altre sì — una
       differenza che si vede. */
    if (corpo.current && vistaPrima.current !== quale) animaIngresso(corpo.current);
    vistaPrima.current = quale;
  }, [quale]);

  const nAb = LM.abitudiniDiOggi().filter((h) => !h.fatti[LM.todayKey()]).length;

  return (
    <>
      {/* le linguette vivono nel loro contenitore, ovunque sottoNav lo porti */}
      {fila && createPortal(<>
        {nInbox ? <Linguetta id="sistemare" ico="inbox" eti="Da sistemare" n={nInbox}
          attiva={quale === 'sistemare'} onScegli={setTab} /> : null}
        <Linguetta id="dafare" ico="lista" eti="Da fare" n={s.backlog.length}
          attiva={quale === 'dafare'} onScegli={setTab} />
        <Linguetta id="abitudini" ico="refresh" eti="Abitudini" n={nAb}
          attiva={quale === 'abitudini'} onScegli={setTab} />
      </>, fila)}
      <Testa titolo="Attività" giaNellaNav />
      <div id="att-corpo" ref={corpo}>
        {quale === 'sistemare' && nInbox ? <Smista st={s} /> : null}
        {quale === 'dafare' ? <DaFare st={s} /> : null}
        {quale === 'abitudini' ? <Abitudini st={s} /> : null}
      </div>
    </>
  );
}
