/* CONCENTRAZIONE — lo schermo che non ha niente da dire

   Mentre il timer gira, tutto il resto dell'app è una distrazione con le
   credenziali in regola. Quindi restano: la frase di cosa stai facendo, il tempo,
   e due comandi.

     · fondo quasi nero, niente vetro: meno cose che chiedono attenzione, e di
       sera meno luce addosso.
     · il tempo è grandissimo e in cifre tabulari: un numero che balla di
       larghezza è un movimento nel campo visivo, e un movimento chiama l'occhio.
     · l'anello si riempie: dice a che punto sei senza doverlo leggere.
     · «Fatto» è il comando pieno, perché è quello che si spera di premere.
       «Termina» è smorzato: fermarsi va potuto fare in un tocco, ma non va
       invitato.
     · in pausa cambia colore e lo dice.
     · si esce anche con Esc e col tasto indietro, e uscendo il timer NON si ferma.

   Le cifre e l'anello li muove `passoTimer()`, quattro volte al secondo: qui si
   scrive solo da dove partono. */
import { LM } from '../dati/dati';
import { Segno } from '../componenti/componenti';
import { concentrazioneAperta, apriMusica, chiudiConcentrazione, fattoColTimer, fmtCrono, musicaPer, pausaSaltata, riprendiDaPausa, scegliTimer, sospendiTimer, terminaTimer, timerOra, timerResta, tipiTimer } from '../app/viste/timer';

export default function Concentrazione() {
  const t = timerOra();
  if (!t || !concentrazioneAperta()) return null;
  const T = tipiTimer()[t.tipo], az = LM.load().azioni.find((x) => x.id === t.azioneId);
  const musica = musicaPer(t.areaId || (az ? az.areaId : null)), ferma = !!t.fermoDa;
  return <>
    <button className="conc-esci" id="conc-esci" aria-label="Torna all’app" onClick={chiudiConcentrazione}><Segno nome="x" dim={18} /></button>
    <div className="conc-dentro">
      <div className="conc-tipo"><Segno nome={T.ico} dim={13} /> {(t.inPausa ? 'Pausa' : ferma ? 'In pausa' : T.nome) + (t.tipo === 'pomodoro' && !t.inPausa ? ' · blocco ' + (t.ciclo || 1) : '')}</div>
      <h2 className="conc-cosa">{(az && az.testo) || t.testo || 'Concentrazione'}</h2>
      <div className={'conc-anello' + (t.inPausa || ferma ? ' in-pausa' : '')} data-timer-anello="" style={{ '--p': 0 }}>
        <div className="conc-cifre" data-timer-cifre="">{fmtCrono(timerResta(t))}</div>
        <div className="conc-eti">{t.tipo === 'libero' ? 'trascorsi' : t.inPausa ? 'di pausa' : 'restano'}</div>
      </div>
      <div className="conc-tasti">
        {t.inPausa ? <button className="btn btn-grande btn-tinta" id="conc-continuato" onClick={pausaSaltata}><Segno nome="play" dim={18} /> Salta la pausa</button>
          : <button className="btn btn-grande btn-tinta" id="conc-sospendi" onClick={ferma ? riprendiDaPausa : sospendiTimer}><Segno nome={ferma ? 'play' : 'pause'} dim={18} />{ferma ? ' Riprendi' : ' Pausa'}</button>}
        <button className="btn btn-ok btn-grande" id="conc-fatto" onClick={fattoColTimer}><Segno nome="check" dim={18} /> Fatto</button>
        <button className="btn btn-mini btn-ghost" id="conc-ferma" onClick={terminaTimer}><Segno nome="fineperiodo" /> Termina sessione</button>
        <div className="conc-altri">
          {musica ? <button className="btn btn-mini btn-ghost" id="conc-musica" onClick={() => apriMusica(musica)}><Segno nome="cuffie" /> Musica</button> : null}
          {/* il nuovo prende il posto di questo: i minuti fatti restano */}
          <button className="btn btn-mini btn-ghost" id="conc-cambia" onClick={() => scegliTimer(t.azioneId, t.areaId, t.testo, undefined, true)}><Segno nome="refresh" /> Cambia timer</button>
        </div>
      </div>
    </div>
  </>;
}
