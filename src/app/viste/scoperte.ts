/* SCOPERTE ED ESPERIMENTI. */
import { LM } from '../../dati/dati';
import { LMCharts } from '../../grafica/grafici';
import { ICO } from '../../grafica/icone';
import { illoFlask, vuoto } from '../../grafica/illustrazioni';
import { presa } from '../../tipi/presa';
import type { Esperimento, Lezione, Verso } from '../../tipi/stato';
import { render } from '../app';
import { apriFoglio } from '../iscrizioni';
import { toast } from '../messaggi';
import { esc, perId } from '../nodi';
import { areaById, areeAttive, etichetta, rigaAggiunta, segnoArea, selectAree, wireRigaAggiunta } from '../righe';
import { schermo } from '../stato';
import type { EsitoProva, ModuloEsperimento } from '../stato';

/* ============================================================
   COSA FUNZIONA PER ME (senza esperimento)
   ============================================================

   Perché esiste. L'esperimento N-of-1 è la cosa giusta e nessuno la fa: due
   settimane di base, due di intervento, e intanto le cose che uno capisce su
   di sé arrivano ogni giorno — «in biblioteca studio, in camera no», «se dico
   "dopo" senza scrivere quando, non lo faccio più». Se l'unico posto dove
   metterle è un esperimento, non le scrive nessuno e a fine mese sono
   sparite. Qui una riga basta.

   Le tre scelte di questa schermata, e il perché:

   · DUE MUCCHI, non un voto. «Mi funziona» / «Non mi funziona» è il verdetto
     che uno ha già in testa quando apre l'app; una scala da 1 a 5 sarebbe una
     domanda in più a cui rispondere, e su una cosa che non è una misura.

   · COME FAI A SAPERLO, scritto accanto. La pagina della scienza etichetta
     ogni studio (alta / media / euristica): la stessa onestà applicata a te.
     Serve a chi vuole essere preciso: senza quell'etichetta, scrivere «mi
     funziona» dopo averlo visto UNA volta sembra un'affermazione più grossa
     di quella che è, e allora chi tiene alla precisione non scrive niente.
     Tre gradini e non cinque: notato una volta, lo noto ogni volta, misurato.

   · SI GIRA. Una cosa che funzionava smette di funzionare, e succede spesso:
     il tasto a sinistra della riga sposta la riga nell'altro mucchio senza
     aprire niente. Senza quello, l'unica strada era cancellare e riscrivere,
     cioè perdere che una volta funzionava. */

var LEZ_VERSI = {
  si: { ico: 'funziona', eti: 'Funziona', breve: 'Funziona' },
  no: { ico: 'nonFunziona', eti: 'Non funziona', breve: 'Non funziona' }
};

/* l'area è FACOLTATIVA: «le liste lunghissime mi bloccano» non è di
   un'area, è di te. Il selettore normale non ha il posto per dire «nessuna». */
export function selectAreeOpz(id: string, selezionata?: string | null, cls?: string): string {
  return '<select id="' + id + '"' + (cls ? ' class="' + cls + '"' : '') + ' aria-label="Area">' +
    '<option value=""' + (selezionata ? '' : ' selected') + '>Nessuna area</option>' +
    areeAttive().map(function (a) {
      return '<option value="' + a.id + '"' + (a.id === selezionata ? ' selected' : '') + '>' + esc(a.nome) + '</option>';
    }).join('') + '</select>';
}

function rigaLezioneHtml(l: Lezione): string {
  var v = LEZ_VERSI[l.verso] || LEZ_VERSI.si;
  var altro = l.verso === 'si' ? LEZ_VERSI.no : LEZ_VERSI.si;
  var ar = l.areaId ? areaById(l.areaId) : null;
  var sotto = [LM.forzaLezione(l.forza).eti];
  if (l.espId) {
    var e = LM.load().esperimenti.find(function (x) { return x.id === l.espId; });
    if (e) sotto[0] = 'misurato con «' + esc(e.nome) + '»';
  }
  return '<div class="lista-riga lez-riga" data-lid="' + l.id + '">' +
    '<button class="lista-azione lez-verso lez-' + l.verso + '" data-lezgira="' + l.id + '"' +
    ' title="Sposta in «' + altro.breve + '»"' +
    ' aria-label="«' + esc(l.testo) + '»: sposta in «' + altro.breve + '»">' +
    ICO(v.ico, 15) + '</button>' +
    '<button class="lista-apri" data-lezapri="' + l.id + '" aria-label="Apri «' + esc(l.testo) + '»">' +
    '<span class="lista-corpo">' +
    '<span class="lista-tit">' + esc(l.testo) + '</span>' +
    '<span class="lista-sub">' + (ar ? segnoArea(ar, 13) + ' ' + esc(ar.nome) + ' · ' : '') + sotto.join(' · ') + '</span>' +
    '</span><span class="lista-chev">' + ICO('chevronGiu', 15) + '</span></button>' +
    '</div>';
}

/* lo stato vuoto di un elenco, scritto una volta sola */
export function nienteQui(dentro: string): string { return '<div class="vuoto">' + dentro + '</div>'; }
function bloccoLezioniHtml() {
  var si = LM.lezioni('si'), no = LM.lezioni('no');
  /* NIENTE PARAGRAFO SOTTO IL TITOLO. Ce n'era uno di quattro righe che
     spiegava perché il registro esiste e cosa vuol dire l'etichetta accanto a
     ogni riga. Sotto c'erano già: il campo con scritto cosa scriverci, i due
     tasti «funziona / non funziona» e i due mucchi con il loro nome. Se la
     spiegazione serve, il comando è scritto male; e questa era una
     spiegazione che si legge una volta e poi resta lì per sempre, in cima
     alla cosa che si usa ogni giorno. L'esempio invece resta finché i mucchi
     sono vuoti — là non c'è niente da guardare, e serve capire che tipo di
     frase ci va. */
  return '<div class="card lez-card">' +
    rigaAggiunta('agg-lez', 'Nuova scoperta',
      '<div class="q-chips lez-scelta-verso">' +
      '<button type="button" class="q-chip on" data-verso="si">' + ICO('funziona', 13) + ' Funziona</button>' +
      '<button type="button" class="q-chip" data-verso="no">' + ICO('nonFunziona', 13) + ' Non funziona</button>' +
      '</div>' +
      '<label class="agg-area"><span class="agg-eti">in</span>' + selectAreeOpz('agg-lez-area', null) + '</label>') +
    (si.length
      ? etichetta('Funziona', 'funziona', si.length) +
        '<div class="lista">' + si.map(rigaLezioneHtml).join('') + '</div>'
      : '') +
    (no.length
      ? etichetta('Non funziona', 'nonFunziona', no.length) +
        '<div class="lista">' + no.map(rigaLezioneHtml).join('') + '</div>'
      : '') +
    /* a registro vuoto restava solo il campo, su una pagina bianca: non si
       capiva cosa scriverci (gli altri elenchi vuoti lo dicono) */
    (!si.length && !no.length
      ? vuoto(illoFlask(), 'Nessuna scoperta.', 'Scrivi cosa hai notato su di te. Per esempio: «se cammino dopo pranzo, il pomeriggio rendo di più».')
      : '') +
    '</div>';
}

/* IL RIQUADRO SI RIFÀ DA SÉ, non tutta la pagina. Un `render()` intero qui
   avrebbe due difetti: butta via il campo in cui si sta scrivendo (e chi
   butta giù una riga spesso ne butta giù tre di fila) e fa ripartire i
   grafici degli esperimenti sotto, che non c'entrano niente. */
export function ridisegnaLezioni(tornaNelCampo?: boolean): void {
  var vecchia = document.querySelector<HTMLElement>('.lez-card');
  if (!vecchia || !vecchia.parentNode) { render(); return; }
  var tmp = document.createElement('div');
  tmp.innerHTML = bloccoLezioniHtml();
  /* `bloccoLezioniHtml` scrive un `div` e uno solo: il figlio c'è */
  const nuova = presa(tmp.firstElementChild) as HTMLElement;
  vecchia.parentNode.replaceChild(nuova, vecchia);
  wireLezioni(nuova);
  if (tornaNelCampo) {
    var inp = nuova.querySelector<HTMLElement>('#agg-lez .agg-testo');
    if (inp) inp.focus();
  }
}

function wireLezioni(scope: HTMLElement): void {
  wireRigaAggiunta(scope, 'agg-lez', function (testo, opz) {
    var sceltoVerso = opz ? opz.querySelector<HTMLElement>('.lez-scelta-verso .q-chip.on') : null;
    /* i due valori li scrive la riga di opzioni qui accanto: 'si' o 'no' */
    const verso: Verso = sceltoVerso && sceltoVerso.getAttribute('data-verso') === 'no' ? 'no' : 'si';
    var sel = opz ? opz.querySelector<HTMLSelectElement>('#agg-lez-area') : null;
    LM.aggiungiLezione(testo, verso, { areaId: sel ? sel.value : null, forza: 'notato' });
    /* il messaggio dice in quale mucchio è finita: la scelta sta in una riga
       di opzioni che si apre scrivendo, e chi non l'ha guardata deve poter
       accorgersi qui che è andata dove non voleva */
    toast(verso === 'si' ? 'Scoperta aggiunta in «Funziona».' : 'Scoperta aggiunta in «Non funziona».',
      0, verso === 'si' ? 'funziona' : 'nonFunziona');
    ridisegnaLezioni(true);
  });
  /* la scelta del verso nella riga di aggiunta */
  scope.querySelectorAll<HTMLElement>('.lez-scelta-verso .q-chip').forEach(function (b) {
    b.addEventListener('click', function () {
      presa(b.parentElement).querySelectorAll<HTMLElement>('.q-chip').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
    });
  });
  scope.querySelectorAll<HTMLElement>('[data-lezgira]').forEach(function (b) {
    b.addEventListener('click', function () {
      var l = LM.giraLezione(b.getAttribute('data-lezgira') || '');
      if (!l) return;
      toast(l.verso === 'si' ? 'Scoperta spostata in «Funziona».' : 'Scoperta spostata in «Non funziona».',
        0, l.verso === 'si' ? 'funziona' : 'nonFunziona');
      ridisegnaLezioni();
    });
  });
  scope.querySelectorAll<HTMLElement>('[data-lezapri]').forEach(function (b) {
    b.addEventListener('click', function () { apriLezione(b.getAttribute('data-lezapri') || ''); });
  });
}

/* la scheda di una cosa imparata: come per le attività, un posto solo dove
   si sistema tutto quello che c'è da sistemare */
export function apriLezione(id: string): void {
  if (!LM.trovaLezione(id)) return;
  apriFoglio('Scoperta', 'lezione', { id: id }, false,
    { nome: 'Scoperta', apri: function () { apriLezione(id); } });
}


/* ============================================================
   VISTA: ESPERIMENTI
   ============================================================ */

/* QUALE DELLE DUE SEZIONI È APERTA. Sta fuori dalla funzione perché deve
   sopravvivere a un ridisegno: la pagina si rifà da sé quando arriva la
   risposta dell'account o un aggiornamento dal cloud, e ritrovarsi
   riportati sull'altra sezione senza aver toccato niente è peggio del
   problema che questa divisione risolve. */


export function disegnaScoperte() {
  var s = LM.load();
  var c = document.getElementById('scop-corpo');
  if (!c) return;
  if (schermo.sezScoperte === 'registro') {
    c.innerHTML = bloccoLezioniHtml();
    wireLezioni(c);
    return;
  }
  /* con la lista vuota il pulsante sta una volta sola, dentro il riquadro
     che spiega cosa manca: due pulsanti uguali sulla stessa schermata
     sono due volte la stessa domanda */
  var vuota = !s.esperimenti.length;
  /* IL PARAGRAFO CHE È RIMASTO, e perché. Quasi tutti quelli sotto un titolo
     sono andati via: dicevano a parole quello che il comando sotto diceva
     già da sé. Questo no — un confronto A/B su una persona sola non si
     indovina guardando lo schermo, e senza sapere che i primi giorni servono
     come base di partenza non si capisce perché l'app chieda di aspettare.
     Riscritto in tre frasi invece di sei righe, e il limite del metodo sta
     dove serve leggerlo: sotto il verdetto, non prima di cominciare. */
  c.innerHTML = '<div class="card"><div class="sotto" style="margin:0">' +
    'Un esperimento ha due fasi. Nella prima registri i dati senza cambiare niente. Nella seconda provi la modifica. Alla fine l’app confronta le due medie.' +
    (vuota ? '' : '</div><div class="riga-flex mt-s"><button class="btn btn-mini" id="btn-nuovo-exp">' + ICO('plus', 15) + ' Nuovo esperimento</button></div>') +
    '</div>' +
    '<div id="form-exp-zona"></div><div class="griglia mt" id="lista-exp" style="gap:16px"></div>';

  var bNuovo = document.getElementById('btn-nuovo-exp');
  /* avvolto: `mostraFormExp` prende una riga imparata, non un evento */
  if (bNuovo) bNuovo.addEventListener('click', function () { mostraFormExp(); });

  const lista = perId('lista-exp');
  if (!s.esperimenti.length) {
    /* uno stato vuoto porta con sé la sua via d'uscita: il pulsante sta
       qui dentro, dove si sta guardando, non solo in cima alla pagina */
    lista.innerHTML = vuoto(illoFlask(), 'Nessun esperimento.', 'Per esempio, verifica se fare sport al mattino ti aiuta a concentrarti.',
      '<button class="btn btn-primario" id="btn-primo-exp">' + ICO('plus', 15) + ' Crea il primo esperimento</button>');
    var primo = document.getElementById('btn-primo-exp');
    if (primo) primo.addEventListener('click', function () { mostraFormExp(); });
  }
  s.esperimenti.forEach(function (e, i) {
    var ris = LM.risultatiEsperimento(e);
    var m = LM.METRICHE_ESPERIMENTO.find(function (x) { return x.id === e.metrica; });
    var card = document.createElement('div');
    card.className = 'card exp-card';
    card.style.setProperty('--i', String(i));
    var verdetto = '';
    if (ris.baseline.n > 1 && ris.intervento.n > 1 && ris.baseline.media !== null && ris.intervento.media !== null) {
      /* `media` è `null` solo con zero giorni misurati, e qui i giorni sono
         più di uno per fase: il controllo qui sopra è per il tipo. */
      var diff = ris.intervento.media - ris.baseline.media;
      var dEff = ris.effetto;
      var forza = dEff === null ? '' : (Math.abs(dEff) < 0.2 ? 'trascurabile' : Math.abs(dEff) < 0.5 ? 'piccola' : Math.abs(dEff) < 0.8 ? 'media' : 'grande');
      verdetto = '<div class="exp-verdetto">' + ICO('confronto', 15) +
        '<span>Prima: media <b>' + LMCharts.fmtNum(ris.baseline.media) + '</b> in ' + ris.baseline.n + ' giorni. Con la modifica: media <b>' + LMCharts.fmtNum(ris.intervento.media) + '</b> in ' + ris.intervento.n + ' giorni. Differenza: <b>' + (diff > 0 ? '+' : '') + LMCharts.fmtNum(diff) + '</b>' +
        (dEff !== null ? ', <b>' + forza + '</b>' : '') + '.' +
        '<br><small>Questo risultato è un indizio, non una prova. Per confermarlo, ripeti l’esperimento.</small></span></div>' +
        /* IL RISULTATO DIVENTA UNA RIGA. Un esperimento che finisce e resta
           un grafico non serve a niente il mese dopo: quello che uno vuole
           ritrovare è la frase, con scritto che quella l'ha misurata. Se
           l'esperimento è nato da una riga, questo tasto aggiorna QUELLA
           invece di scriverne una seconda uguale. */
        '<div class="riga-flex mt-s"><button class="btn btn-mini" data-expsalva="' + e.id + '">' +
        ICO(diff > 0 ? 'funziona' : 'nonFunziona', 15) + ' ' +
        (lezDi(e) ? 'Segna la scoperta come misurata' : (diff > 0 ? 'Salva in «Funziona»' : 'Salva in «Non funziona»')) +
        '</button></div>';
    } else {
      verdetto = '<div class="exp-verdetto">' + ICO('attesa', 15) + '<span>Dati non ancora sufficienti. Servono almeno due giorni con un dato in ogni fase.</span></div>';
    }
    card.innerHTML = '<div class="exp-testa"><h2>' + esc(e.nome) + '</h2>' +
      '<span class="chip">' + (e.stato === 'attivo' ? '<span class="punto-vivo"></span> attivo' : ICO('concluso', 13) + ' concluso') + '</span>' +
      '<span class="chip">' + esc(m ? m.nome : e.metrica) + (e.areaId ? ' · ' + esc(areaById(e.areaId).nome) : '') + '</span></div>' +
      /* «Intervento» era la parola del metodo, non quella del modulo: nel
         modulo il campo si chiama «La modifica che vuoi testare», e la
         scheda lo chiamava con un altro nome. */
      (e.intervento ? '<div class="sotto" style="margin:0">La modifica: ' + esc(e.intervento) + '</div>' : '') +
      '<div id="exp-chart-' + i + '"></div>' + verdetto;
    lista.appendChild(card);
    var bSalva = card.querySelector<HTMLElement>('[data-expsalva]');
    if (bSalva) bSalva.addEventListener('click', function () { salvaEsitoInLezione(e, ris); });
    LMCharts.experiment(perId('exp-chart-' + i), ris, {
      label: 'Esperimento ' + e.nome,
      max: (m && m.fonte !== 'minuti' && m.fonte !== 'xp') ? 5 : undefined,
      ticks: (m && m.fonte !== 'minuti' && m.fonte !== 'xp') ? [1, 3, 5] : undefined,
      min: 0
    });
  });

  /* IL MODULO SOPRAVVIVE A UN RIDISEGNO, e non è un lusso: la pagina si
     ridisegna da sé quando arriva la risposta dell'account, quando il cloud
     porta un aggiornamento, quando la rete cade. Prima il modulo stava solo
     nel DOM, quindi uno che aveva scritto mezza domanda se la vedeva sparire
     senza aver toccato niente — e la stessa cosa faceva sparire il modulo già
     compilato che si apre da una riga imparata (trovato da prove/schermate/scoperte.js,
     che gira senza cloud e quindi riceve subito «account non disponibile»).
     Adesso quello che c'è scritto vive in `formExp`, e il disegno lo rimette. */
  function mostraFormExp(daLezione?: Lezione | null): void {
    const forseZona = document.getElementById('form-exp-zona');
    if (!forseZona) return;
    const zona = forseZona;
    /* la riga da cui parte, se parte da una riga: il nome è la domanda,
       l'intervento è la cosa stessa */
    const pre: ModuloEsperimento = daLezione && daLezione.testo
      ? { nome: '«' + daLezione.testo + '» è confermata?', int: daLezione.testo, area: daLezione.areaId || '',
          metrica: '', durata: '', lez: daLezione.id }
      : (schermo.formExp || { nome: '', int: '', area: '', metrica: '', durata: '', lez: null });
    schermo.formExp = { nome: pre.nome, int: pre.int, area: pre.area, metrica: pre.metrica, durata: pre.durata, lez: pre.lez };
    zona.innerHTML = '<div class="card mt">' +
      '<h2>Nuovo esperimento</h2>' +
      '<label class="campo" for="exp-nome">Cosa vuoi scoprire</label><input type="text" id="exp-nome" value="' + esc(pre.nome) + '" placeholder="Per esempio: studio meglio in biblioteca?">' +
      '<label class="campo" for="exp-int">La modifica che vuoi testare</label><input type="text" id="exp-int" value="' + esc(pre.int) + '" placeholder="Per esempio: studiare in biblioteca">' +
      '<div class="griglia griglia-3 mt-s"><div><label class="campo" for="exp-metrica">Cosa misuri</label><select id="exp-metrica">' +
      LM.METRICHE_ESPERIMENTO.map(function (m2) { return '<option value="' + m2.id + '">' + esc(m2.nome) + '</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="campo" for="exp-area">Area (facoltativa)</label>' + selectAree('exp-area') + '</div>' +
      '<div><label class="campo" for="exp-durata">Durata</label><select id="exp-durata">' +
      '<option value="7-14">7 giorni prima, 14 con la modifica</option>' +
      '<option value="14-14" selected>14 giorni prima, 14 con la modifica</option>' +
      '<option value="14-21">14 giorni prima, 21 con la modifica</option>' +
      '</select></div></div>' +
      '<div class="riga-flex mt"><button class="btn btn-primario" id="exp-crea">' + ICO('flask', 15) + ' Avvia esperimento</button>' +
      '<button class="btn btn-ghost" id="exp-annulla">Annulla</button></div></div>';
    presa(document.getElementById('exp-annulla')).addEventListener('click', function () {
      schermo.formExp = null; zona.innerHTML = '';
    });
    /* i valori scelti si rimettono dopo, non nell'HTML: un `selected` da
       costruire dentro tre `map` diversi è tre posti dove sbagliarsi. I
       cinque nodi li ha appena scritti la riga qui sopra: `dentro` li
       prende dalla zona del modulo, non da tutta la pagina. */
    const dentro = function (id: string): HTMLInputElement | HTMLSelectElement {
      return presa(zona.querySelector<HTMLInputElement | HTMLSelectElement>('#' + id));
    };
    if (pre.area) dentro('exp-area').value = pre.area;
    if (pre.metrica) dentro('exp-metrica').value = pre.metrica;
    if (pre.durata) dentro('exp-durata').value = pre.durata;
    /* quello che si scrive resta scritto anche se la pagina si ridisegna */
    const tieni = function (id: string, chiave: keyof ModuloEsperimento): void {
      const el = dentro(id);
      const scrivi = function () { if (schermo.formExp) schermo.formExp[chiave] = el.value; };
      el.addEventListener('input', scrivi);
      el.addEventListener('change', scrivi);
    };
    tieni('exp-nome', 'nome'); tieni('exp-int', 'int');
    tieni('exp-metrica', 'metrica'); tieni('exp-area', 'area'); tieni('exp-durata', 'durata');
    zona.scrollIntoView({ block: 'nearest' });
    const primo = dentro('exp-nome');
    if (!pre.nome && !daLezione) primo.focus();
    dentro('exp-crea').addEventListener('click', function () {
      var nome = dentro('exp-nome').value.trim();
      if (!nome) { toast('Scrivi il nome dell’esperimento.', 0, 'flask'); return; }
      /* «14-14»: giorni di base e giorni di test */
      const dur = dentro('exp-durata').value.split('-');
      var t = LM.todayKey();
      LM.creaEsperimento({
        nome: nome,
        intervento: dentro('exp-int').value.trim(),
        metrica: dentro('exp-metrica').value,
        areaId: dentro('exp-area').value,
        inizioBaseline: LM.addDays(t, -(+(dur[0] || 14))),
        inizioIntervento: t,
        fine: LM.addDays(t, +(dur[1] || 14)),
        lezioneId: pre.lez
      });
      schermo.formExp = null;
      toast('Esperimento avviato.', 0, 'flask');
      render();
    });
  }
  /* chi è arrivato qui da una riga imparata trova il modulo già aperto e
     già scritto; chi lo aveva aperto e stava scrivendo lo ritrova com'era */
  if (schermo.lezDaProvare) { var daQui = schermo.lezDaProvare; schermo.lezDaProvare = null; mostraFormExp(daQui); }
  else if (schermo.formExp) mostraFormExp();
}

/* la riga imparata da cui è nato un esperimento, se c'è ancora */
function lezDi(e: Esperimento): Lezione | null {
  return e.lezioneId ? LM.trovaLezione(e.lezioneId) : null;
}

/* IL RISULTATO DI UN ESPERIMENTO, MESSO IN UNA RIGA. Tutte le metriche di
   questa app sono «più è meglio» (focus, energia, umore, voto, minuti, XP),
   quindi il verso lo decide il segno della differenza. */
function salvaEsitoInLezione(e: Esperimento, ris: EsitoProva): void {
  /* il tasto che porta qui compare solo con un verdetto in mano, e il
     verdetto ha bisogno di due medie: qui ci sono */
  var diff = (ris.intervento.media ?? 0) - (ris.baseline.media ?? 0);
  const verso: Verso = diff > 0 ? 'si' : 'no';
  var testo = e.intervento || e.nome;
  var l = lezDi(e);
  if (l) {
    LM.modificaLezione(l.id, { verso: verso, forza: 'misurato', espId: e.id });
    toast('Scoperta aggiornata.', 0, verso === 'si' ? 'funziona' : 'nonFunziona');
  } else {
    var nuova = LM.aggiungiLezione(testo, verso, { forza: 'misurato', areaId: e.areaId, espId: e.id });
    if (nuova) LM.creaLegameEsperimento(e.id, nuova.id);
    toast(verso === 'si' ? 'Scoperta salvata in «Funziona», con l’etichetta «misurato».'
      : 'Scoperta salvata in «Non funziona», con l’etichetta «misurato».',
      0, verso === 'si' ? 'funziona' : 'nonFunziona');
  }
  render();
}
