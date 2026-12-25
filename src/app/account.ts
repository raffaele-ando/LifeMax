/* L'ACCOUNT VISTO DALL'INTERFACCIA: accesso, stato del salvataggio, banda dell'esempio. */
import { LM } from '../dati/dati';
import { GOOGLE_G, ICO } from '../grafica/icone';
import { presa } from '../tipi/presa';
import { render } from './app';
import { scriviSe } from './fogli';
import { avviso, toast } from './messaggi';
import { esc, perId } from './nodi';
import { oraDi } from './tempo';
import { apriDiagnostica, apriProfilo, senzaSpazio } from './viste/impostazioni';

/* ---------- footer sidebar (account + impostazioni) ---------- */

/* COM'È ANDATO IL SALVATAGGIO, in parole. `breve` è la versione per la barra
   laterale, dove lo spazio è una colonna stretta; `title` compare solo quando
   c'è qualcosa da spiegare. */
export interface StatoSalvataggio {
  ico: string;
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

export function footerSidebar(): string {
  const a = window.LM_AUTH || { available: false, user: null, syncing: false };
  let acct: string;
  if (a.user) {
    const iniz = (a.user.name || a.user.email || '?').trim().charAt(0).toUpperCase();
    const avatar = a.user.photo
      ? '<img class="avatar" src="' + esc(a.user.photo) + '" alt="" referrerpolicy="no-referrer">'
      : '<span class="avatar avatar-ph">' + esc(iniz) + '</span>';
    const y = statoSync();
    acct = '<div class="fondo-account">' + avatar +
      '<div class="fondo-account-testo"><b>' + esc(a.user.name || 'Il tuo account') + '</b>' +
      /* lo stato è cliccabile: chi legge "Salvataggio…" vuole sapere subito
         perché, e la spiegazione deve stare dietro quella parola, non
         sepolta nelle impostazioni */
      '<button type="button" class="sync-chip ' + y.cls + '" data-diag="1" title="' + esc(y.title || 'Mostra stato del salvataggio') + '">' + ICO(y.ico, 13) + ' ' + (y.breve || y.testo) + '</button></div></div>';
  } else if (a.available) {
    acct = '<button class="btn btn-mini btn-accedi" id="fondo-accedi">' + GOOGLE_G(15) + ' Accedi con Google</button>';
  } else {
    acct = '<div class="fondo-locale">' + ICO('soloQui', 13) + ' Dati salvati su questo dispositivo</div>';
  }
  return acct + '<button class="btn-strumento-largo" id="fondo-impostazioni">' + ICO('ingranaggio', 15) + '<span>Profilo e impostazioni</span></button>';
}

export function wireFooterSidebar(): void {
  const acc = document.getElementById('fondo-accedi');
  if (acc) acc.addEventListener('click', function () { if (window.LMCloud && window.LMCloud.available) void window.LMCloud.signIn(); });
  const imp = document.getElementById('fondo-impostazioni');
  if (imp) imp.addEventListener('click', apriProfilo);
  const fondo = perId('sidebar-fondo');
  if (fondo) fondo.querySelectorAll<HTMLElement>('[data-diag]').forEach(function (b) { b.addEventListener('click', apriDiagnostica); });
}

export function bandaDemo(): void {
  const s = LM.load();
  const banda = perId('banda-demo');
  /* l'altezza della banda finisce in una variabile CSS: serve a far stare la
     pagina "Oggi" esattamente in una schermata, senza scorrimento inutile */
  function misura() {
    document.documentElement.style.setProperty('--banda-h', (banda.offsetHeight || 0) + 'px');
  }
  if (!s.demo || s.demoChiusa) { if (scriviSe(banda, '')) misura(); return; }
  /* sul telefono il testo lungo occupava due righe e mangiava mezzo schermo */
  const htmlBanda = '<div class="banda-demo"><span>' + ICO('sparkles', 13) +
    ' <b>Dati di esempio</b></span>' +
    '<button class="sp-link banda-togli" id="banda-togli">Rimuovi</button>' +
    '<button class="banda-x" id="banda-x" aria-label="Nascondi">' + ICO('x', 15) + '</button></div>';
  /* la banda non cambia mai finché è aperta: la si riscriveva a ogni spunta */
  if (!scriviSe(banda, htmlBanda)) return;
  misura();
  /* il tasto è dentro all'HTML che abbiamo appena scritto due righe sopra */
  presa(document.getElementById('banda-togli')).addEventListener('click', function () {
    const togli = function () {
      const tolte = LM.togliEsempio();
      if (tolte < 0) { senzaSpazio('rimuovere i dati di esempio', togli); return; }
      scriviSe(banda, ''); misura(); render();
      toast('Rimossi ' + tolte + ' dati di esempio.', 0, 'sparkles');
    };
    togli();
  });
  presa(document.getElementById('banda-x')).addEventListener('click', function () {
    LM.load().demoChiusa = true; LM.save(); scriviSe(banda, ''); misura();
  });
}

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
