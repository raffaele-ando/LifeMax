/* SONNO, PASTI E COSE FATTE SENZA SCRIVERLE

   Tre dati che l'app non può sapere da sola. Chi ha l'ADHD non tiene un
   registro: se il dato dev'essere inserito di sua iniziativa, non c'è. Perciò si
   chiedono quando la risposta esiste — la notte al mattino, il resto la sera —
   una volta al giorno, e «non adesso» è sempre una risposta valida.

   LA PRECISIONE. «Mi sono svegliato alle 7:30» detto da chi ha guardato la
   sveglia e da chi tira a indovinare sono due numeri diversi con lo stesso
   aspetto. Chi tiene alla precisione, se non può dire «più o meno», preferisce
   non rispondere. La scelta si preseleziona da COME si dà l'orario: «Come sempre»
   vale approssimativo, cambiare l'ora vale preciso. */
import { useRef, useState } from 'react';
import type { RefObject } from 'react';
import { LM } from '../../dati/dati';
import { ora as comeOra } from '../../tipi/stato';
import type { Ora, Pasto } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { SceltaArea, SegnoArea } from '../../componenti/aree';
import { RigaAggiunta } from '../../componenti/RigaAggiunta';
import { usaCambioNativo } from '../../componenti/nativo';
import { areaById, areaNuova } from '../../app/righe';
import { schermo } from '../../app/stato';
import type { Precisione } from '../../app/stato';
import { conAnnulla, toast } from '../../app/messaggi';
import { fmtOre } from '../../app/tempo';
import { render } from '../../app/app';

type OrariNotte = { sonno: Ora | null; sveglia: Ora | null; prec: Precisione };
/* chi sta sopra può leggere gli orari scritti: nel registro c'è un «Fatto» solo */
export type LeggiNotte = RefObject<(() => OrariNotte) | null>;

/* QUANDO LA NOTTE È GIÀ REGISTRATA la domanda non sparisce: diventa una riga che
   dice cosa c'è scritto, con «Cambia» accanto. */
export function Notte({ dopo, senzaSalva, leggi }: { dopo?: () => void; senzaSalva?: boolean; leggi?: LeggiNotte }) {
  const t = LM.todayKey(), r = LM.ritmoDi(t), g = LM.load().ritmoGiorno[t] || {};
  const [cambia, mettiCambia] = useState(false);
  const [prec, vediPrec] = useState<Precisione>(g.prec === 'preciso' ? 'preciso' : 'circa');
  /* la precisione scelta A MANO vince su tutto */
  const aMano = useRef(false), righe = useRef<HTMLDivElement>(null), sonno = useRef<HTMLInputElement>(null), sveglia = useRef<HTMLInputElement>(null);
  /* CHI CAMBIA L'ORA STA DANDO UN NUMERO: la scelta si sposta su «precisi» da sé,
     e si VEDE spostarsi */
  usaCambioNativo(righe, () => { if (!aMano.current) vediPrec('preciso'); }, [cambia]);
  const leggiOra = (x: RefObject<HTMLInputElement | null>) => (x.current && x.current.value ? comeOra(x.current.value) : null);
  const scritti = (): OrariNotte => ({ sonno: leggiOra(sonno), sveglia: leggiOra(sveglia), prec });
  const chiusa = !!(g.sveglia || g.sonno) && !cambia;
  if (leggi) leggi.current = chiusa ? null : scritti;
  const fine = () => { mettiCambia(false); if (dopo) dopo(); render(); };
  const salva = (o: OrariNotte) => {
    LM.registraNotte(t, o);
    const m = LM.minutiSonno(t);
    toast('Notte registrata: ' + Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') + (o.prec === 'circa' ? ' (orario approssimativo)' : ''), 0, 'bed');
    fine();
  };
  if (chiusa) {
    /* nome sopra, valore sotto, comando a destra: incolonnati non si possono
       incontrare, a nessuna larghezza */
    return (
      <div id="blocco-notte">
        <div className="lista"><div className="lista-riga">
          <span className="diario-ico" aria-hidden="true"><Segno nome="bed" /></span>
          <span className="lista-corpo"><span className="lista-tit">Sonno</span>
            <span className="lista-sub">{(g.prec === 'preciso' ? '' : 'verso le ') + r.sonno + ' → ' + r.sveglia + ' · ' + fmtOre(LM.minutiSonno(t))}</span></span>
          <button className="btn btn-mini" id="notte-cambia" onClick={() => mettiCambia(true)}>Cambia</button>
        </div></div>
      </div>
    );
  }
  const scegli = (v: Precisione) => () => { aMano.current = true; vediPrec(v); };
  return (
    <div id="blocco-notte">
      <div className="rit-sez"><span>Sonno</span><button className="sp-link" id="notte-solito" onClick={() => salva({ sonno: r.sonnoRoutine, sveglia: r.svegliaRoutine, prec: 'circa' })}>Come sempre · {r.sonnoRoutine}–{r.svegliaRoutine}</button></div>
      <div className="lista" ref={righe}>
        <div className="lista-riga sc-riga"><span className="sc-eti"><Segno nome="bed" /> A letto</span>
          <span className="sc-val"><input type="time" id="notte-sonno" key={r.sonno} ref={sonno} className="sc-inline" defaultValue={r.sonno} aria-label="Ora di andare a letto" /></span></div>
        <div className="lista-riga sc-riga"><span className="sc-eti"><Segno nome="sun" /> Sveglia</span>
          <span className="sc-val"><input type="time" id="notte-sveglia" key={r.sveglia} ref={sveglia} className="sc-inline" defaultValue={r.sveglia} aria-label="Ora del risveglio" /></span></div>
        <div className="lista-riga sc-riga sc-riga-alta"><span className="sc-eti">Precisione</span>
          <span className="sc-val q-chips" id="notte-prec">
            <button className={'q-chip' + (prec === 'circa' ? ' on' : '')} data-prec="circa" onClick={scegli('circa')}>Orario approssimativo</button>
            <button className={'q-chip' + (prec === 'preciso' ? ' on' : '')} data-prec="preciso" onClick={scegli('preciso')}>precisi</button>
          </span></div>
      </div>
      <div className="rit-azioni">
        <button className="btn btn-tinta" id="notte-salva" hidden={senzaSalva} onClick={() => salva(scritti())}>Salva</button>
        <button className="sp-link" id="notte-boh" onClick={() => {
          /* nessun orario: il giorno resta sul ritmo di base. Meglio un dato che
             non c'è di un numero inventato. */
          LM.segnaChiesto(t, 'notte');
          toast('Orari di stanotte non registrati.', 0, 'check');
          fine();
        }}>Non ricordo gli orari</button>
      </div>
    </div>
  );
}

/* LA TERZA RISPOSTA È IL CAMPO DELL'ORA, non un tasto che lo apre: fra il dito e
   l'orologio del sistema non c'è niente di nostro. Ed è `.sc-inline`, senza
   cornice: un campo con la cornice se la vede ridisegnare da grafica/angoli.ts, e
   su Android l'orologio si richiude se il campo che l'ha aperto viene toccato
   mentre è aperto.
   Parte vuoto apposta: con dentro l'ora solita, riscegliere quella stessa ora non
   farebbe scattare nulla. */
function RigaPasto({ pa, rifai }: { pa: Pasto; rifai: () => void }) {
  const t = LM.todayKey(), riga = useRef<HTMLSpanElement>(null), risp = pa.fatto, altra = risp === true && pa.prec === 'preciso';
  const segna = (fatto: boolean, ora: Ora | null, prec: Precisione) => { LM.registraPasto(t, pa.id, { fatto, ora, prec }); rifai(); };
  /* si salva quando l'ora è SCELTA: un pasto registrato all'ora sbagliata e poi
     corretto lascia due righe nel diario */
  usaCambioNativo(riga, (n) => { const v = (n as HTMLInputElement).value; if (v) segna(true, comeOra(v), 'preciso'); }, [pa.id, pa.ora, risp]);
  return (
    <div className="lista-riga sc-riga sc-riga-alta" data-pasto={pa.id} data-psolito={pa.ora || ''}>
      {/* la risposta si legge SOTTO il nome: dentro al tasto lo allargava, e la
          riga si muoveva sotto il dito */}
      <span className="sc-eti"><Segno nome="utensils" /> {pa.nome}
        <small className="rec-solito">{risp === true ? (altra ? 'alle ' : 'verso le ') + pa.ora : risp === false ? 'saltato' : 'di solito alle ' + pa.ora}</small></span>
      <span className="sc-val q-chips" ref={riga} key={String(risp) + pa.ora}>
        <button className={'q-chip' + (risp === true && !altra ? ' on' : '')} data-pfatto="si" onClick={() => segna(true, pa.ora || null, 'circa')}>sì</button>
        <button className={'q-chip' + (risp === false ? ' on' : '')} data-pfatto="no" onClick={() => segna(false, null, 'circa')}>no</button>
        <span className={'rec-alt' + (altra ? ' on' : '')}><span className="rec-alt-eti">a un’altra ora</span>
          <input type="time" className="sc-inline rec-ora" data-poraval="1" required aria-label={pa.nome + ' a un’altra ora'} />
          <span className="rec-ico" aria-hidden="true"><Segno nome="clock" /></span></span>
      </span>
    </div>
  );
}

/* `tutti`: nel pannello che chiede da sé solo i pasti di cui si può già parlare;
   nella sezione ci sono sempre tutti, perché una pagina che a colazione mostra
   una voce e a cena tre non è un posto, è un indovinello. */
export function PastiEFatte({ tutti, prima, dopo }: { tutti?: boolean; prima?: () => void; dopo: () => void }) {
  const t = LM.todayKey(), adesso = LM.oraDelGiorno();
  /* vale nella pagina e nel pannello: `render()` da solo ridisegna solo la pagina */
  const [, giro] = useState(0), rifai = () => { giro((n) => n + 1); render(); };
  const pasti = (LM.ritmoDi(t).pasti || []).filter((p) => tutti || LM.minutiDaOra(p.ora) <= adesso + 30);
  const fatte = LM.load().azioni.filter((a) => a.data === t && a.dopo);
  /* si parte dall'area di chi scrive: una camminata messa d'ufficio in «Studio»
     è un dato sbagliato */
  const base = areaNuova(), area = useRef(''), ora = useRef<HTMLInputElement>(null);
  const aggiungi = (testo: string) => {
    LM.registraFatta(testo, area.current || base, { ora: ora.current && ora.current.value ? comeOra(ora.current.value) : null });
    toast('Attività aggiunta a Oggi.', LM.XP_EVENTI.azione, 'check');
    if (ora.current) ora.current.value = '';
    rifai();
  };
  return (
    <div id="blocco-recupero">
      {pasti.length ? <>
        <div className="rit-sez"><span>Pasti</span></div>
        <div className="lista">{pasti.map((pa) => <RigaPasto pa={pa} rifai={rifai} key={pa.id} />)}</div>
      </> : null}
      <div className="rit-sez"><span>{'Altre attività completate' + (fatte.length ? ' · ' + fatte.length : '')}</span></div>
      <RigaAggiunta id="agg-fatto" segnaposto="Cosa hai fatto?" onInvio={aggiungi}>
        <label className="agg-area"><span className="agg-eti">in</span><SceltaArea id="agg-fatto-area" area={base} onScegli={(a) => { area.current = a; }} /></label>
        <label className="agg-area"><span className="agg-eti">ora</span><input type="time" id="agg-fatto-ora" ref={ora} className="sc-inline" aria-label="Ora approssimativa" /></label>
      </RigaAggiunta>
      {fatte.length ? <div className="lista mt-s">
        {fatte.map((a) => (
          <div className="lista-riga" data-fid={a.id} key={a.id}>
            <span className="diario-ico ok" aria-hidden="true"><Segno nome="check" /></span>
            <span className="lista-corpo"><span className="lista-tit"><SegnoArea area={areaById(a.areaId)} piu="tit-area" />{a.testo}</span>
              {a.ora ? <span className="lista-sub">verso le {a.ora}</span> : null}</span>
            <button className="icona-btn icona-pericolo" data-ftogli={a.id} title="Rimuovi" aria-label={'Rimuovi «' + a.testo + '»'}
              onClick={() => { conAnnulla('Attività rimossa.', 'trash', () => { LM.rimuoviAzione(a.id); }); rifai(); }}><Segno nome="trash" /></button>
          </div>
        ))}
      </div> : null}
      <div className="rit-azioni"><button className="btn btn-primario" id="rec-fine" onClick={() => {
        if (prima) prima();
        LM.segnaChiesto(t, 'giorno');
        toast('Dati della giornata salvati.', 0, 'check');
        dopo(); render();
      }}>Fatto</button></div>
    </div>
  );
}

/* UN SOLO «FATTO»: gli orari scritti si registrano col tasto in fondo, insieme ai
   pasti, e il rituale si chiude. */
export function Registro() {
  const notte: LeggiNotte = useRef(null);
  return <>
    <div className="card"><Notte senzaSalva leggi={notte} /></div>
    <div className="card"><PastiEFatte tutti
      prima={() => { const o = notte.current ? notte.current() : null; if (o && (o.sonno || o.sveglia)) LM.registraNotte(LM.todayKey(), o); }}
      dopo={() => { if (schermo.ritualiAperti) delete schermo.ritualiAperti['registro']; }} /></div>
  </>;
}
