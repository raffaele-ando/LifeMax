/* L'ACCOUNT VISTO DALL'INTERFACCIA: accesso, stato del salvataggio, banda dell'esempio. */
import { LM } from '../dati/dati';
import type { NomeSegno } from '../grafica/icone';
import { render } from './app';
import { disegnaPezzo } from './iscrizioni';
import { avviso, toast } from './messaggi';
import { perId } from './nodi';
import { oraDi } from './tempo';
import { senzaSpazio } from './viste/impostazioni';

/* COM'È ANDATO IL SALVATAGGIO, in parole. `breve` è la versione per la barra
   laterale, dove lo spazio è una colonna stretta; `title` compare solo quando
   c'è qualcosa da spiegare. */
export interface StatoSalvataggio {
  ico: NomeSegno;
  cls: string;
  testo: string;
  breve: string;
  title?: string;
}
export function statoSync(): StatoSalvataggio {
  const y = window.LM_SYNC || { state: 'idle' as const, error: '', at: 0, inCoda: false };
  const quando = y.at ? ' · ' + oraDi(y.at) : '';
  /* `breve` è la versione per la barra laterale, dove lo spazio è una
     colonna stretta: se andasse a capo sembrerebbe un errore di layout. */
  /* IL SALVATAGGIO IN CORSO NON SI ANNUNCIA (sync silenziosa): dura un
     attimo, e succede a ogni tocco e a ogni cosa che arriva dagli altri
     dispositivi. La riga lampeggiava «Salvataggio…» e tornava indietro
     decine di volte in un'ora. Resta com'era finché non c'è un esito
     diverso; «in corso» lo dice il Registro tecnico. */
  if (y.state === 'saving') {
    return y.at ? { ico: 'cloudCheck', cls: 'sync-ok', testo: 'Salvato nel cloud' + quando, breve: 'Salvato' + quando, title: 'Ultimo salvataggio confermato dal server alle ' + oraDi(y.at) + '.' }
      : { ico: 'cloudCheck', cls: 'sync-ok', testo: 'Tutto salvato', breve: 'Tutto salvato' };
  }
  /* la scrittura è in coda: i dati sono già sul dispositivo, il cloud
     arriverà. Dirlo chiaramente invece di lasciare un "…" infinito. */
  if (y.state === 'attesa') return { ico: 'cloud', cls: 'sync-attesa', testo: 'Salvato su questo dispositivo, non ancora nel cloud', breve: 'Non ancora nel cloud',
    title: 'Le ultime modifiche sono salvate su questo dispositivo. Si salvano nel cloud appena torna la connessione.' + (y.at ? ' Ultimo salvataggio nel cloud: ' + oraDi(y.at) + '.' : '') };
  if (y.state === 'muto') return { ico: 'cloud', cls: 'sync-errore', testo: 'Cloud non disponibile', breve: 'Cloud non disponibile', title: y.error };
  if (y.state === 'error') return { ico: 'cloud', cls: 'sync-errore', testo: 'Sincronizzazione non riuscita', breve: 'Sincronizzazione non riuscita', title: y.error };
  if (y.state === 'saved') return { ico: 'cloudCheck', cls: 'sync-ok', testo: 'Salvato nel cloud' + quando, breve: 'Salvato' + quando, title: 'Ultimo salvataggio confermato dal server alle ' + oraDi(y.at) + '.' };
  return { ico: 'cloudCheck', cls: 'sync-ok', testo: 'Tutto salvato', breve: 'Tutto salvato' };
}

/* COME TI CHIAMI, per l'iniziale nell'avatar: il nome che hai scritto, se no
   quello dell'account. Senza il secondo, chi era entrato con Google aveva una
   «A» nella barra e una «T» — di «Tu» — in cima alla pagina */
export function nomeMio(): string {
  const a = window.LM_AUTH;
  return (LM.load().profilo.nome || '').trim() || (a && a.user ? (a.user.name || a.user.email || '').trim() : '');
}

export function bandaDemo(): void { disegnaPezzo('banda', perId('banda-demo')); }
export function togliEsempio(): void {
  const tolte = LM.togliEsempio();
  if (tolte < 0) { senzaSpazio('rimuovere i dati di esempio', togliEsempio); return; }
  render();
  toast('Rimossi ' + tolte + ' dati di esempio.', 0, 'sparkles');
}
export function nascondiBanda(): void { LM.load().demoChiusa = true; LM.save(); bandaDemo(); }

/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaAccount(): void {
  /* quando l'accesso con Google non riesce, lo si dice con le parole giuste */
  document.addEventListener('lm:accesso-fallito', function (e) {
    const d = (e as CustomEvent<{ titolo: string; testo: string }>).detail;
    if (d) avviso({ titolo: d.titolo, testo: d.testo, azione: 'OK' });
  });

  /* LA SESSIONE CHIUSA DA GOOGLE, DETTA. Prima succedeva in silenzio: l'app
     restava com'era, coi dati a vista, e chi entrava dopo sullo stesso
     computer se li ritrovava nel suo account. Adesso il dispositivo si svuota
     (lo fa la nuvola) e qui lo si spiega, con la strada per rientrare. */
  window.addEventListener('lm:sessione-finita', function () {
    render();
    /* una volta sola, e nel posto giusto: c'era anche un messaggino che
       diceva la stessa cosa sotto l'avviso */
    avviso({
      titolo: 'Accesso scaduto',
      testo: 'Accedi di nuovo per vedere i tuoi dati. Per proteggerli, su questo dispositivo sono nascosti. Le modifiche non ancora salvate nel cloud tornano dopo l’accesso.',
      azione: 'Accedi di nuovo', annulla: 'Più tardi'
    }, function () { if (window.LMCloud && window.LMCloud.available) void window.LMCloud.signIn(); });
  });

  /* «Esci» senza rete: si è usciti, ma una modifica deve ancora partire */
  window.addEventListener('lm:uscita-in-attesa', function () {
    toast('Uscita completata. Una modifica si salva nel cloud appena torna la connessione.', 0, 'cloud');
  });
}
