/* IL PRIMO AVVIO. */
import { LM } from '../../dati/dati';
import { GOOGLE_G, ICO, LOGO } from '../../grafica/icone';
import { presa } from '../../tipi/presa';
import { render } from '../app';
import { applicaTema } from '../aspetto';
import { toast } from '../messaggi';
import { esc, perId } from '../nodi';
import { festeggia } from '../suoni';

export function refreshObAccount() {
  if (ridisegnaBenvenuto) { ridisegnaBenvenuto(); return; }
  var el = document.getElementById('ob-account');
  if (!el) return;
  var a = window.LM_AUTH || { available: false, user: null };
  if (a.user) {
    el.innerHTML = '<div class="ob-account-in">' + ICO('cloudCheck', 15) + ' Accesso come <b>' + esc(a.user.name || a.user.email) + '</b></div>';
  } else if (a.available) {
    el.innerHTML = '<button class="btn btn-accedi" id="ob-accedi">' + GOOGLE_G(18) + ' Accedi con Google</button>' +
      '<div class="ob-account-nota">Accedi per avere i tuoi dati su tutti i dispositivi. Puoi anche continuare senza account e collegarlo più avanti.</div>';
    var b = document.getElementById('ob-accedi');
    if (b) b.addEventListener('click', function () {
      if (window.LMCloud && window.LMCloud.available) window.LMCloud.signIn();
    });
  } else {
    el.innerHTML = '';
  }
}

/* La schermata sta in `schermi/Lab.tsx`, come tutte le altre. Qui c'era
   l'ultima scritta a mano, `dove.innerHTML = …`, e non era una
   semplificazione: `#vista` lo possiede la radice di React, e scriverci
   sopra gli porta via nodi che lui crede ancora di avere. */


/* ============================================================
   ONBOARDING
   ============================================================ */

/* IL BENVENUTO, RIFATTO.
   Due parti. La PORTA, per chi arriva: cosa fa l'app in una frase, e due
   strade — «Inizia» per chi è nuovo, «Ho già un account» per chi torna.
   Poi il PERCORSO: una domanda per schermata, risposte grandi da toccare,
   la barra che avanza, «Continua» sempre nello stesso posto sotto il
   pollice. Ogni risposta cambia davvero qualcosa nell'app (le aree, la
   schermata di partenza, il timer): una domanda che non serve a niente è
   solo un passo in più prima di cominciare. In fondo, il riepilogo di
   quello che si è scelto e — solo lì, quando c'è già qualcosa da perdere —
   l'invito a salvarlo in un account. */
type Difficolta = 'cominciare' | 'concentrazione' | 'costanza' | 'ricordare' | 'capire';
const DIFFICOLTA: { id: Difficolta; ico: string; nome: string; desc: string; parti: string; consiglio: string }[] = [
  { id: 'cominciare', ico: 'play', nome: 'Iniziare', desc: 'So cosa fare, ma non inizio.', parti: 'oggi',
    consiglio: 'Se fai fatica a iniziare, tocca «Timer». Dopo cinque minuti decidi se continuare.' },
  { id: 'concentrazione', ico: 'mirino', nome: 'Mantenere la concentrazione', desc: 'Inizio e mi distraggo a metà.', parti: 'oggi',
    consiglio: 'Il timer alterna 25 minuti di lavoro e 5 di pausa.' },
  { id: 'costanza', ico: 'flame', nome: 'Essere costante', desc: 'Inizio bene, poi smetto dopo qualche giorno.', parti: 'rituali',
    consiglio: 'Inizia dai rituali: un minuto al mattino e due la sera, ogni giorno.' },
  { id: 'ricordare', ico: 'bolt', nome: 'Ricordarmi le cose', desc: 'Idee e impegni mi sfuggono.', parti: 'inbox',
    consiglio: 'Quando ti viene in mente qualcosa, tocca «+» e scrivi una nota. La sistemi dopo.' },
  { id: 'capire', ico: 'flask', nome: 'Capire cosa funziona', desc: 'Non so cosa mi aiuta davvero.', parti: 'plancia',
    consiglio: 'In Andamento vedi come vanno le tue aree. Dopo qualche giorno puoi provare un esperimento.' }
];
const NOME_PARTENZA: Record<string, string> = { oggi: 'Oggi', rituali: 'Rituali', inbox: 'Attività', plancia: 'Andamento' };

/* chi rifà il benvenuto quando cambia l'accesso (vedi `refreshObAccount`) */
let ridisegnaBenvenuto: (() => void) | null = null;

export function onboarding() {
  var root = perId('onboarding-root');
  /* -1 è la porta; poi le domande */
  var passo = -1;
  var verso = 1;
  const PASSI = ['nome', 'aree', 'difficolta', 'obiettivo', 'pronto'] as const;
  const scelte: { nome: string; visione: string; aree: string[]; difficolta: Difficolta | '' } =
    { nome: '', visione: '', aree: [], difficolta: '' };

  function auth() { return window.LM_AUTH || { available: false, user: null }; }
  function cloudOk() { return !!(window.LMCloud && window.LMCloud.available) || !!auth().available; }
  function accedi() { if (window.LMCloud && window.LMCloud.available) window.LMCloud.signIn(); }

  /* ---------- la porta ---------- */
  function porta(): string {
    const chi = auth().user;
    return '<div class="bv bv-porta">' +
      '<header class="bv-alto"><span class="bv-logo">' + LOGO(28) + ' LifeMax</span>' +
      (cloudOk() && !chi ? '<button class="bv-link-alto" data-bv="accedi">Accedi</button>' : '') + '</header>' +
      '<main class="bv-eroe">' +
        /* un pezzo dell'app vera, non un personaggio: si vede subito cosa
           si sta per usare */
        '<div class="bv-scena" aria-hidden="true">' +
          '<div class="bv-anteprima">' +
            '<div class="bv-ant-testa"><b>martedì 18 agosto</b><span class="bv-ant-passo"><i style="width:66%"></i></span><small>2 di 3</small></div>' +
            '<div class="bv-ant-carta">' +
              '<span class="bv-ant-eti"><i class="bv-ant-punto"></i>Studio · adesso</span>' +
              '<b class="bv-ant-tit">Ripasso capitolo 4</b>' +
              '<span class="bv-ant-tasti"><span class="bv-ant-ok">' + ICO('check', 13) + ' Fatto</span><span class="bv-ant-timer">' + ICO('durata', 13) + ' Timer</span></span>' +
            '</div>' +
            '<div class="bv-ant-riga fatta"><span class="bv-ant-spunta">' + ICO('check', 11) + '</span>Camminata 20 minuti</div>' +
            '<div class="bv-ant-riga"><span class="bv-ant-spunta"></span>Chiamare la nonna</div>' +
            '<span class="bv-bolla b3">' + ICO('flame', 13, 'fiamma') + ' 7 giorni di fila</span>' +
          '</div>' +
        '</div>' +
        '<div class="bv-testo">' +
          '<p class="bv-occhiello">Pianifica. Completa. Misura.</p>' +
          '<h1>La tua giornata, <em>un’attività alla volta.</em></h1>' +
          '<p class="bv-sotto">LifeMax ti mostra l’attività da fare adesso e conserva le altre per dopo. È pensata per chi ha difficoltà con costanza e concentrazione.</p>' +
          '<div class="bv-azioni">' +
            '<button class="bv-cta" data-bv="inizia">' + (chi ? 'Continua' : 'Inizia') + '</button>' +
            (chi
              ? '<p class="bv-dentro">' + ICO('cloudCheck', 15) + ' Accesso come <b>' + esc(chi.name || chi.email) + '</b></p>'
              : (cloudOk() ? '<button class="bv-secondario" data-bv="accedi">Accedi</button>' : '')) +
          '</div>' +
          '<p class="bv-piccolo">Gratis. Puoi iniziare senza account e collegarlo quando vuoi.</p>' +
        '</div>' +
      '</main>' +
      '<section class="bv-perche" aria-label="Cosa fa LifeMax">' +
        perche('bolt', 'Aggiungi note in un secondo', 'Salvi una nota con un tocco. Decidi dopo cosa farne.') +
        perche('target', 'Un’attività alla volta', 'Vedi la prossima attività, non un elenco lungo.') +
        perche('flask', 'Scopri cosa ti aiuta', 'Piccoli esperimenti sui tuoi dati, non sulle medie degli altri.') +
      '</section>' +
    '</div>';
  }
  function perche(ico: string, tit: string, testo: string): string {
    return '<div class="bv-perche-voce"><span class="bv-perche-ico">' + ICO(ico, 18) + '</span><div><b>' + tit + '</b><p>' + testo + '</p></div></div>';
  }

  /* ---------- il percorso ---------- */
  function valido(): boolean {
    const q = PASSI[passo];
    if (q === 'aree') return scelte.aree.length > 0;
    if (q === 'difficolta') return !!scelte.difficolta;
    return true;
  }
  function domanda(): string {
    const q = PASSI[passo];
    const nome = scelte.nome;
    let titolo = '', sotto = '', corpo = '', salta = false, cta = 'Continua';
    if (q === 'nome') {
      titolo = 'Come ti chiami?';
      sotto = 'Il nome serve solo per salutarti.';
      corpo = '<input class="bv-campo" id="bv-nome" type="text" autocomplete="given-name" enterkeyhint="next" maxlength="40" placeholder="Il tuo nome" aria-label="Il tuo nome" value="' + esc(nome) + '">';
      salta = true;
    } else if (q === 'aree') {
      titolo = (nome ? 'Ciao, ' + esc(nome) + '. ' : '') + 'Quali aree vuoi seguire?';
      sotto = 'Scegli una o più aree. Puoi modificarle in seguito.';
      corpo = '<div class="bv-griglia">' + LM.AREE_DEFAULT.map(function (a) {
        const on = scelte.aree.indexOf(a.id) >= 0;
        return '<button class="bv-tessera' + (on ? ' on' : '') + '" data-area="' + a.id + '" aria-pressed="' + on + '" style="--c-area:' + LM.coloreArea(a) + '">' +
          '<span class="bv-tessera-ico">' + ICO(a.icona, 26) + '</span><span class="bv-tessera-nome">' + esc(a.nome) + '</span>' +
          '<span class="bv-spunta">' + ICO('check', 13) + '</span></button>';
      }).join('') + '</div>';
    } else if (q === 'difficolta') {
      titolo = 'Cosa ti mette più in difficoltà?';
      sotto = 'Scegli la difficoltà principale. La schermata iniziale dipende da questa scelta.';
      corpo = '<div class="bv-scelte">' + DIFFICOLTA.map(function (d) {
        const on = scelte.difficolta === d.id;
        return '<button class="bv-scelta' + (on ? ' on' : '') + '" data-diff="' + d.id + '" role="radio" aria-checked="' + on + '">' +
          '<span class="bv-scelta-ico">' + ICO(d.ico, 18) + '</span>' +
          '<span class="bv-scelta-testo"><b>' + d.nome + '</b><small>' + d.desc + '</small></span>' +
          '<span class="bv-radio"></span></button>';
      }).join('') + '</div>';
    } else if (q === 'obiettivo') {
      titolo = 'Qual è il tuo obiettivo?';
      sotto = 'Lo trovi nel Profilo.';
      corpo = '<textarea class="bv-campo bv-area" id="bv-obiettivo" rows="3" maxlength="140" placeholder="Per esempio: finire gli esami" aria-label="Il tuo obiettivo">' + esc(scelte.visione) + '</textarea>' +
        '<div class="bv-idee">' + ['Finire gli studi', 'Stare meglio', 'Lanciare il mio progetto', 'Essere più presente con gli altri']
          .map(function (t) { return '<button class="bv-idea" data-idea="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
      salta = true;
    } else {
      const d = presa(DIFFICOLTA.find(function (x) { return x.id === scelte.difficolta; }) || DIFFICOLTA[0]);
      const chi = auth().user;
      titolo = 'LifeMax è pronta' + (nome ? ', ' + esc(nome) : '') + '.';
      sotto = 'Ecco le tue scelte.';
      corpo = '<div class="bv-festa" aria-hidden="true"><span class="bv-festa-cerchio">' + ICO('check', 26) + '</span></div>' +
        '<ul class="bv-riepilogo">' +
          '<li>' + ICO(d.ico, 18) + '<span>Inizia da <b>' + NOME_PARTENZA[d.parti] + '</b>. ' + d.consiglio + '</span></li>' +
          '<li>' + ICO('aree', 18) + '<span>' + scelte.aree.length + (scelte.aree.length === 1 ? ' area: ' : ' aree: ') +
            scelte.aree.map(function (id) { const a = LM.AREE_DEFAULT.find(function (x) { return x.id === id; }); return a ? esc(a.nome) : ''; }).join(', ') + '.</span></li>' +
          (scelte.visione ? '<li>' + ICO('star', 18) + '<span>' + esc(scelte.visione) + '</span></li>' : '') +
        '</ul>' +
        (chi
          ? '<p class="bv-salvato">' + ICO('cloudCheck', 15) + ' Dati salvati nel tuo account e disponibili su tutti i dispositivi.</p>'
          : (cloudOk()
            ? '<div class="bv-conto"><b>Usa LifeMax su più dispositivi</b><p>Con un account Google trovi gli stessi dati su telefono e computer.</p>' +
              '<button class="bv-google" data-bv="accedi">' + GOOGLE_G(18) + ' Continua con Google</button></div>'
            : ''));
      cta = 'Inizia';
    }
    const quota = (passo + 1) / PASSI.length;
    return '<div class="bv bv-percorso">' +
      '<header class="bv-barra">' +
        '<button class="bv-indietro" data-bv="indietro" aria-label="Indietro">' + ICO('arrowRight', 18) + '</button>' +
        '<div class="bv-avanzamento" role="progressbar" aria-valuemin="1" aria-valuemax="' + PASSI.length + '" aria-valuenow="' + (passo + 1) + '" aria-label="Passo ' + (passo + 1) + ' di ' + PASSI.length + '"><i style="width:' + Math.round(quota * 100) + '%"></i></div>' +
        (salta ? '<button class="bv-salta" data-bv="salta">Salta</button>' : '<span class="bv-salta-posto"></span>') +
      '</header>' +
      '<main class="bv-domanda ' + (verso > 0 ? 'da-destra' : 'da-sinistra') + '">' +
        '<h1>' + titolo + '</h1><p class="bv-sotto">' + sotto + '</p>' + corpo +
      '</main>' +
      '<footer class="bv-piede">' +
        '<button class="bv-cta" data-bv="avanti"' + (valido() ? '' : ' disabled') + '>' + cta + '</button>' +
        (q === 'pronto' ? '<button class="bv-link" data-bv="esempio">Prova con dati di esempio</button>' : '') +
      '</footer>' +
    '</div>';
  }

  function disegna() {
    root.innerHTML = passo < 0 ? porta() : domanda();
    const campo = root.querySelector<HTMLInputElement | HTMLTextAreaElement>('#bv-nome, #bv-obiettivo');
    if (campo) {
      /* sul telefono la tastiera non si apre da sola: coprirebbe la domanda */
      if (window.matchMedia('(pointer: fine)').matches) campo.focus();
      campo.addEventListener('input', function () {
        if (campo.id === 'bv-nome') scelte.nome = campo.value.trim(); else scelte.visione = campo.value.trim();
      });
      if (campo.id === 'bv-nome') campo.addEventListener('keydown', function (e) {
        if ((e as KeyboardEvent).key === 'Enter') { e.preventDefault(); vai(1); }
      });
    }
    if (PASSI[passo] === 'pronto') festeggia('pieno');
  }

  function vai(d: number) {
    if (d > 0 && passo >= 0 && !valido()) return;
    if (d > 0 && PASSI[passo] === 'pronto') { fine(false); return; }
    verso = d; passo = Math.max(-1, Math.min(PASSI.length - 1, passo + d));
    disegna();
    window.scrollTo(0, 0);
  }

  /* un ascoltatore solo, sul contenitore: i bottoni nascono e muoiono a
     ogni passo, il contenitore resta */
  root.onclick = function (e) {
    const t = e.target as Element | null;
    if (!t || !t.closest) return;
    const az = t.closest('[data-bv]');
    const area = t.closest('[data-area]');
    const diff = t.closest('[data-diff]');
    const idea = t.closest('[data-idea]');
    if (area) {
      const id = area.getAttribute('data-area') || '';
      const i = scelte.aree.indexOf(id);
      if (i >= 0) scelte.aree.splice(i, 1); else scelte.aree.push(id);
      area.classList.toggle('on', i < 0); area.setAttribute('aria-pressed', String(i < 0));
      const c = root.querySelector<HTMLButtonElement>('[data-bv="avanti"]'); if (c) c.disabled = !valido();
      return;
    }
    if (diff) {
      scelte.difficolta = (diff.getAttribute('data-diff') || '') as Difficolta;
      root.querySelectorAll('[data-diff]').forEach(function (b) { const on = b === diff; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
      const c = root.querySelector<HTMLButtonElement>('[data-bv="avanti"]'); if (c) c.disabled = false;
      /* una scelta singola porta avanti da sola, dopo un attimo per vederla accesa */
      setTimeout(function () { if (PASSI[passo] === 'difficolta') vai(1); }, 280);
      return;
    }
    if (idea) {
      scelte.visione = idea.getAttribute('data-idea') || '';
      const ta = root.querySelector<HTMLTextAreaElement>('#bv-obiettivo'); if (ta) ta.value = scelte.visione;
      return;
    }
    if (!az) return;
    const che = az.getAttribute('data-bv');
    if (che === 'inizia') { verso = 1; passo = 0; disegna(); }
    else if (che === 'accedi') accedi();
    else if (che === 'avanti') vai(1);
    else if (che === 'indietro') vai(-1);
    else if (che === 'salta') {
      if (PASSI[passo] === 'nome') scelte.nome = '';
      if (PASSI[passo] === 'obiettivo') scelte.visione = '';
      verso = 1; passo++; disegna();
    }
    else if (che === 'esempio') fine(true);
  };

  ridisegnaBenvenuto = function () { if (root.innerHTML) disegna(); };

  function fine(conDemo: boolean): void {
    if (conDemo) LM.seedDemo();
    var s = LM.load();
    s.onboarded = true;
    if (scelte.nome) s.profilo.nome = scelte.nome;
    if (scelte.visione) s.profilo.visione = scelte.visione;
    if (scelte.aree.length) s.areeAttive = scelte.aree.slice();
    const d = DIFFICOLTA.find(function (x) { return x.id === scelte.difficolta; });
    if (d) {
      s.profilo.difficolta = d.id;
      if (d.id === 'cominciare' || d.id === 'concentrazione') {
        s.profilo.timer = Object.assign({}, s.profilo.timer || {}, { predefinito: d.id === 'cominciare' ? 'avvio' : 'pomodoro' });
      }
    }
    LM.save();
    ridisegnaBenvenuto = null;
    root.onclick = null;
    root.innerHTML = '';
    location.hash = '#/' + (d ? d.parti : 'oggi');
    applicaTema();
    render();
    toast(conDemo ? 'Questi sono dati di esempio. Per rimuoverli, tocca «Rimuovi» in alto.'
      : (scelte.nome ? 'Benvenuto, ' + scelte.nome + '.' : 'Benvenuto.'), 0, 'sparkles');
  }

  disegna();
}
