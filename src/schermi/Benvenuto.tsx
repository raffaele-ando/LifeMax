/* IL BENVENUTO. Due parti. La PORTA, per chi arriva: cosa fa l'app in una frase,
   e due strade — «Inizia» per chi è nuovo, «Accedi» per chi torna. Poi il
   PERCORSO: una domanda per schermata, risposte grandi da toccare, «Continua»
   sempre nello stesso posto sotto il pollice.
   Ogni risposta cambia davvero qualcosa nell'app (le aree, la schermata di
   partenza, il timer): una domanda che non serve a niente è solo un passo in più
   prima di cominciare. In fondo il riepilogo e — solo lì, quando c'è già qualcosa
   da perdere — l'invito a salvarlo in un account. */
import { segnoNoto } from '../grafica/icone';
import type { NomeSegno } from '../grafica/icone';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LM } from '../dati/dati';
import { Google, Marchio } from '../grafica/Marchi';
import { presa } from '../tipi/presa';
import { Segno } from '../componenti/componenti';
import { usaAccount } from '../componenti/Salvataggio';
import { applicaTema } from '../app/aspetto';
import { toast } from '../app/messaggi';
import { festeggia } from '../app/suoni';
import { render } from '../app/app';
import { benvenutoAperto, chiudiBenvenuto } from '../app/viste/benvenuto';

type Difficolta = 'cominciare' | 'concentrazione' | 'costanza' | 'ricordare' | 'capire';
const DIFFICOLTA: { id: Difficolta; ico: NomeSegno; nome: string; desc: string; parti: string; consiglio: string }[] = [
  { id: 'cominciare', ico: 'play', nome: 'Iniziare', desc: 'So cosa fare, ma non inizio.', parti: 'oggi',
    consiglio: 'Se fai fatica a iniziare, tocca «Timer». Dopo cinque minuti decidi se continuare.' },
  { id: 'concentrazione', ico: 'mirino', nome: 'Mantenere la concentrazione', desc: 'Inizio e mi distraggo a metà.', parti: 'oggi',
    consiglio: 'Il timer alterna 25 minuti di lavoro e 5 di pausa.' },
  { id: 'costanza', ico: 'flame', nome: 'Essere costante', desc: 'Inizio bene, poi smetto dopo qualche giorno.', parti: 'rituali',
    consiglio: 'Inizia dai rituali: un minuto al mattino e due la sera, ogni giorno.' },
  { id: 'ricordare', ico: 'nota', nome: 'Ricordarmi le cose', desc: 'Idee e impegni mi sfuggono.', parti: 'inbox',
    consiglio: 'Quando ti viene in mente qualcosa, tocca «+» e scrivi una nota. La sistemi dopo.' },
  { id: 'capire', ico: 'flask', nome: 'Capire cosa funziona', desc: 'Non so cosa mi aiuta davvero.', parti: 'plancia',
    consiglio: 'In Andamento vedi come vanno le tue aree. Dopo qualche giorno puoi provare un esperimento.' }
];
const NOME_PARTENZA: Record<string, string> = { oggi: 'Oggi', rituali: 'Rituali', inbox: 'Attività', plancia: 'Andamento' };
const IDEE = ['Finire gli studi', 'Stare meglio', 'Lanciare il mio progetto', 'Essere più presente con gli altri'];
const PASSI = ['nome', 'aree', 'difficolta', 'obiettivo', 'pronto'] as const;

interface Scelte { nome: string; visione: string; aree: string[]; difficolta: Difficolta | '' }

const cloudPronto = (): boolean => !!(window.LMCloud && window.LMCloud.available) || !!(window.LM_AUTH && window.LM_AUTH.available);
const accedi = () => { if (window.LMCloud && window.LMCloud.available) void window.LMCloud.signIn(); };

function Perche({ ico, tit, testo }: { ico: NomeSegno; tit: string; testo: string }) {
  return <div className="bv-perche-voce"><span className="bv-perche-ico"><Segno nome={ico} dim={18} /></span><div><b>{tit}</b><p>{testo}</p></div></div>;
}

/* un pezzo dell'app vera, non un personaggio: si vede subito cosa si sta per
   usare */
function Anteprima() {
  return (
    <div className="bv-scena" aria-hidden="true"><div className="bv-anteprima">
      <div className="bv-ant-testa"><b>martedì 18 agosto</b><span className="bv-ant-passo"><i style={{ width: '66%' }} /></span><small>2 di 3</small></div>
      <div className="bv-ant-carta">
        <span className="bv-ant-eti"><i className="bv-ant-punto" />Studio · adesso</span>
        <b className="bv-ant-tit">Ripasso capitolo 4</b>
        <span className="bv-ant-tasti"><span className="bv-ant-ok"><Segno nome="check" dim={13} /> Fatto</span><span className="bv-ant-timer"><Segno nome="durata" dim={13} /> Timer</span></span>
      </div>
      <div className="bv-ant-riga fatta"><span className="bv-ant-spunta"><Segno nome="check" dim={11} /></span>Camminata 20 minuti</div>
      <div className="bv-ant-riga"><span className="bv-ant-spunta" />Chiamare la nonna</div>
      <span className="bv-bolla b3"><Segno nome="flame" dim={13} piu="fiamma" /> 7 giorni di fila</span>
    </div></div>
  );
}

function Porta({ onInizia }: { onInizia: () => void }) {
  const chi = usaAccount().user, cloud = cloudPronto();
  return (
    <div className="bv bv-porta">
      <header className="bv-alto"><span className="bv-logo"><Marchio dim={28} /> LifeMax</span>
        {cloud && !chi ? <button className="bv-link-alto" data-bv="accedi" onClick={accedi}>Accedi</button> : null}</header>
      <main className="bv-eroe">
        <Anteprima />
        <div className="bv-testo">
          <p className="bv-occhiello">Pianifica. Completa. Misura.</p>
          <h1>La tua giornata, <em>un’attività alla volta.</em></h1>
          <p className="bv-sotto">LifeMax ti mostra l’attività da fare adesso e conserva le altre per dopo. È pensata per chi ha difficoltà con costanza e concentrazione.</p>
          <div className="bv-azioni">
            <button className="bv-cta" data-bv="inizia" onClick={onInizia}>{chi ? 'Continua' : 'Inizia'}</button>
            {chi ? <p className="bv-dentro"><Segno nome="cloudCheck" /> Accesso come <b>{chi.name || chi.email}</b></p>
              : cloud ? <button className="bv-secondario" data-bv="accedi" onClick={accedi}>Accedi</button> : null}
          </div>
          <p className="bv-piccolo">Gratis. Puoi iniziare senza account e collegarlo quando vuoi.</p>
        </div>
      </main>
      <section className="bv-perche" aria-label="Cosa fa LifeMax">
        <Perche ico="nota" tit="Aggiungi note in un secondo" testo="Salvi una nota con un tocco. Decidi dopo cosa farne." />
        <Perche ico="target" tit="Un’attività alla volta" testo="Vedi la prossima attività, non un elenco lungo." />
        <Perche ico="flask" tit="Scopri cosa ti aiuta" testo="Piccoli esperimenti sui tuoi dati, non sulle medie degli altri." />
      </section>
    </div>
  );
}

/* sul telefono la tastiera non si apre da sola: coprirebbe la domanda */
function usaFuoco<T extends HTMLElement>() {
  const rif = useRef<T>(null);
  useEffect(() => { if (rif.current && window.matchMedia('(pointer: fine)').matches) rif.current.focus(); }, []);
  return rif;
}

function Nome({ s, cambia, avanti }: { s: Scelte; cambia: (p: Partial<Scelte>) => void; avanti: () => void }) {
  return <input className="bv-campo" id="bv-nome" ref={usaFuoco<HTMLInputElement>()} type="text" autoComplete="given-name" enterKeyHint="next" maxLength={40} placeholder="Il tuo nome" aria-label="Il tuo nome"
    defaultValue={s.nome} onChange={(e) => cambia({ nome: e.target.value.trim() })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); avanti(); } }} />;
}
function Obiettivo({ s, cambia }: { s: Scelte; cambia: (p: Partial<Scelte>) => void }) {
  const campo = usaFuoco<HTMLTextAreaElement>();
  return <>
    <textarea className="bv-campo bv-area" id="bv-obiettivo" ref={campo} rows={3} maxLength={140} placeholder="Per esempio: finire gli esami" aria-label="Il tuo obiettivo"
      defaultValue={s.visione} onChange={(e) => cambia({ visione: e.target.value.trim() })} />
    <div className="bv-idee">{IDEE.map((t) => <button className="bv-idea" data-idea={t} key={t} onClick={() => { cambia({ visione: t }); if (campo.current) campo.current.value = t; }}>{t}</button>)}</div>
  </>;
}
function Aree({ s, cambia }: { s: Scelte; cambia: (p: Partial<Scelte>) => void }) {
  return <div className="bv-griglia">{LM.AREE_DEFAULT.map((a) => {
    const on = s.aree.includes(a.id);
    return <button className={'bv-tessera' + (on ? ' on' : '')} data-area={a.id} aria-pressed={on} style={{ '--c-area': LM.coloreArea(a) }} key={a.id}
      onClick={() => cambia({ aree: on ? s.aree.filter((x) => x !== a.id) : s.aree.concat(a.id) })}>
      <span className="bv-tessera-ico"><Segno nome={segnoNoto(a.icona)} dim={26} /></span><span className="bv-tessera-nome">{a.nome}</span>
      <span className="bv-spunta"><Segno nome="check" dim={13} /></span></button>;
  })}</div>;
}
function Cosa({ s, scegli }: { s: Scelte; scegli: (d: Difficolta) => void }) {
  return <div className="bv-scelte">{DIFFICOLTA.map((d) => {
    const on = s.difficolta === d.id;
    return <button className={'bv-scelta' + (on ? ' on' : '')} data-diff={d.id} role="radio" aria-checked={on} key={d.id} onClick={() => scegli(d.id)}>
      <span className="bv-scelta-ico"><Segno nome={d.ico} dim={18} /></span>
      <span className="bv-scelta-testo"><b>{d.nome}</b><small>{d.desc}</small></span>
      <span className="bv-radio" /></button>;
  })}</div>;
}
function Pronto({ s }: { s: Scelte }) {
  const chi = usaAccount().user, d = presa(DIFFICOLTA.find((x) => x.id === s.difficolta) || DIFFICOLTA[0]);
  useEffect(() => { festeggia('pieno'); }, []);
  return <>
    <div className="bv-festa" aria-hidden="true"><span className="bv-festa-cerchio"><Segno nome="check" dim={26} /></span></div>
    <ul className="bv-riepilogo">
      <li><Segno nome={d.ico} dim={18} /><span>Inizia da <b>{NOME_PARTENZA[d.parti]}</b>. {d.consiglio}</span></li>
      <li><Segno nome="aree" dim={18} /><span>{s.aree.length + (s.aree.length === 1 ? ' area: ' : ' aree: ') + s.aree.map((id) => { const a = LM.AREE_DEFAULT.find((x) => x.id === id); return a ? a.nome : ''; }).join(', ') + '.'}</span></li>
      {s.visione ? <li><Segno nome="star" dim={18} /><span>{s.visione}</span></li> : null}
    </ul>
    {chi ? <p className="bv-salvato"><Segno nome="cloudCheck" /> Dati salvati nel tuo account e disponibili su tutti i dispositivi.</p>
      : cloudPronto() ? <div className="bv-conto"><b>Usa LifeMax su più dispositivi</b><p>Con un account Google trovi gli stessi dati su telefono e computer.</p>
        <button className="bv-google" data-bv="accedi" onClick={accedi}><Google dim={18} /> Continua con Google</button></div> : null}
  </>;
}

function fine(scelte: Scelte, conDemo: boolean): void {
  if (conDemo) LM.seedDemo();
  const s = LM.load();
  s.onboarded = true;
  if (scelte.nome) s.profilo.nome = scelte.nome;
  if (scelte.visione) s.profilo.visione = scelte.visione;
  if (scelte.aree.length) s.areeAttive = scelte.aree.slice();
  const d = DIFFICOLTA.find((x) => x.id === scelte.difficolta);
  if (d) {
    s.profilo.difficolta = d.id;
    if (d.id === 'cominciare' || d.id === 'concentrazione') s.profilo.timer = { ...s.profilo.timer, predefinito: d.id === 'cominciare' ? 'avvio' : 'pomodoro' };
  }
  LM.save();
  chiudiBenvenuto();
  location.hash = '#/' + (d ? d.parti : 'oggi');
  applicaTema();
  render();
  toast(conDemo ? 'Questi sono dati di esempio. Per rimuoverli, tocca «Rimuovi» in alto.'
    : scelte.nome ? 'Tutto pronto, ' + scelte.nome + '.' : 'Tutto pronto.', 0, 'sparkles');
}

function Percorso() {
  /* -1 è la porta; poi le domande */
  const [dove, mettiDove] = useState({ passo: -1, verso: 1 }), [s, metti] = useState<Scelte>({ nome: '', visione: '', aree: [], difficolta: '' });
  const attesa = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(attesa.current); }, []);
  const cambia = (p: Partial<Scelte>) => metti((x) => ({ ...x, ...p }));
  const vai = (d: number) => { clearTimeout(attesa.current); mettiDove((x) => ({ passo: Math.max(-1, Math.min(PASSI.length - 1, x.passo + d)), verso: d })); window.scrollTo(0, 0); };
  if (dove.passo < 0) return <Porta onInizia={() => vai(1)} />;
  const q = presa(PASSI[dove.passo]), n = dove.passo + 1, avanti = () => { if (q === 'pronto') fine(s, false); else vai(1); };
  /* una scelta singola porta avanti da sola, dopo un attimo per vederla accesa */
  const scegli = (d: Difficolta) => { cambia({ difficolta: d }); clearTimeout(attesa.current); attesa.current = setTimeout(() => vai(1), 280); };
  const DOMANDE: Record<typeof PASSI[number], { titolo: string; sotto: string; corpo: ReactNode; salta?: () => void; valida?: boolean }> = {
    nome: { titolo: 'Come ti chiami?', sotto: 'Il nome serve solo per salutarti.', corpo: <Nome s={s} cambia={cambia} avanti={avanti} />, salta: () => cambia({ nome: '' }) },
    aree: { titolo: (s.nome ? 'Ciao, ' + s.nome + '. ' : '') + 'Quali aree vuoi seguire?', sotto: 'Scegli una o più aree. Puoi modificarle in seguito.', corpo: <Aree s={s} cambia={cambia} />, valida: s.aree.length > 0 },
    difficolta: { titolo: 'Cosa ti mette più in difficoltà?', sotto: 'Scegli la difficoltà principale. La schermata iniziale dipende da questa scelta.', corpo: <Cosa s={s} scegli={scegli} />, valida: !!s.difficolta },
    obiettivo: { titolo: 'Qual è il tuo obiettivo?', sotto: 'Lo trovi nel Profilo.', corpo: <Obiettivo s={s} cambia={cambia} />, salta: () => cambia({ visione: '' }) },
    pronto: { titolo: 'LifeMax è pronta' + (s.nome ? ', ' + s.nome : '') + '.', sotto: 'Ecco le tue scelte.', corpo: <Pronto s={s} /> }
  };
  const d = DOMANDE[q];
  return (
    <div className="bv bv-percorso">
      <header className="bv-barra">
        <button className="bv-indietro" data-bv="indietro" aria-label="Indietro" onClick={() => vai(-1)}><Segno nome="arrowRight" dim={18} /></button>
        <div className="bv-avanzamento" role="progressbar" aria-valuemin={1} aria-valuemax={PASSI.length} aria-valuenow={n} aria-label={'Passo ' + n + ' di ' + PASSI.length}><i style={{ width: Math.round(n / PASSI.length * 100) + '%' }} /></div>
        {d.salta ? <button className="bv-salta" data-bv="salta" onClick={() => { if (d.salta) d.salta(); vai(1); }}>Salta</button> : <span className="bv-salta-posto" />}
      </header>
      <main className={'bv-domanda ' + (dove.verso > 0 ? 'da-destra' : 'da-sinistra')} key={q}>
        <h1>{d.titolo}</h1><p className="bv-sotto">{d.sotto}</p>{d.corpo}
      </main>
      <footer className="bv-piede">
        <button className="bv-cta" data-bv="avanti" disabled={d.valida === false} onClick={avanti}>{q === 'pronto' ? 'Inizia' : 'Continua'}</button>
        {q === 'pronto' ? <button className="bv-link" data-bv="esempio" onClick={() => fine(s, true)}>Prova con dati di esempio</button> : null}
      </footer>
    </div>
  );
}

export default function Benvenuto() { return benvenutoAperto() ? <Percorso /> : null; }
