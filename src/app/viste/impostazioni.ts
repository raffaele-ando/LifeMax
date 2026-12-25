/* PROFILO E IMPOSTAZIONI, e il registro tecnico. */
import { riga as pzRiga } from '../../componenti/stringhe';
import { LM } from '../../dati/dati';
import { GOOGLE_G, ICO } from '../../grafica/icone';
import { collegato as ponteCollegato, disponibile as ponteDisponibile } from '../../ponte/ponte';
import { statoSync } from '../account';
import { render } from '../app';
import { applicaTema, setEffetti, setForma, setModo, setNav, setScorri, setSkin } from '../aspetto';
import { apriSheet, chiudiSheet } from '../fogli';
import { apriFoglio } from '../iscrizioni';
import { avviso, toast } from '../messaggi';
import { TAB_MOBILE, VISTE, navTre, primarie } from '../navigazione';
import { esc } from '../nodi';
import { areaById, areeAttive, etichetta } from '../righe';
import { schermo } from '../stato';
import { suona, vibra } from '../suoni';
import { oraDi } from '../tempo';
import { apriRitmo } from './giornata';
import { apriPromemoria, statoPromemoria, wireAccendiSpegni } from './promemoria';
import { TIPI_TIMER } from './timer';

export function caricaDemo(): void {
  /* con l'account collegato l'esempio prenderebbe il posto dei dati veri
     anche nel cloud: si carica solo staccati */
  if (window.LM_AUTH && window.LM_AUTH.user) {
    avviso({ titolo: 'Dati di esempio non disponibili con l’account', testo: 'Per caricarli, esci dall’account.', azione: 'OK' });
    return;
  }
  avviso({
    titolo: 'Sostituire i dati con quelli di esempio?',
    testo: 'Vedrai otto settimane di dati inventati. I tuoi dati restano in un backup.',
    azione: 'Carica dati di esempio'
  }, function carica() {
    if (!LM.seedDemo()) { senzaSpazio('caricare i dati di esempio', carica); return; }
    applicaTema(); chiudiSheet(); render();
    toast('Dati di esempio caricati.', 0, 'sparkles');
  });
}
export function azzeraTutto(): void {
  avviso({
    titolo: 'Eliminare tutti i dati?',
    testo: window.LM_AUTH && window.LM_AUTH.user
      ? 'I dati si eliminano da questo dispositivo, dal tuo account e dagli altri dispositivi. Prima si crea un backup, che puoi ripristinare. Per rimuovere solo i dati di esempio, usa «Rimuovi dati di esempio».'
      : 'I dati si eliminano da questo dispositivo. Prima si crea un backup, che puoi ripristinare. Per rimuovere solo i dati di esempio, usa «Rimuovi dati di esempio».',
    azione: 'Elimina tutto', pericolo: true
  }, function azzera() {
    if (!LM.reset(!!(window.LM_AUTH && window.LM_AUTH.user))) { senzaSpazio('eliminare tutti i dati', azzera); return; }
    chiudiSheet(); location.hash = '#/oggi'; render();
  });
}

/* ---------- impostazioni & menu "Altro" ---------- */

/* ============================================================
   IMPOSTAZIONI
   ============================================================

   Com'era: dieci sezioni in fila, ognuna col suo titolino maiuscolo e la sua
   riga di pastiglie, e dentro quelle pastiglie due cose diverse vestite
   uguali — «Gestisci le aree», che APRE una schermata, e «Azzera tutto», che
   CANCELLA i dati. La navigazione stava in mezzo fra il tema e i backup;
   «Tema» e «Aspetto» erano due sezioni per la stessa domanda; e per sapere
   quante aree si hanno o a che ora si va a letto bisognava aprire il
   pannello e poi tornare indietro.

   Com'è adesso, e le tre regole che tengono la schermata in piedi:

   1. UNA FORMA PER OGNI TIPO DI COSA. Una riga con la freccetta APRE una
      schermata; una riga senza freccetta FA una cosa adesso; un segmento
      cambia subito quello che si vede. Sono le stesse tre forme del resto
      dell'app (la scheda di un'attività è fatta così), quindi non c'è niente
      da imparare qui dentro.
   2. IL VALORE SI VEDE DA FUORI. «Aree · 8 attive», «Sonno e pasti ·
      23:30–07:30, 3 pasti», «Backup · 4»: alla maggior parte delle domande
      si risponde senza aprire niente. È la differenza fra un elenco di porte
      e un pannello di strumenti.
   3. SEI FAMIGLIE IN ORDINE DI QUANTO SERVONO, e quello che cancella sta in
      fondo, staccato, con la sua faccia rossa: prima era una pastiglia in
      fila con «Carica dati di esempio». */

/* una riga che APRE una schermata: freccetta a destra, e il valore di adesso
   accanto — così la risposta si legge senza entrare */
/* Da qui in giù la forma non sta più scritta qui: sta in
   `src/componenti/stringhe.ts`, che è quello che resta della libreria in versione
   stringa. Qui rimane il nome del mestiere — «porta», «fa», «scelta» — che è
   la cosa che serve a chi legge questa parte.

   `segnoDi` è il disegno passato per mano invece che cercato: la libreria
   delle stringhe non conosce `ICO`, e non deve — è l'unica cosa che le
   serviva da fuori. */
function segnoDi(nome?: string, dim?: number): string {
  return nome ? ICO(nome, dim || 15) : '';
}

export function rigaPorta(id: string, ico: string, eti: string, val?: string): string {
  return pzRiga({ mestiere: 'porta', id: id, ico: ico, eti: eti, valore: val }, segnoDi);
}
/* una riga che FA una cosa adesso: nessuna freccetta, perché non si va da
   nessuna parte. La differenza fra le due forme è tutta qui, e prima non
   c'era: «Esporta» e «Gestisci le aree» erano la stessa pastiglia. */
function rigaFa(id: string, ico: string, eti: string, cls?: string): string {
  return pzRiga({ mestiere: 'fa', id: id, ico: ico, eti: eti, piu: cls }, segnoDi);
}
/* LA RIGA A SEGMENTI, che era scritta otto volte a mano.
   Nel pannello delle impostazioni ogni scelta ripeteva la stessa forma —
   `rigaScelta(eti, '<span class="segmenti imp-seg" id="seg-X">' + … )` — e
   `prove/progetto/forme-ripetute.js` conta esattamente questo: quante volte una forma è
   scritta a mano invece di passare da un pezzo. Il suo commento dice, con
   le sue parole, «non alzare il numero: usa il pezzo». Il pezzo non
   c'era, e adesso c'è. */
/* LA NOTA SOTTO UN ELENCO, stessa storia: `<p class="lista-nota">…</p>`
   era scritto a mano in tredici punti di questo file. Il testo arriva già
   come HTML — dentro ci sono `<b>` e virgolette — quindi non si passa dal
   pezzo che scappa il testo, ma la forma sta scritta in un posto solo. */
export function nota(html: string): string { return '<p class="lista-nota">' + html + '</p>'; }
function rigaSegmenti(eti: string, id: string, bottoni: string): string {
  return rigaScelta(eti, '<span class="segmenti imp-seg" id="seg-' + id + '">' + bottoni + '</span>');
}
/* una riga con una scelta che vale subito: l'etichetta sopra, i segmenti
   larghi quanto la riga sotto (su un telefono un segmento da tre voci e
   un'etichetta sulla stessa riga non ci stanno) */
function rigaScelta(eti: string, dentro: string): string {
  /* `eti` e `dentro` qui arrivano già come HTML (ci stanno dentro un'icona e
     un segmento), quindi si compone a mano invece di passare dal pezzo, che
     scappa il testo — ma le classi restano quelle di un pezzo solo. */
  return '<div class="lista-riga sc-riga sc-riga-alta">' +
    '<span class="sc-eti">' + eti + '</span>' +
    '<span class="sc-val">' + dentro + '</span></div>';
}

export function htmlAspetto(): string {
  const s = LM.load();
  const modo = s.profilo.modo || 'auto';
  const skin = s.profilo.skin || 'quiete';
  const nav = s.profilo.nav || 'tre';
  function segM(v: string, ico: string, et: string) { return '<button data-modo="' + v + '" class="' + (modo === v ? 'attivo' : '') + '">' + ICO(ico, 15) + et + '</button>'; }
  function segS(v: string, et: string) { return '<button data-skin="' + v + '" class="' + (skin === v ? 'attivo' : '') + '">' + et + '</button>'; }
  function segN(v: string, et: string) { return '<button data-nav="' + v + '" class="' + (nav === v ? 'attivo' : '') + '">' + et + '</button>'; }
  const scorri = s.profilo.scorri || 'si';
  function segSc(v: string, et: string) { return '<button data-scorri="' + v + '" class="' + (scorri === v ? 'attivo' : '') + '">' + et + '</button>'; }
  const eff = s.profilo.effetti || 'pieni';
  function segEf(v: string, et: string) { return '<button data-eff="' + v + '" class="' + (eff === v ? 'attivo' : '') + '">' + et + '</button>'; }
  const forma = s.profilo.forma || 'scheda';
  /* `data-schermata`, e il nome è la parte interessante.
     Il primo tentativo era `data-forma`, che sembra l'ovvio: ma
     `data-forma` è GIÀ DI QUALCUN ALTRO — `src/grafica/angoli.ts` ci scrive
     dentro la firma della forma che ha disegnato (`e.dataset.forma =
     p.firma`), su ogni elemento a cui dà gli angoli a supercerchio, questi
     bottoni compresi. Il valore «spina» durava fino al primo giro del
     sistema delle forme, poi diventava «105x44|14.39,…|0|»: il gestore non
     riconosceva più niente, ripiegava su «scheda» — che è già il valore
     corrente — e `setForma` usciva subito. Si cliccava e non succedeva
     niente, senza un errore da nessuna parte.
     Il secondo tentativo era `data-adesso`, preso anche lui: lo porta la
     griglia della giornata per marcare l'ora corrente. Contesto diverso,
     quindi non si sarebbero pestati i piedi — ma un nome che significa già
     un'altra cosa è il modo di rifare lo stesso guasto fra sei mesi. */
  function segFo(v: string, et: string) { return '<button data-schermata="' + v + '" class="' + (forma === v ? 'attivo' : '') + '">' + et + '</button>'; }
  const suo = s.profilo.suono || 'si', vib = s.profilo.vibra || 'si';
  function segSu(v: string, et: string) { return '<button data-suono="' + v + '" class="' + (suo === v ? 'attivo' : '') + '">' + et + '</button>'; }
  function segVi(v: string, et: string) { return '<button data-vibra="' + v + '" class="' + (vib === v ? 'attivo' : '') + '">' + et + '</button>'; }

  function interr(eti: string, ico: string, acceso: boolean, su: string, giu: string): string {
    return '<div class="lista-riga sc-riga int-riga"><span class="sc-eti">' + ICO(ico, 15) + ' ' + eti + '</span>' +
      '<button class="interr' + (acceso ? ' on' : '') + '" role="switch" aria-checked="' + acceso + '" aria-label="' + eti +
      '" data-su="' + su + '" data-giu="' + giu + '"><i></i></button></div>';
  }
  /* quattro scelte: il tema, e tre interruttori. Le altre (stile, forma
     della Home, barra, scorrimento) restano nei dati ma non chiedono più
     niente a nessuno: i loro comandi sono qui sotto, nascosti. */
  return '<div class="sc"><div class="lista">' +
    rigaSegmenti('Tema', 'modo',
      segM('auto', 'automatico', 'Automatico') + segM('light', 'sun', 'Chiaro') + segM('dark', 'moon', 'Scuro')) +
    interr('Suoni', 'campana', suo === 'si', '#seg-suono [data-suono=si]', '#seg-suono [data-suono=no]') +
    interr('Vibrazione', 'polso', vib === 'si', '#seg-vibra [data-vibra=si]', '#seg-vibra [data-vibra=no]') +
    interr('Animazioni', 'sparkles', eff !== 'minimi', '#seg-eff [data-eff=pieni]', '#seg-eff [data-eff=minimi]') +
    '</div><div hidden>' +
    rigaSegmenti('Stile', 'skin', segS('quiete', 'Aurora') + segS('arcade', 'Arcade')) +
    rigaSegmenti('Schermata', 'forma', segFo('scheda', 'Scheda') + segFo('spina', 'Spina') + segFo('poi', 'Poi')) +
    rigaSegmenti('Barra', 'nav', segN('tre', 'Tre porte') + segN('tutte', 'Tutte le pagine')) +
    rigaSegmenti('Scorri', 'scorri', segSc('si', 'Acceso') + segSc('no', 'Spento')) +
    rigaSegmenti('Effetti', 'eff', segEf('pieni', 'Pieni') + segEf('ridotti', 'Ridotti') + segEf('minimi', 'Minimi')) +
    rigaSegmenti('Suono', 'suono', segSu('si', 'Acceso') + segSu('no', 'Muto')) +
    rigaSegmenti('Vibrazione', 'vibra', segVi('si', 'Accesa') + segVi('no', 'Spenta')) +
    '</div></div>';
}

export function htmlImpostazioni(pezzo?: 'profilo'): string {
  const s = LM.load();
  const modo = s.profilo.modo || 'auto';

  const r = s.profilo.ritmo;
  const pasti = (r.pasti || []).length;
  const valRitmo = (r.sonno || '—') + '–' + (r.sveglia || '—') + (pasti ? ' · ' + pasti + ' pasti' : '');
  const nAree = (s.areeAttive || []).length;
  const nBackup = LM.listBackups().length;
  const pr = statoPromemoria();

  /* DUE PEZZI. Nel Profilo quello che si tocca spesso; il resto sta in
     «Impostazioni», che è l'ultima riga del Profilo. */
  if (pezzo === 'profilo') {
    return '<div class="sc">' +
      '<div class="lista">' +
      rigaPorta('imp-aree', 'aree', 'Aree', nAree + ' attive') +
      rigaPorta('imp-ritmo', 'ritmo', 'Sonno e pasti', valRitmo) +
      rigaPorta('imp-prom-come', 'campana', 'Promemoria', pr.val) +
      rigaPorta('imp-calendari', 'calendarioCollegato', 'Calendari collegati', (function () {
        /* i nomi dei servizi collegati, o «nessuno»: si legge senza aprire */
        const c = s.profilo.calendari || {};
        const nomi = ([['google', 'Google'], ['microsoft', 'Outlook']] as const)
          .filter(function (x) { const a = c[x[0]]; return !!a && a.collegato; })
          .map(function (x) { return x[1]; });
        return nomi.length ? nomi.join(', ') : 'nessuno';
      })()) +
      (ponteDisponibile() ? rigaPorta('imp-second-brain', 'lightbulb', 'Second brain', ponteCollegato() ? 'collegato' : 'da collegare') : '') +
      '</div>' +
      '<div class="lista mt-s">' +
      rigaPorta('imp-diario', 'quaderno', 'Diario') +
      rigaPorta('imp-tutte', 'ingranaggio', 'Impostazioni') +
      '</div></div>';
  }
  return '<div class="sc">' +
    etichetta('Account', 'user') +
    htmlAccount() +
    '<div class="lista mt-s">' +
    '<label class="lista-riga sc-riga" for="imp-area-nuova"><span class="sc-eti">' + ICO('aree', 15) + ' Area predefinita</span>' +
    '<span class="sc-val"><select id="imp-area-nuova" class="sc-inline">' +
    '<option value=""' + (s.profilo.areaNuova ? '' : ' selected') + '>Automatica</option>' +
    '<option value="-"' + (s.profilo.areaNuova === '-' ? ' selected' : '') + '>Nessuna</option>' +
    areeAttive().map(function (a) { return '<option value="' + a.id + '"' + (a.id === s.profilo.areaNuova ? ' selected' : '') + '>' + esc(a.nome) + '</option>'; }).join('') +
    '</select></span></label>' +
    rigaPorta('imp-timer', 'durata', 'Timer', (function () {
      const pr = (s.profilo.timer || {}).predefinito;
      return pr ? TIPI_TIMER[pr].nome.toLowerCase() : 'chiedi sempre';
    })()) +
    rigaPorta('imp-musica', 'cuffie', 'Musica', (s.profilo.musica && (s.profilo.musica.predefinita || Object.keys(s.profilo.musica.aree || {}).length)) ? 'impostata' : 'nessuna') +
    rigaPorta('imp-aspetto', 'palette', 'Aspetto', modo === 'auto' ? 'automatico' : modo === 'dark' ? 'scuro' : 'chiaro') +
    '</div>' +

    /* --- I TUOI DATI: due cose che si fanno e una porta --- */
    etichetta('I tuoi dati', 'dati') +
    '<div class="lista">' +
    rigaFa('imp-esporta', 'download', 'Esporta dati') +
    rigaFa('imp-importa', 'upload', 'Importa dati') +
    rigaPorta('imp-backup', 'archivio', 'Backup e ripristino', nBackup ? String(nBackup) : 'nessuno') +
    '</div>' +
    '<input type="file" id="imp-file" accept="application/json,.json" hidden>' +

    /* --- CAPIRE L'APP: le pagine che si leggono, non si usano --- */
    etichetta('Guida', 'aiuto') +
    '<div class="lista">' +
    rigaPorta('imp-guida', 'aiuto', 'Primi passi') +
    rigaPorta('imp-scienza', 'atom', 'Basi scientifiche') +
    rigaPorta('imp-diag', 'terminale', 'Registro tecnico') +
    '</div>' +

    /* --- RIPARTIRE: staccato, e in fondo. Quello che cancella non può
           stare in fila con quello che salva. --- */
    etichetta('Dati di esempio', 'riprova') +
    '<div class="lista">' +
    (LM.contaEsempio() ? rigaFa('imp-togli-esempio', 'sparkles', 'Rimuovi dati di esempio') : rigaFa('imp-demo', 'sparkles', 'Carica dati di esempio')) +
    '</div>' +
    /* cancellare tutto sta da solo: mai in fila con un comando innocuo */
    '<div class="lista mt">' +
    rigaFa('imp-azzera', 'trash', 'Elimina tutti i dati', 'sc-pericolo') +
    '</div>' +
    '</div>';
}

export function wireAspettoDati(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('.interr').forEach(function (b) {
    b.addEventListener('click', function () {
      const on = !b.classList.contains('on');
      b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
      const q = root.querySelector<HTMLElement>(b.getAttribute(on ? 'data-su' : 'data-giu') || 'x-niente');
      if (q) q.click();
    });
  });
  const tutte = root.querySelector<HTMLElement>('#imp-tutte');
  if (tutte) tutte.addEventListener('click', apriImpostazioni);
  const dia = root.querySelector<HTMLElement>('#imp-diario');
  if (dia) dia.addEventListener('click', function () { schermo.sezPlancia = 'diario'; location.hash = '#/plancia'; window.scrollTo(0, 0); });
  root.querySelectorAll<HTMLElement>('#seg-suono [data-suono]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll<HTMLElement>('#seg-suono [data-suono]').forEach(function (o) { o.classList.toggle('attivo', o === b); });
      const st = LM.load(); st.profilo.suono = b.getAttribute('data-suono') === 'no' ? 'no' : 'si'; LM.save();
      /* si prova subito: un interruttore del suono che non fa sentire il
         suono che accende chiede di andare a cercarlo da qualche altra parte */
      if (st.profilo.suono === 'si') suona('leggero');
    });
  });
  root.querySelectorAll<HTMLElement>('#seg-vibra [data-vibra]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll<HTMLElement>('#seg-vibra [data-vibra]').forEach(function (o) { o.classList.toggle('attivo', o === b); });
      const st = LM.load(); st.profilo.vibra = b.getAttribute('data-vibra') === 'no' ? 'no' : 'si'; LM.save();
      if (st.profilo.vibra === 'si') vibra('leggero');
    });
  });
  root.querySelectorAll<HTMLElement>('#seg-eff [data-eff]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll<HTMLElement>('#seg-eff [data-eff]').forEach(function (o) { o.classList.toggle('attivo', o === b); });
      /* i tre gradini sono tre: un attributo scritto male tornava «pieni»
         per caso, e adesso lo dice il tipo invece del caso */
      const q = b.getAttribute('data-eff');
      setEffetti(q === 'minimi' ? 'minimi' : (q === 'ridotti' ? 'ridotti' : 'pieni'));
    });
  });
  root.querySelectorAll<HTMLElement>('#seg-scorri [data-scorri]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll<HTMLElement>('#seg-scorri [data-scorri]').forEach(function (o) { o.classList.toggle('attivo', o === b); });
      setScorri(b.getAttribute('data-scorri') === 'no' ? 'no' : 'si');
    });
  });
  /* come gli altri segmenti, ma il valore non si può indovinare con un
     ternario: sono tre. Si legge l'attributo e si scarta quello che non è
     uno dei tre — il pannello è HTML, e l'HTML lo può cambiare chiunque
     apra gli strumenti del browser. */
  root.querySelectorAll<HTMLElement>('#seg-forma [data-schermata]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll<HTMLElement>('#seg-forma [data-schermata]').forEach(function (o) { o.classList.toggle('attivo', o === b); });
      const q = b.getAttribute('data-schermata');
      setForma(q === 'spina' ? 'spina' : q === 'poi' ? 'poi' : 'scheda');
    });
  });
  root.querySelectorAll<HTMLElement>('#seg-nav [data-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      /* il pannello resta aperto: il segmento si aggiorna da sé, così si
         vede subito la barra cambiare dietro senza chiudere niente */
      root.querySelectorAll<HTMLElement>('#seg-nav [data-nav]').forEach(function (o) { o.classList.toggle('attivo', o === b); });
      setNav(b.getAttribute('data-nav') === 'tutte' ? 'tutte' : 'tre');
    });
  });
  root.querySelectorAll<HTMLElement>('#seg-modo [data-modo]').forEach(function (b) {
    b.addEventListener('click', function () {
      const q = b.getAttribute('data-modo');
      setModo(q === 'light' ? 'light' : (q === 'dark' ? 'dark' : 'auto'));
    });
  });
  root.querySelectorAll<HTMLElement>('#seg-skin [data-skin]').forEach(function (b) {
    b.addEventListener('click', function () {
      setSkin(b.getAttribute('data-skin') === 'arcade' ? 'arcade' : 'quiete');
    });
  });
  var la = root.querySelector<HTMLElement>('#imp-accedi');
  if (la) la.addEventListener('click', function () { if (window.LMCloud && window.LMCloud.available) window.LMCloud.signIn(); });
  var le = root.querySelector<HTMLElement>('#imp-esci');
  if (le) le.addEventListener('click', function () {
    chiudiSheet();
    Promise.resolve(window.LMCloud ? window.LMCloud.signOut() : undefined).then(function (esito) {
      location.hash = '#/oggi'; render();
      if (esito !== 'in-attesa') toast('Uscita completata. I dati restano nel tuo account.', 0, 'logout');
    });
  });
  var d = root.querySelector<HTMLElement>('#imp-demo'); if (d) d.addEventListener('click', caricaDemo);
  var an = root.querySelector<HTMLSelectElement>('#imp-area-nuova');
  if (an) an.addEventListener('change', function () {
    const v = an ? an.value : '';
    const st = LM.load(); if (v) st.profilo.areaNuova = v; else delete st.profilo.areaNuova; LM.save();
    toast(v === '-' ? 'Area predefinita: nessuna' : v ? 'Area predefinita: ' + areaById(v).nome : 'Area predefinita: automatica', 0, 'aree');
  });
  var te = root.querySelector<HTMLElement>('#imp-togli-esempio');
  if (te) te.addEventListener('click', apriEsempio);
  var z = root.querySelector<HTMLElement>('#imp-azzera'); if (z) z.addEventListener('click', azzeraTutto);
  var e = root.querySelector<HTMLElement>('#imp-esporta'); if (e) e.addEventListener('click', esportaDati);
  var b2 = root.querySelector<HTMLElement>('#imp-backup'); if (b2) b2.addEventListener('click', apriBackups);
  var ar = root.querySelector<HTMLElement>('#imp-aree'); if (ar) ar.addEventListener('click', apriAree);
  var asp = root.querySelector<HTMLElement>('#imp-aspetto'); if (asp) asp.addEventListener('click', apriAspetto);
  var itm = root.querySelector<HTMLElement>('#imp-timer'); if (itm) itm.addEventListener('click', function () { apriFoglio('Timer', 'imp-timer', {}); });
  var imu = root.querySelector<HTMLElement>('#imp-musica'); if (imu) imu.addEventListener('click', function () { apriFoglio('Musica', 'musica', {}); });
  var isb = root.querySelector<HTMLElement>('#imp-second-brain'); if (isb) isb.addEventListener('click', function () { apriFoglio('Second brain', 'second-brain', {}); });
  var ica = root.querySelector<HTMLElement>('#imp-calendari'); if (ica) ica.addEventListener('click', function () { apriFoglio('Calendari collegati', 'calendari', {}); });
  var gu = root.querySelector<HTMLElement>('#imp-guida'); if (gu) gu.addEventListener('click', apriGuida);
  var sc = root.querySelector<HTMLElement>('#imp-scienza');
  if (sc) sc.addEventListener('click', function () { chiudiSheet(); location.hash = '#/scienza'; });
  var lb = root.querySelector<HTMLElement>('#imp-lab');
  if (lb) lb.addEventListener('click', function () { chiudiSheet(); location.hash = '#/lab'; });
  var ri = root.querySelector<HTMLElement>('#imp-ritmo'); if (ri) ri.addEventListener('click', apriRitmo);
  var dg = root.querySelector<HTMLElement>('#imp-diag'); if (dg) dg.addEventListener('click', apriDiagnostica);
  /* Promemoria: il pulsante racconta com'è andata, e il pannello si riscrive
     da sé — se il permesso è appena cambiato, la riga sopra deve cambiare
     con lui, altrimenti resta a dire «spenti» con le notifiche accese. */
  function riscriviImpostazioni() { render(); }
  const pc = root.querySelector<HTMLElement>('#imp-prom-come');
  if (pc) pc.addEventListener('click', apriPromemoria);
  wireAccendiSpegni(root, riscriviImpostazioni);
  root.querySelectorAll<HTMLElement>('[data-diag]').forEach(function (b) { b.addEventListener('click', apriDiagnostica); });
  const imp = root.querySelector<HTMLElement>('#imp-importa');
  const file = root.querySelector<HTMLInputElement>('#imp-file');
  if (imp && file) {
    const campoFile = file;
    imp.addEventListener('click', function () { campoFile.click(); });
    campoFile.addEventListener('change', function () {
      const f = campoFile.files && campoFile.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = function importa() {
        const r = LM.importJson(String(reader.result));
        if (!r.ok && r.spazio) { senzaSpazio('importare il file', importa); return; }
        if (r.ok) {
          chiudiSheet(); applicaTema(); render();
          /* QUANDO IL FILE È PIÙ VECCHIO DI UN «AZZERA TUTTO», va detto qui e
             non nel registro tecnico: chi ha appena ripescato il suo backup
             sta guardando questo messaggio, e «importati 322 elementi» mentre
             ne sono entrati 91 è la bugia peggiore che l'app possa dire —
             perché toglie la voglia di controllare. Si dice anche la via
             d'uscita, che c'è: la copia presa un istante fa. */
          if (r.tagliati) {
            avviso({
              titolo: 'Importazione parziale',
              testo: r.tagliati + ' elementi non sono stati importati perché precedono l’ultima eliminazione di tutti i dati.<br><br>I dati di prima dell’importazione sono in «Backup e ripristino».',
              azione: 'OK'
            });
          } else {
            toast('Importati ' + r.ricchezza + ' elementi.', 0, 'upload');
          }
        }
        else { toast(r.err || 'Importazione non riuscita. Controlla che il file sia un’esportazione di LifeMax.', 0, 'avviso'); }
      };
      reader.readAsText(f);
    });
  }
}

export function esportaDati(): void {
  try {
    const blob = new Blob([LM.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'lifemax-' + LM.todayKey() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    LM.registra('dati', 'Dati esportati in un file .json', true); LM.save();
    toast('Dati esportati.', 0, 'download');
  } catch (e) { toast('Esportazione non riuscita. Riprova.', 0, 'avviso'); }
}

/* NON C'È POSTO PER LA COPIA DI SICUREZZA (verifica 4, V4-02). Prima
   «Ripristina», «Importa», «Azzera», «Togli l'esempio» andavano avanti lo
   stesso, senza la copia che promettevano: se l'operazione era sbagliata,
   quello che c'era prima non si riprendeva più. Adesso si fermano (`LM`
   torna `false`, o `-1`) e qui si propone l'unica copia che si può ancora
   fare: un file. Scaricato quello, l'operazione riparte da sé. */
export function senzaSpazio(cosa: string, rifai: () => void): void {
  avviso({
    titolo: 'Spazio esaurito per il backup',
    testo: 'Lo spazio del browser è pieno. Prima di ' + cosa + ', scarica i tuoi dati in un file: vale come backup.',
    azione: 'Scarica e continua', annulla: 'Non ora'
  }, function () {
    esportaDati();
    LM.copiaScaricata();
    rifai();
  });
}

/* che cosa si toglie si vede prima, giorno per giorno (fogli/Esempio.tsx) */
export function apriEsempio() { apriFoglio('Dati di esempio', 'esempio', {}); }

export function apriBackups() {
  apriFoglio('Backup e ripristino', 'backup', {});
}

/* ---------- registro diagnostico ----------
   Quando qualcosa non torna ("dice ancora Salvataggio…") la domanda vera è
   una sola: i miei dati sono al sicuro? Qui la risposta si legge in chiaro,
   con la cronologia di cosa è successo e un pulsante che copia tutto —
   perché il problema si vede sul telefono, dove non c'è nessuna console. */

let LOG_SOLO_PROBLEMI = false;

/* come sta il salvataggio, spiegato a chi guarda: una classe per il colore,
   un titolo e una riga di testo */
export interface Spiegazione { cls: string; tit: string; txt: string }
export function statoSalvataggioSpiegato(): Spiegazione {
  const y = window.LM_SYNC || { state: 'idle' as const, error: '', at: 0, inCoda: false };
  const a = window.LM_AUTH || { available: false, user: null, syncing: false };
  const locale = 'I dati si salvano subito su questo dispositivo.';
  if (!a.available) return { cls: 'diag-ok', tit: 'Solo su questo dispositivo', txt: locale + ' Il cloud non è disponibile, quindi non c’è un backup online.' };
  if (!a.user) return { cls: 'diag-ok', tit: 'Solo su questo dispositivo', txt: locale + ' Accedi con Google per avere anche un backup nel cloud.' };
  /* L'ASCOLTO È UNA COSA A PARTE DAL SALVATAGGIO, e va detta.
     Si può stare salvando benissimo nel cloud e non SENTIRE più niente
     dagli altri dispositivi: sono due canali diversi, e quello che ascolta
     cade da solo (una galleria, un cambio di cella). Finché non lo si
     scriveva da nessuna parte, un dispositivo diventato sordo aveva
     esattamente lo stesso aspetto di uno a posto — e intanto si allontanava
     dagli altri. */
  if (a.user && a.ascolto === false) {
    return { cls: 'diag-attesa', tit: 'Aggiornamenti dagli altri dispositivi in ritardo',
      txt: locale + ' Le modifiche fatte su altri dispositivi arrivano appena la connessione torna stabile.' };
  }
  if (y.state === 'saved') return { cls: 'diag-ok', tit: 'Salvato nel cloud', txt: 'Ultima conferma dal server alle ' + oraDi(y.at) + '. ' + locale };
  if (y.state === 'saving') return { cls: 'diag-corso', tit: 'Salvataggio nel cloud in corso', txt: locale + ' In attesa della conferma del server.' };
  if (y.state === 'attesa') return { cls: 'diag-attesa', tit: 'Salvato su questo dispositivo, non ancora nel cloud', txt: locale + ' Le ultime modifiche si salvano nel cloud appena torna la connessione. Non devi fare niente.' + (y.at ? ' Ultimo salvataggio nel cloud: ' + oraDi(y.at) + '.' : '') };
  if (y.state === 'muto' || y.state === 'error') return { cls: 'diag-guasto', tit: 'Il cloud non sta salvando', txt: (y.error || '') + ' ' + locale };
  return { cls: 'diag-ok', tit: 'Tutto salvato', txt: locale };
}

export function righeLogHtml(): string {
  const reg = window.LMLog;
  if (!reg) return '<div class="imp-nota" style="margin:0">Registro non disponibile.</div>';
  let r = reg.righe();
  if (LOG_SOLO_PROBLEMI) r = r.filter(function (x) { return x.liv !== 'info'; });
  if (!r.length) return '<div class="diag-vuoto">' + (LOG_SOLO_PROBLEMI ? 'Nessun problema registrato.' : 'Nessun evento da mostrare.') + '</div>';
  /* dal più recente: su un telefono l'ultima cosa avvenuta deve stare
     davanti agli occhi, non in fondo a 300 righe */
  return r.slice().reverse().map(function (x) {
    return '<div class="diag-riga liv-' + x.liv + '"><span class="diag-ora">' + reg.ora(x.t) + '</span>' +
      '<span class="diag-can">' + esc(x.can) + '</span>' +
      '<span class="diag-msg">' + esc(x.msg) + (x.dati ? '<i>' + esc(x.dati) + '</i>' : '') + '</span></div>';
  }).join('');
}

export function apriDiagnostica() {
  apriFoglio('Registro tecnico', 'diagnostica', {}, true);
}

/* IL CABLAGGIO DEL REGISTRO TECNICO NON STA PIÙ QUI.
   C'era `wireDiagnostica(root)`, il gemello in vanilla del pannello: le
   stesse righe che si infilano in cima, lo stesso filtro, la stessa riga di
   stato. Da quando il pannello è `fogli/Diagnostica.tsx` non lo chiamava più
   nessuno, e tenerlo costava più di quanto rendesse: riscriveva con
   `innerHTML` una riga che adesso disegna React, cioè era una copia
   funzionante del guasto che abbiamo appena tolto dai Rituali, pronta per
   chi passa di qui e copia una riga che «lì funzionava». */

/* ---------- gestione aree (personalizzabili) ---------- */

/* Solo segni delle aree: prima si potevano scegliere anche la stella, la
   fiamma, il fulmine, la provetta, il bersaglio e le stelline — che nell'app
   vogliono già dire priorità, serie, cattura, esperimenti, «Oggi» e «extra».
   Un'area con la stella finiva accanto alla stella della priorità, e le due
   figure identiche dicevano due cose diverse nella stessa riga. */
export const ICONE_AREA = ['book', 'heart', 'users', 'wallet', 'landmark', 'rocket', 'briefcase',
  'lightbulb', 'casa', 'musica', 'globo', 'pesi', 'user', 'shield'];

export function apriAree() {
  apriFoglio('Le tue aree', 'aree', {});
}

/* ---------- guida in-app ---------- */

export function apriGuida() {
  apriFoglio('Primi passi', 'guida', {});
}

/* Lo stesso blocco che stava nel menu «Altro»: chi è connesso, com'è andato
   il salvataggio, entra ed esci. Toccava sparire con «Altro», e invece è la
   cosa che si va a cercare quando si dubita che i dati siano al sicuro. */
/* IL BLOCCO DELL'ACCOUNT dentro le impostazioni. Non porta la sua etichetta:
   ce l'ha già sopra («Account»), e due titoli per lo stesso blocco erano uno
   di troppo. Lo stato del salvataggio resta CLICCABILE: chi legge
   «Salvataggio…» vuole sapere subito perché, e la spiegazione deve stare
   dietro quella parola. */
/* LA SPIA TRANQUILLA DEL CLOUD, nella pagina del profilo: il solo posto (con
   la riga in fondo alla barra di lato del computer) dove si legge come sta
   il salvataggio. Si aggiorna da sola quando lo stato cambia (vedi `lm:sync`
   più sotto), senza ridisegnare la pagina e senza comparire sopra niente. */
export function chipAccount(): string {
  var y = statoSync();
  return '<button type="button" class="sync-chip sync-chip-largo ' + y.cls + '" data-diag="1" title="' + esc(y.title || 'Mostra stato del salvataggio') + '">' +
    ICO(y.ico, 13) + ' ' + y.testo + ICO('arrowRight', 13) + '</button>';
}
function htmlAccount() {
  var a = window.LM_AUTH || { available: false, user: null };
  if (a.user) {
    return '<div class="lista">' +
      '<div class="lista-riga sc-riga"><span class="sc-eti">' + ICO('cloudCheck', 15) + ' Accesso come</span>' +
      '<span class="sc-val">' + esc(a.user.name || a.user.email) + '</span></div>' +
      rigaFa('imp-esci', 'logout', 'Esci dall’account') +
      '</div>' + chipAccount();
  }
  if (a.available) {
    return '<button class="btn btn-accedi" id="imp-accedi" style="width:100%;justify-content:center">' + GOOGLE_G(15) + ' Accedi con Google</button>' +
      nota('I dati sono su questo dispositivo. Accedi per averli su tutti.');
  }
  return '<div class="lista"><div class="lista-riga sc-riga">' +
    '<span class="sc-eti">' + ICO('soloQui', 15) + ' Sincronizzazione</span>' +
    '<span class="sc-val">su questo dispositivo</span></div></div>';
}

export function apriImpostazioni() {
  apriSheet('Impostazioni', htmlImpostazioni(), wireAspettoDati, false, { nome: 'Impostazioni', apri: apriImpostazioni });
}
export function apriProfilo() { chiudiSheet(); location.hash = '#/profilo'; }
export function apriAspetto() {
  apriSheet('Aspetto', htmlAspetto(), wireAspettoDati, false, { nome: 'Aspetto', apri: apriAspetto });
}

/* CHE COSA C'È NEL MENU — una sola volta, e la leggono in due.
   Stessa gerarchia della barra laterale: dentro ci finiscono le pagine che
   non stanno nella barra in basso, e sotto quelle secondarie; senza livelli
   sarebbero un elenco piatto in cui «Giornata» pesa come una pagina da
   leggere una volta sola.
   Con le tre porte non serve nessun elenco: ogni schermata sta a un tocco
   dalle linguette sotto al titolo della sua porta, e qui l'elenco è vuoto. */
export function vociMenu() {
  if (navTre()) return { extra: [], secondarie: [] };
  return {
    extra: primarie().filter(function (v) { return TAB_MOBILE.indexOf(v.id) < 0; }), /* es. Giornata */
    secondarie: VISTE.filter(function (v) { return v.gruppo === 'secondaria'; })
  };
}

export function apriMenuAltro() {
  apriFoglio('Menu', 'menu', {});
}
