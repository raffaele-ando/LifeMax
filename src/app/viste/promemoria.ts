/* IL PANNELLO DEI PROMEMORIA e il server delle notifiche. */
import { LM } from '../../dati/dati';
import { ICO } from '../../grafica/icone';
import { LM_PROMEMORIA as P } from '../../promemoria/promemoria';
import { ora as comeOra } from '../../tipi/stato';
import { render } from '../app';
import { apriSheet, mettiStaTornandoSheet } from '../fogli';
import { toast } from '../messaggi';
import { campo, esc } from '../nodi';
import type { RispostaProva, VoceProm } from '../stato';

/* cosa dire dei promemoria nel pannello: il valore accanto al nome, se la
   riga è una porta, la nota sotto e il tasto che la accompagna */
interface StatoPromemoria { val: string; porta: boolean; nota: string; azione: string }
export function statoPromemoria(): StatoPromemoria {
  const st = P.stato();
  if (st === 'niente') {
    return { val: 'non disponibili', porta: false,
      nota: 'Questo browser non supporta le notifiche. Prova con un altro browser.', azione: '' };
  }
  if (P.serveInstallare()) {
    return { val: 'da installare', porta: false,
      nota: 'Su iPhone i promemoria funzionano solo dalla schermata Home. Tocca Condividi, poi «Aggiungi a schermata Home». Apri LifeMax da lì e torna in Promemoria.',
      azione: '' };
  }
  if (st === 'denied') {
    return { val: 'bloccati', porta: false,
      nota: 'Per attivarle, apri le impostazioni del browser e consenti le notifiche di LifeMax.',
      azione: '' };
  }
  if (st === 'granted') {
    const n = P.piano().filter(function (v) { return v.id !== 'stato'; }).length;
    return { val: 'accesi', porta: true,
      nota: P.configurato()
        ? (n ? 'Oggi ne restano <b>' + n + '</b>.' : '')
        : 'Notifiche consentite. Ora ricevi solo l’avviso di fine timer. Per gli altri promemoria collega il server delle notifiche.',
      azione: '<button class="btn btn-mini" id="imp-prom-off">' + ICO('campanaOff', 15) + ' Spegni</button>' };
  }
  return { val: 'spenti', porta: true,
    nota: P.configurato()
      ? 'Ricevi promemoria per i rituali e per le abitudini con un orario.'
      : 'Se li accendi, ricevi l’avviso di fine timer. Per i promemoria a orario serve anche il server delle notifiche.',
    azione: '<button class="btn btn-mini btn-tinta" id="imp-prom-on">' + ICO('campana', 15) + ' Accendi i promemoria</button>' };
}

/* PROMEMORIA — il pannello per accenderli.
   Sta in Impostazioni e in un posto solo: due interruttori per la stessa
   cosa in due schermate sarebbero due modi di accendere la stessa luce.
   Il permesso si chiede QUI, quando lo chiedi tu: chiederlo all'apertura è
   il modo più sicuro di farselo negare per sempre. */
/* COME TI AVVISO — la schermata dove si sceglie tutto.
   Sta a parte per un motivo che non è di spazio: qui si decide quando una
   macchina ha il permesso di interromperti, e quella decisione merita una
   schermata sola invece di essere infilata fra il tema e i backup. */
export function apriPromemoria() {
  var c = LM.promemoria();
  var conf = P.configurato();

  function riga(id: VoceProm, nome: string, _spiega: string) {
    var v = c.voci[id] || {};
    return '<div class="gr-riga prom-riga' + (v.on ? '' : ' spenta') + '" data-voce="' + id + '">' +
      '<span class="gr-eti">' + esc(nome) + '</span>' +
      (v.ora != null && v.on
        ? '<input type="time" class="gr-val prom-ora" data-ora="' + id + '" value="' + esc(v.ora) + '" aria-label="A che ora, ' + esc(nome) + '">'
        : '') +
      '<button class="interr' + (v.on ? ' on' : '') + '" data-int="' + id + '" role="switch" aria-checked="' + !!v.on + '" aria-label="' + esc(nome) + '"><i></i></button>' +
      '</div>';
  }


  const pr = statoPromemoria();
  const acceso = P.stato() === 'granted';
  apriSheet('Promemoria',
    /* in cima: come stanno, e il tasto per cambiarlo */
    '<div class="prom-stato' + (acceso ? ' on' : (pr.val === 'bloccati' ? ' prom-bloccato' : '')) + '" id="prom-stato">' +
      '<span class="prom-stato-ico">' + ICO(acceso ? 'campana' : 'campanaOff', 26) + '</span>' +
      '<div class="prom-stato-testo"><b>' + (acceso ? 'Accesi' : (pr.val === 'bloccati' ? 'Notifiche bloccate' : pr.val.charAt(0).toUpperCase() + pr.val.slice(1))) + '</b>' +
      (pr.nota ? '<span>' + pr.nota + '</span>' : '') + '</div>' +
      (pr.azione || '') +
    '</div>' +

    /* con le notifiche bloccate gli interruttori non possono fare niente:
       si vedono spenti e non si toccano, invece di sembrare accesi */
    '<div class="gr-titolo">Notifiche</div><div class="gr' + (pr.val === 'bloccati' ? ' gr-spento' : '') + '">' +
      riga('mattina', 'Piano del giorno', '') +
      riga('checkin', 'Check-in', '') +
      riga('mit', 'Priorità del giorno', '') +
      riga('sera', 'Fine giornata', '') +
      riga('abitudini', 'Abitudini con orario', '') +
    '</div>' +

    '<div class="gr-titolo">Non disturbare</div><div class="gr">' +
      '<div class="gr-riga"><span class="gr-eti">Attivo</span>' +
        '<button class="interr' + (c.silenzio.on ? ' on' : '') + '" id="prom-sil-int" role="switch" aria-checked="' + !!c.silenzio.on + '" aria-label="Non disturbare"><i></i></button></div>' +
      (c.silenzio.on
        ? '<div class="gr-riga gr-sotto"><span class="gr-eti">Dalle</span><span class="gr-valori">' +
          '<input type="time" class="gr-val prom-t" id="prom-sil-da" value="' + esc(c.silenzio.da) + '" aria-label="Non disturbare dalle">' +
          '<span class="gr-tratto">alle</span>' +
          '<input type="time" class="gr-val prom-t" id="prom-sil-a" value="' + esc(c.silenzio.a) + '" aria-label="Non disturbare fino alle"></span></div>'
        : '') +
    '</div>' +

    htmlNotaFissa() +

    /* il server: si imposta una volta, quindi sta chiuso in fondo */
    '<details class="gr gr-dettagli"><summary class="gr-riga"><span class="gr-eti">' + ICO('cloudCheck', 15) + ' Server delle notifiche</span>' +
      '<span class="gr-fisso">' + (conf ? 'collegato' : 'da collegare') + '</span></summary>' +
      '<div class="gr-dentro">' +
      '<label class="campo" for="prom-server">Indirizzo</label>' +
      '<input type="url" id="prom-server" inputmode="url" autocapitalize="off" spellcheck="false" ' +
        'placeholder="https://….workers.dev" value="' + esc(c.server) + '">' +
      '<label class="campo mt-s" for="prom-chiave">Chiave pubblica</label>' +
      '<input type="text" id="prom-chiave" autocapitalize="off" spellcheck="false" placeholder="B…" value="' + esc(c.chiave) + '">' +
      '<div class="imp-azioni mt-s">' +
        '<button class="btn btn-mini btn-primario" id="prom-collega">Collega</button>' +
        (conf ? '<button class="btn btn-mini" id="prom-prova">Prova</button>' : '') +
        '<a class="sp-link" id="prom-fai-chiavi" href="promemoria/chiavi.html" target="_blank" rel="noopener">Crea le chiavi</a>' +
      '</div>' +
      '<div class="imp-nota" id="prom-esito"></div>' +
      '</div></details>',
    wirePromemoria, false, { nome: 'Promemoria', apri: apriPromemoria });
}

/* LA NOTA FISSA — e cosa si può davvero fare.
   Si può: una notifica sola, che si riscrive al posto di quella di prima e
   non fa rumore quando lo fa, e resta nell'elenco delle notifiche finché
   non la scarti tu. Più il numero sul pallino dell'icona.
   Non si può: una notifica che non si possa scartare, come quella di un
   navigatore. Su Android serve un servizio in primo piano, sull'iPhone una
   Live Activity: le può avere solo un'app installata dallo store. Meglio
   dirlo che far cercare un interruttore che non esiste. */
function htmlNotaFissa() {
  if (P.stato() !== 'granted') return '';
  var accesa = P.fissaAccesa();
  var t = P.testoFissa();
  return '<div class="gr-titolo">Notifica fissa</div><div class="gr">' +
    '<div class="gr-riga"><span class="gr-eti">' + ICO('notaFissa', 15) + ' Attività rimaste oggi</span>' +
      '<button class="interr' + (accesa ? ' on' : '') + '" id="imp-prom-fissa" role="switch" aria-checked="' + accesa + '" aria-label="Notifica fissa"><i></i></button></div>' +
    (accesa ? '<div class="imp-anteprima">' + ICO('campana', 13) + '<span><b>' + esc(t.titolo) + '</b><br>' + esc(t.corpo) + '</span></div>' : '') +
    '</div>';
}

/* accendere e spegnere i promemoria: lo stesso tasto nel Profilo e nel foglio */
export function wireAccendiSpegni(root: HTMLElement, riscriviImpostazioni: () => void): void {
  const pon = root.querySelector<HTMLButtonElement>('#imp-prom-on');
  if (pon) pon.addEventListener('click', function () {
    pon.disabled = true;
    void P.accendi().then(function (esito) {
      if (esito === 'negato') toast('Notifiche non consentite. Puoi consentirle nelle impostazioni del browser.', 0, 'avviso');
      else if (esito === 'chiave') toast('Chiave pubblica non corretta. Controllala in «Server delle notifiche».', 0, 'avviso');
      else if (esito === 'server') toast('Il server delle notifiche non risponde. Riprova più tardi.', 0, 'avviso');
      else if (!P.configurato()) toast('Notifiche attive.', 0, 'campana');
      else toast('Promemoria accesi.', 0, 'campana');
      riscriviImpostazioni();
    });
  });
  const poff = root.querySelector<HTMLButtonElement>('#imp-prom-off');
  if (poff) poff.addEventListener('click', function () {
    poff.disabled = true;
    void P.spegni().then(function () {
      /* il permesso del browser non si può togliere da qui: si toglie
         l'iscrizione, e il pannello lo dice senza far finta d'altro */
      toast('Promemoria spenti.', 0, 'campanaOff');
      riscriviImpostazioni();
    });
  });
}

export function wirePromemoria(root: HTMLElement): void {
  function ridisegna() { mettiStaTornandoSheet(true); apriPromemoria(); mettiStaTornandoSheet(false); }
  /* dopo ogni cambiamento il piano va rimandato subito: aspettare il
     prossimo salvataggio vorrebbe dire che l'orario nuovo vale da domani */
  function salva(patch: Parameters<typeof LM.impostaPromemoria>[0]) { LM.impostaPromemoria(patch); void P.mandaPiano(true); }
  wireAccendiSpegni(root, function () { ridisegna(); render(); });

  /* gli interruttori delle voci */
  root.querySelectorAll<HTMLElement>('[data-int]').forEach(function (b) {
    b.addEventListener('click', function () {
      /* IL NOME DELLA VOCE, non una stringa qualunque. Sono cinque, e li
         scrive `htmlPromemoria` due dita più sopra: se un giorno se ne
         aggiunge una sesta, questa riga smette di compilare — che è meglio
         di un promemoria che parte alle nove perché il nome non combaciava. */
      const id = b.getAttribute('data-int') as VoceProm | null;
      if (!id) return;
      const era = LM.promemoria().voci[id].on;
      salva({ voci: { [id]: { on: !era } } });
      ridisegna();
    });
  });
  /* Tutta la riga accende e spegne, come farebbe un'etichetta. L'interruttore
     da solo è ventisei pixel, e il pollice ne vuole quaranta: prima quei
     quaranta li dava uno pseudo-elemento che sporgeva dal riquadro, ma la
     forma adesso è un ritaglio e un ritaglio taglia anche il tocco. La riga
     è alta più che a sufficienza, e toccare il nome per accendere una cosa è
     quello che si aspetta chiunque. Il campo dell'ora no: là si scrive. */
  root.querySelectorAll<HTMLElement>('.prom-riga[data-voce]').forEach(function (r) {
    r.addEventListener('click', function (e) {
      const t = e.target as HTMLElement | null;
      if (t && t.closest('input, select, textarea, button')) return;
      const b = r.querySelector<HTMLElement>('[data-int]');
      if (b) b.click();
    });
  });
  /* gli orari: si salvano quando il campo si chiude, non a ogni tasto */
  root.querySelectorAll<HTMLInputElement>('[data-ora]').forEach(function (i) {
    i.addEventListener('change', function () {
      const id = i.getAttribute('data-ora') as VoceProm | null;
      if (!id) return;
      if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(i.value)) {
        /* un campo ora svuotato rimette quello di prima invece di lasciare
           una voce senza orario, che non partirebbe mai */
        i.value = LM.promemoria().voci[id].ora || '';
        toast('Orario non riconosciuto. Usa il formato 09:30.', 0, 'avviso');
        return;
      }
      salva({ voci: { [id]: { on: LM.promemoria().voci[id].on, ora: comeOra(i.value) } } });
      toast('Promemoria alle ' + i.value + '.', 0, 'clock');
    });
  });

  /* il silenzio */
  const si = root.querySelector<HTMLElement>('#prom-sil-int');
  if (si) si.addEventListener('click', function () {
    salva({ silenzio: { on: !LM.promemoria().silenzio.on } });
    ridisegna();
  });
  (['da', 'a'] as const).forEach(function (q) {
    const i = root.querySelector<HTMLInputElement>('#prom-sil-' + q);
    if (!i) return;
    i.addEventListener('change', function () {
      const c0 = LM.promemoria().silenzio;
      salva({ silenzio: { on: c0.on, da: q === 'da' ? comeOra(i.value) : c0.da, a: q === 'a' ? comeOra(i.value) : c0.a } });
      const c = LM.promemoria().silenzio;
      i.value = q === 'da' ? c.da : c.a;
    });
  });

  /* la nota fissa */
  const pf = root.querySelector<HTMLElement>('#imp-prom-fissa');
  if (pf) pf.addEventListener('click', function () {
    const era = P.fissaAccesa();
    P.fissa(!era);
    void P.mandaPiano(true);
    ridisegna();
  });

  /* IL POSTINO */
  var esito = root.querySelector<HTMLElement>('#prom-esito');
  function dillo(testo: string, cls?: string): void {
    if (!esito) return;
    esito.className = 'imp-nota' + (cls ? ' ' + cls : '');
    esito.innerHTML = testo;
  }
  const coll = root.querySelector<HTMLButtonElement>('#prom-collega');
  if (coll) coll.addEventListener('click', function () {
    /* il tasto si tiene in una costante: dentro alle richiamate che arrivano
       dopo, `coll` per il compilatore è ancora «forse niente» — lui non sa
       che ci si arriva solo da dentro all'`if` */
    const tasto = coll;
    var srv = (campo(root, '#prom-server').value || '').trim().replace(/\/+$/, '');
    var kk = (campo(root, '#prom-chiave').value || '').trim();
    /* si controlla PRIMA di salvare: due campi sbagliati salvati zitti
       danno «non arriva niente» e nessun indizio su quale dei due */
    if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(srv)) {
      dillo('L’indirizzo deve iniziare con <code>https://</code>. Lo trovi in Cloudflare, nella pagina del Worker.', 'sync-errore');
      return;
    }
    if (!/^[A-Za-z0-9_-]{80,90}$/.test(kk)) {
      dillo('Chiave pubblica non corretta: deve avere 87 caratteri, questa ne ha ' + kk.length + '. Controlla di non aver incollato la chiave privata.', 'sync-errore');
      return;
    }
    tasto.disabled = true;
    dillo('Connessione in corso…');
    /* prima si chiede al server se è vivo: così l'errore è «il server non
       risponde» invece di «le notifiche non arrivano», che è la stessa cosa
       detta in un modo che non aiuta */
    void fetch(srv + '/salute').then(function (r) { return r.json() as Promise<RispostaProva>; }).then(function (j) {
      if (!j || !j.ok) throw new Error('risposta strana');
      LM.impostaPromemoria({ server: srv, chiave: kk });
      if (!j.vapid) {
        dillo('Mancano le chiavi sul server. In Cloudflare aggiungi i segreti <code>VAPID_PUBBLICA</code> e <code>VAPID_PRIVATA</code>.', 'sync-errore');
        tasto.disabled = false;
        return null;
      }
      /* IL CONFRONTO. È l'errore numero uno di chi installa da sé: si
         genera la coppia due volte, e nell'app finisce la pubblica di una
         coppia mentre sul Worker c'è l'altra. Il servizio push allora
         risponde 403 e non spiega niente. Confrontarle qui costa una riga e
         toglie di mezzo mezz'ora di tentativi. */
      if (j.pubblica && j.pubblica !== kk) {
        dillo('Le chiavi non corrispondono. Nell’app la chiave inizia con <code>' + esc(kk.slice(0, 12)) + '…</code>, sul server con <code>' + esc(String(j.pubblica).slice(0, 12)) + '…</code>. Copia qui la chiave del server e tocca «Collega».', 'sync-errore');
        tasto.disabled = false;
        return null;
      }
      dillo('Collegato.', 'sync-ok');
      return P.accendi();
    }).then(function (esito) {
      if (esito === null) return;
      if (esito === 'chiave') {
        dillo('Il browser non accetta la chiave pubblica. Tocca «Crea le chiavi» per averne una nuova coppia e aggiorna i due segreti in Cloudflare.', 'sync-errore');
        return;
      }
      if (esito === 'negato') {
        dillo('Il server è collegato, ma le notifiche sono bloccate. Consentile nelle impostazioni del browser.', 'sync-errore');
        return;
      }
      ridisegna();
    }).catch(function () {
      tasto.disabled = false;
      dillo('Il server non risponde. Controlla l’indirizzo. Per provarlo, aprilo nel browser con <code>/salute</code> alla fine: deve comparire <code>{"ok":true}</code>.', 'sync-errore');
    });
  });

  /* DA UN NUMERO A UNA COSA DA FARE.
     «Il server ha risposto: 502» è vero e inutile: il 502 è il nostro, e
     dentro c'è il codice del servizio push — che è quello che sa perché ha
     detto no. Ogni codice ha una causa sola in pratica, e ognuna ha un
     gesto: qui si scrive quel gesto invece del numero. */
  function spiegaProva(risposta: RispostaProva | null, stato: number): string {
    const j: RispostaProva = risposta || {};
    const s = j.stato || 0;
    const chiave = P.cfg().chiave || '';
    const coppiaDiversa = j.pubblica && chiave && j.pubblica !== chiave;
    if (coppiaDiversa) {
      return 'Le chiavi non corrispondono (<code>' + esc(String(s || stato)) + '</code>). Nell’app la chiave inizia con <code>' + esc(chiave.slice(0, 12)) + '…</code>, sul server con <code>' + esc(String(j.pubblica).slice(0, 12)) + '…</code>. Copia nell’app la chiave del server e tocca «Collega».';
    }
    if (j.dove === 'firma') {
      return 'Chiave privata non corretta sul server. Copiala di nuovo nel segreto <code>VAPID_PRIVATA</code>, senza spazi né a capo. (<code>' + esc(String(j.errore || '')) + '</code>)';
    }
    const detto = j.detto ? ' Risposta: <code>' + esc(String(j.detto).slice(0, 160)) + '</code>' : '';
    if (s === 401 || s === 403) {
      return 'Le chiavi del server sono cambiate (<code>' + esc(String(s)) + '</code>). Per risolvere:<ol><li>Crea nuove chiavi.</li><li>Aggiorna i due segreti in Cloudflare.</li><li>Incolla qui la chiave pubblica e tocca «Collega».</li><li>Spegni e riaccendi i promemoria.</li></ol>' + detto;
    }
    if (s === 400) {
      return 'Richiesta non accettata (<code>400</code>). Controlla il segreto <code>VAPID_SOGGETTO</code>: deve essere <code>mailto:</code> seguito dal tuo indirizzo email reale.' + detto;
    }
    if (s === 413) return 'Notifica troppo grande (<code>413</code>). È un errore di LifeMax: segnalalo.' + detto;
    if (s === 429) return 'Troppe richieste (<code>429</code>). Riprova tra un minuto.' + detto;
    if (s >= 500) return 'Il servizio di Apple o Google ha un problema (<code>' + esc(String(s)) + '</code>). Riprova tra qualche minuto.' + detto;
    if (j.errore) return 'Errore del server: <code>' + esc(String(j.errore)) + '</code>';
    return 'Notifica non inviata. Codice di errore: <code>' + esc(String(s || stato)) + '</code>.' + detto;
  }

  const pv = root.querySelector<HTMLButtonElement>('#prom-prova');
  if (pv) pv.addEventListener('click', function () {
    const prova = pv;
    prova.disabled = true;
    dillo('Invio in corso…');
    /* mandare il piano prima serve: se l'iscrizione è nuova, sul server non
       c'è ancora niente a cui mandare la prova */
    void P.mandaPiano(true).then(function () {
      return fetch(P.cfg().server + '/prova', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: P.idDispositivo() })
      });
    }).then(function (r) {
      return (r.json() as Promise<RispostaProva>).then(function (j) { return { r: r, j: j }; });
    }).then(function (x) {
      prova.disabled = false;
      if (x.r.ok) dillo('Notifica inviata. Se non compare entro qualche secondo, controlla le notifiche di LifeMax nelle impostazioni del telefono.', 'sync-ok');
      else if (x.r.status === 404) dillo('Promemoria non attivi su questo dispositivo. Spegnili e riaccendili.', 'sync-errore');
      else if (x.r.status === 410) dillo('Promemoria non attivi su questo dispositivo. Spegnili e riaccendili.', 'sync-errore');
      else dillo(spiegaProva(x.j, x.r.status), 'sync-errore');
    }).catch(function () {
      prova.disabled = false;
      dillo('Prova non completata: il server non risponde. Riprova più tardi.', 'sync-errore');
    });
  });
}
