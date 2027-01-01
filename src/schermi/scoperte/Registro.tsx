/* COSA FUNZIONA PER ME, senza fare un esperimento.

   L'esperimento è la cosa giusta e nessuno la fa: due settimane di base, due di
   prova, e intanto le cose che uno capisce su di sé arrivano ogni giorno. Qui
   una riga basta. Le tre scelte:

   · DUE MUCCHI, non un voto. «Funziona» / «Non funziona» è il verdetto che uno
     ha già in testa quando apre l'app.
   · COME FAI A SAPERLO, scritto accanto: notato una volta, ogni volta, misurato.
     Senza, scrivere «funziona» dopo averlo visto UNA volta sembra un'affermazione
     più grossa di quella che è, e chi tiene alla precisione non scrive niente.
   · SI GIRA. Una cosa che funzionava smette di funzionare: il tasto a sinistra
     sposta la riga nell'altro mucchio senza aprire niente. */
import { maiuscola } from '../../app/parole';
import { CorpoRiga } from '../../componenti/righe';
import { Pastiglia } from '../../componenti/Tasto';
import type { NomeSegno } from '../../grafica/icone';
import { useRef, useState } from 'react';
import { LM } from '../../dati/dati';
import type { Lezione, Verso } from '../../tipi/stato';
import { IlloFlask } from '../../grafica/Illustrazioni';
import { Segno } from '../../componenti/Segno';
import { Etichetta } from '../../componenti/Testa';
import { SceltaArea, SegnoArea } from '../../componenti/aree';
import { RigaAggiunta } from '../../componenti/RigaAggiunta';
import { Vuoto } from '../../componenti/Vuoto';
import { areaById } from '../../app/aree';
import { toast } from '../../app/messaggi';
import { apriFoglio } from '../../app/iscrizioni';
import { render } from '../../app/app';

const VERSI: Record<Verso, { ico: NomeSegno; eti: string }> = {
  si: { ico: 'funziona', eti: 'Funziona' }, no: { ico: 'nonFunziona', eti: 'Non funziona' }
};

function apriLezione(id: string): void {
  if (!LM.trovaLezione(id)) return;
  apriFoglio('Scoperta', 'lezione', { id }, false, { nome: 'Scoperta', apri: () => { apriLezione(id); } });
}

function RigaLezione({ l }: { l: Lezione }) {
  const v = VERSI[l.verso] || VERSI.si, altro = l.verso === 'si' ? VERSI.no : VERSI.si;
  const esp = l.espId ? LM.load().esperimenti.find((x) => x.id === l.espId) : null;
  const area = l.areaId ? areaById(l.areaId) : null;
  const gira = () => {
    const g = LM.giraLezione(l.id);
    if (!g) return;
    /* da soli i dati aspettano che il campo perda il fuoco: qui si ridisegna subito */
    render();
    toast('Scoperta spostata in «' + VERSI[g.verso].eti + '».', 0, VERSI[g.verso].ico);
  };
  return (
    <div className="lista-riga lez-riga" data-lid={l.id}>
      <button className={'lista-azione lez-verso lez-' + l.verso} data-lezgira={l.id} title={'Sposta in «' + altro.eti + '»'}
        aria-label={'«' + l.testo + '»: sposta in «' + altro.eti + '»'} onClick={gira}><Segno nome={v.ico} /></button>
      <button className="lista-apri" data-lezapri={l.id} aria-label={'Apri «' + l.testo + '»'} onClick={() => apriLezione(l.id)}>
        <CorpoRiga titolo={l.testo} sotto={<>{area ? <><SegnoArea area={area} /> {area.nome} · </> : null}{(area ? String : maiuscola)(esp ? 'misurato con «' + esp.nome + '»' : LM.forzaLezione(l.forza).eti)}</>} />
        <span className="lista-chev"><Segno nome="chevronGiu" /></span>
      </button>
    </div>
  );
}

export function Registro() {
  const [verso, vedi] = useState<Verso>('si'), scelto = useRef<Verso>('si');
  /* il valore sta anche in `scelto`: chi tocca la scelta e invia nello stesso
     istante arriva prima del ridisegno */
  const scegli = (v: Verso) => { scelto.current = v; vedi(v); };
  const [area, mettiArea] = useState('');
  const aggiungi = (testo: string) => {
    const v = scelto.current;
    LM.aggiungiLezione(testo, v, { areaId: area || null, forza: 'notato' });
    /* il messaggio dice in quale mucchio è finita: la scelta sta in una riga che
       si apre scrivendo, e chi non l'ha guardata se ne accorge qui */
    toast('Scoperta aggiunta in «' + VERSI[v].eti + '».', 0, VERSI[v].ico);
    scegli('si'); mettiArea('');
  };
  const mucchi = (['si', 'no'] as const).map((v) => ({ v, righe: LM.lezioni(v) }));
  return (
    <div className="card lez-card">
      <RigaAggiunta id="agg-lez" segnaposto="Nuova scoperta" onInvio={aggiungi}>
        <div className="q-chips lez-scelta-verso">
          {(['si', 'no'] as const).map((v) => <Pastiglia key={v} scelta={verso === v} data-verso={v} onClick={() => scegli(v)}>
            <Segno nome={VERSI[v].ico} dim={13} /> {VERSI[v].eti}</Pastiglia>)}
        </div>
        <label className="agg-area"><span className="agg-eti">in</span><SceltaArea id="agg-lez-area" key={area || 'n'} area={area} nessuna onScegli={mettiArea} /></label>
      </RigaAggiunta>
      {mucchi.map(({ v, righe }) => (righe.length ? [
        <Etichetta key={v} testo={VERSI[v].eti} ico={VERSI[v].ico} conta={righe.length} />,
        <div className="lista" key={v + '.'}>{righe.map((l) => <RigaLezione l={l} key={l.id} />)}</div>
      ] : null))}
      {/* a registro vuoto restava solo il campo, su una pagina bianca: non si
          capiva cosa scriverci */}
      {mucchi.every((m) => !m.righe.length) ? <Vuoto illo={IlloFlask} titolo="Nessuna scoperta."
        frase="Scrivi cosa hai notato su di te. Per esempio: «se cammino dopo pranzo, il pomeriggio rendo di più»." /> : null}
    </div>
  );
}
