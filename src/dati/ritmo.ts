/* IL RITMO: sonno, pasti, promemoria, e com'è andata la giornata. */
import { presa } from '../tipi/presa';
import { ora } from '../tipi/stato';
import type {
  Chiedi, Giorno, Ora, Pasto, PatchChiedi, Promemoria, RegistroGiorno, Ritmo,
  VocePromemoria
} from '../tipi/stato';
import { mettiSoloSegno } from './annulla';
import { fmtShort, parseKey, todayKey } from './date';
import { registra } from './diario';
import { eMappa } from './fusione';
import { CHIEDI_DEFAULT, RITMO_DEFAULT, load, save, uid } from './stato';
import type { OpzAzione } from './tipi';
import { premiaXp } from './xp';

/* ---------- i promemoria ----------
   Le scelte stanno QUI e non in localStorage perché sono tue, non del
   dispositivo: cambiando telefono, o accedendo con Google, gli orari e gli
   interruttori si portano dietro insieme a tutto il resto. E finiscono
   nell'esportazione, così un backup contiene anche com'era configurato.

   `server` e `chiave` sono l'indirizzo del postino e la sua chiave
   pubblica: si scrivono da Impostazioni, senza toccare il codice. La
   privata non passa mai da qui — sta su Cloudflare e basta. */
/* dichiarato `Promemoria` e non lasciato indovinare: e' la forma che il
   pannello, `normalizza` e il modulo dei promemoria si passano fra loro, e
   scritta a mano `voci.abitudini` non aveva l'`ora` facoltativa — quindi
   chi la leggeva per nome non compilava */
export var PROMEMORIA_DEFAULT: Promemoria = {
  server: '', chiave: '',
  fissa: false,
  voci: {
    mattina:   { on: true, ora: ora('08:30') },
    checkin:   { on: true, ora: ora('13:00') },
    mit:       { on: true, ora: ora('16:30') },
    sera:      { on: true, ora: ora('21:30') },
    /* le abitudini non hanno un'ora qui: ognuna ha la sua */
    abitudini: { on: true }
  },
  /* la fascia in cui non arriva niente. Non è un dettaglio: un promemoria
     alle due di notte non si legge, sveglia, e insegna a spegnere tutto. */
  silenzio: { on: true, da: ora('23:00'), a: ora('07:00') }
};
export var ORA_VALIDA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

/* torna sempre una configurazione: se non c'è la mette la riga di sopra.
   `presa` dice al compilatore quello che dice quella riga — senza, chi
   legge `promemoria().voci.mattina` deve controllare il niente a ogni
   chiamata per un caso che non esiste. */
export function promemoria(): Promemoria {
  var s = load();
  if (!s.profilo.promemoria) s.profilo.promemoria = JSON.parse(JSON.stringify(PROMEMORIA_DEFAULT)) as Promemoria;
  return presa(s.profilo.promemoria);
}

/* Una toppa per volta, e ogni pezzo controllato: questi valori arrivano da
   due campi di testo, e un orario scritto male qui vorrebbe dire un
   promemoria che non parte mai senza che nessuno capisca perché. */
export function impostaPromemoria(patch: Record<string, unknown>) {
  var c = promemoria() as Promemoria;
  if (patch['server'] != null) c.server = String(patch['server']).trim().replace(/\/+$/, '');
  if (patch['chiave'] != null) c.chiave = String(patch['chiave']).trim();
  if (patch['fissa'] != null) c.fissa = !!patch['fissa'];
  var vociPatch = eMappa(patch['voci']) ? patch['voci'] as Record<string, unknown> : null;
  if (vociPatch) {
    var mie = c.voci as unknown as Record<string, VocePromemoria | undefined>;
    var vociPatch2 = vociPatch;
    Object.keys(vociPatch2).forEach(function (k) {
      var mia = mie[k];
      if (!mia) return;                             /* niente voci inventate */
      var v = eMappa(vociPatch2[k]) ? vociPatch2[k] as Record<string, unknown> : null;
      if (!v) return;
      if (v['on'] != null) mia.on = !!v['on'];
      var oraNuova = v['ora'];
      if (oraNuova != null && ORA_VALIDA.test(String(oraNuova)) && mia.ora != null) mia.ora = oraNuova as Ora;
    });
  }
  var sil = eMappa(patch['silenzio']) ? patch['silenzio'] as Record<string, unknown> : null;
  if (sil) {
    if (sil['on'] != null) c.silenzio.on = !!sil['on'];
    if (ORA_VALIDA.test(String(sil['da'] || ''))) c.silenzio.da = sil['da'] as Ora;
    if (ORA_VALIDA.test(String(sil['a'] || ''))) c.silenzio.a = sil['a'] as Ora;
  }
  registra('impostazioni', 'Cambiate le impostazioni dei promemoria', false);
  save();
  return c;
}

/* ---------- ritmo della giornata e preferenza di visualizzazione ---------- */

/* ritmo di BASE (vale per i giorni senza un registro loro) */
/* Una toppa: uno dei due gruppi, uno dei suoi campi. Chi chiama ne cambia
   un pezzo per volta — l'interruttore, o un'ora — e non deve riscrivere
   tutto il resto per farlo. */
export function impostaChiedi(patch: PatchChiedi) {
  var s = load();
  if (!s.profilo.chiedi) s.profilo.chiedi = JSON.parse(JSON.stringify(CHIEDI_DEFAULT));
  var tutte = s.profilo.chiedi as unknown as Record<string, { on: boolean; da: Ora; a?: Ora } | undefined>;
  (['notte', 'giorno'] as const).forEach(function (q) {
    const p = patch[q];
    if (!p) return;
    var c = tutte[q] || (tutte[q] = JSON.parse(JSON.stringify(CHIEDI_DEFAULT[q])));
    if (!c) return;
    if (typeof p.on === 'boolean') c.on = p.on;
    if (p.da) c.da = p.da;
    /* `a` — «non dopo le» — ce l'ha solo la domanda della notte: quella
       del giorno è una volta sola, a fine giornata. */
    if ('a' in p && p.a) c.a = p.a;
  });
  registra('impostazioni', 'Cambiati gli orari delle domande su sonno e pasti', false);
  save();
}
/* una COPIA, non l'originale: chi la riceve la tiene in mano e ci scrive
   dentro (il pannello del ritmo lo fa), e scrivere nell'oggetto vivo dei
   dati vorrebbe dire cambiarli senza passare da `save` */
export function chiediQuando(): Chiedi {
  var c = load().profilo.chiedi || CHIEDI_DEFAULT;
  return JSON.parse(JSON.stringify(c)) as Chiedi;
}

export function impostaRitmo(patch: Partial<Ritmo>) {
  var s = load();
  if (!s.profilo.ritmo) s.profilo.ritmo = JSON.parse(JSON.stringify(RITMO_DEFAULT));
  if (patch.sveglia != null) s.profilo.ritmo.sveglia = patch.sveglia;
  if (patch.sonno != null) s.profilo.ritmo.sonno = patch.sonno;
  if (Array.isArray(patch.pasti)) s.profilo.ritmo.pasti = patch.pasti;
  registra('impostazioni', 'Aggiornati gli orari abituali di sonno e pasti', false);
  save();
}
/* sonno e pasti EFFETTIVI di un giorno: il registro del giorno se c'è,
   altrimenti il ritmo di base. */
export function ritmoDi(k: Giorno) {
  var s = load();
  var base = s.profilo.ritmo || RITMO_DEFAULT;
  var g = (s.ritmoGiorno && s.ritmoGiorno[k]) || {};
  return {
    sveglia: g.sveglia || base.sveglia,
    sonno: g.sonno || base.sonno,
    /* Il sonno/sveglia registrato per un giorno è il RESOCONTO della notte
       appena passata (a che ora sono andato a letto e mi sono svegliato).
       La fine della giornata sul grafico, invece, è la routine pianificata:
       "stanotte" non è ancora successo, quindi segue il ritmo di base. */
    sonnoRoutine: base.sonno,
    svegliaRoutine: base.sveglia,
    pasti: Array.isArray(g.pasti) ? g.pasti : base.pasti,
    /* il segno del check-in proposto (sync silenziosa) non è un registro di
       sonno o pasti: un giorno che ha solo quello resta sul ritmo di base */
    dalRegistro: Object.keys(g).some(function (c) { return c !== 'chiestoCheckin'; })
  };
}
/* registra sonno/pasti per un singolo giorno (registro). patch può avere
   sveglia, sonno, pasti. */
export function setRitmoGiorno(k: Giorno, patch: Partial<RegistroGiorno>) {
  var s = load();
  if (!s.ritmoGiorno) s.ritmoGiorno = {};
  var cur = s.ritmoGiorno[k];
  if (!cur) { var b = ritmoDi(k); cur = { sveglia: b.sveglia, sonno: b.sonno, pasti: JSON.parse(JSON.stringify(b.pasti)) } as RegistroGiorno; }
  if (patch.sveglia != null) cur.sveglia = patch.sveglia;
  if (patch.sonno != null) cur.sonno = patch.sonno;
  if (Array.isArray(patch.pasti)) cur.pasti = patch.pasti;
  s.ritmoGiorno[k] = cur;
  registra('giornata', 'Registrati sonno e pasti del ' + fmtShort(k), false);
  save();
}
/* rimuove il registro di un giorno: torna al ritmo di base */
export function azzeraRitmoGiorno(k: Giorno) {
  var s = load();
  if (s.ritmoGiorno && s.ritmoGiorno[k]) { delete s.ritmoGiorno[k]; registra('giornata', 'Sonno e pasti del ' + fmtShort(k) + ' riportati agli orari abituali', false); save(); }
}
/* minuti di sonno di un giorno (a letto → sveglia, attraversa la mezzanotte) */
export function minutiSonno(k: Giorno) {
  var r = ritmoDi(k);
  function m(hhmm: string | null | undefined) { var p = String(hhmm).split(':'); return (+(p[0] || 0)) * 60 + (+(p[1] || 0)); }
  var a = m(r.sonno), b = m(r.sveglia);
  var dur = b - a; if (dur <= 0) dur += 1440;
  return dur;
}


/* ---------- il resoconto della giornata: notte, pasti, e quello che hai
     fatto senza scriverlo ----------

   Tre cose che l'app non può sapere da sola e che senza di lei si perdono:
   a che ora hai dormito, se hai mangiato, e le cose che hai fatto senza
   avere voglia di aprire l'app per scriverle. Si chiedono UNA volta al
   giorno, nel momento in cui la risposta esiste — la notte al mattino, i
   pasti e il resto la sera — e si può sempre dire «non adesso».

   LA PRECISIONE È UN DATO, non un dettaglio. «Mi sono svegliato alle 7:30»
   detto da chi ha guardato la sveglia e da chi tira a indovinare sono due
   numeri diversi con lo stesso aspetto: mescolarli avvelena qualunque media
   si calcoli dopo. E chi tiene alla precisione, se non può dire «più o
   meno», preferisce non rispondere: l'abbiamo già visto con le righe di
   «cosa funziona». Quindi ogni orario porta con sé come è stato dato. */

export var PRECISIONE = {
  preciso: { eti: 'preciso', breve: '' },
  circa: { eti: 'approssimativo', breve: 'circa ' }
};
function precisioneValida(x: unknown): 'preciso' | 'circa' { return x === 'preciso' ? 'preciso' : 'circa'; }

/* l'ultima volta che ti ho visto, e la segna adesso. Torna il valore di
   PRIMA: è quello che serve per capire se in mezzo c'è stata una notte. */
export function segnaVisto() {
  var s = load();
  var prima = s.visto || 0;
  /* Non si scrive a ogni ritorno sulla scheda: chi passa da un'app all'altra
     lo farebbe cento volte in un'ora, e ogni volta è un salvataggio e un
     giro di sincronizzazione. Sotto i cinque minuti non è nemmeno
     un'assenza. */
  if (Date.now() - prima < 5 * 60 * 1000) return prima;
  s.visto = Date.now();
  save();
  return prima;
}

/* IL RESOCONTO DELLA NOTTE. `prec` vale per tutti e due gli orari: sono
   stati dati insieme, nello stesso momento e con la stessa faccia. */
export function registraNotte(k: Giorno, dati: Record<string, unknown>) {
  var s = load();
  k = k || todayKey();
  var patch: Partial<RegistroGiorno> = {};
  if (dati['sonno']) patch.sonno = dati['sonno'] as Ora;
  if (dati['sveglia']) patch.sveglia = dati['sveglia'] as Ora;
  if (Object.keys(patch).length) setRitmoGiorno(k, patch);
  var g = s.ritmoGiorno[k] || (s.ritmoGiorno[k] = {});
  g.prec = precisioneValida(dati['prec']);
  g.chiestoNotte = true;
  if (dati['sonno'] || dati['sveglia']) {
    var m = minutiSonno(k);
    registra('giornata', 'Notte registrata: a letto ' + (patch.sonno || g.sonno) +
      ', sveglia ' + (patch.sveglia || g.sveglia) +
      (m ? ' (' + Math.floor(m / 60) + 'h ' + (m % 60 ? (m % 60) + 'm' : '').trim() + ')' : '') +
      (g.prec === 'circa' ? ' (orario approssimativo)' : ''), false);
  }
  save();
}

/* UN PASTO DEL GIORNO. `fatto: false` non è un buco: è un'informazione, e
   nel grafico della giornata quel pasto si vede saltato. */
export function registraPasto(k: Giorno, id: string, dati: Record<string, unknown>) {
  load();
  k = k || todayKey();
  var base = ritmoDi(k);
  var pasti = JSON.parse(JSON.stringify(base.pasti || [])) as Pasto[];
  var pas = pasti.find(function (x) { return x.id === id; });
  if (!pas) return null;
  if (dati['ora']) pas.ora = dati['ora'] as Ora;
  pas.fatto = dati['fatto'] !== false;
  pas.prec = precisioneValida(dati['prec']);
  setRitmoGiorno(k, { pasti: pasti });
  registra('giornata', pas.fatto
    ? pas.nome + (dati['ora'] ? ' alle ' + pas.ora : '') + (pas.prec === 'circa' ? ' (orario approssimativo)' : '')
    : pas.nome + ': saltato', false);
  save();
  return pas;
}

/* «l'ho chiesto e mi hai detto non adesso»: non si richiede oggi, e la
   domanda resta dove sta di casa (nei rituali) per chi la vuole */
export function segnaChiesto(k: Giorno, quale: string) {
  var s = load();
  k = k || todayKey();
  if (!s.ritmoGiorno) s.ritmoGiorno = {};
  var g = s.ritmoGiorno[k] || (s.ritmoGiorno[k] = {});
  if (quale === 'notte') g.chiestoNotte = true;
  else if (quale === 'checkin') g.chiestoCheckin = true;
  else g.chiestoGiorno = true;
  mettiSoloSegno(true);
  try { save(); } finally { mettiSoloSegno(false); }
}
export function giaChiesto(k: Giorno, quale: string) {
  var g = load().ritmoGiorno[k || todayKey()] || {};
  return !!g[quale === 'notte' ? 'chiestoNotte' : quale === 'checkin' ? 'chiestoCheckin' : 'chiestoGiorno'];
}

/* I PASTI DI CUI SI PUÒ ANCORA PARLARE: quelli la cui ora è passata. Alle
   nove del mattino non si chiede se hai cenato. */
/* `oraOra` sono MINUTI dalla mezzanotte, non un 'HH:MM': gli avevo messo
   `Ora` per il nome, e il confronto con `+ 30` qui sotto non ha piu' avuto
   senso. Nessuno la passa: il ripiego e' l'ora di adesso. */
export function oraDelGiorno() {
  var d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
export function minutiDaOra(hhmm: string | null | undefined) {
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? (+(m[1] || 0)) * 60 + (+(m[2] || 0)) : 0;
}

/* UNA COSA FATTA E SCRITTA DOPO. Non è un'azione da fare che poi si spunta:
   nasce già fatta, e il diario lo dice — se dicesse «aggiunta» e poi
   «completata» racconterebbe due gesti dove ce n'è stato uno.
   Gli XP sono quelli di un'azione qualunque: il lavoro l'hai fatto, che tu
   l'abbia scritto prima o dopo non cambia niente. */
export function registraFatta(testo: string, areaId: string | null, opts?: OpzAzione) {
  var s = load();
  opts = opts || {};
  var data = opts.data || todayKey();
  var a = {
    id: uid(),
    areaId: areaId || 'altro',
    testo: String(testo || '').trim(),
    ifThen: '', mit: false,
    done: true,
    data: data,
    doneAt: data === todayKey() ? Date.now() : (parseKey(data).getTime() + 12 * 3600000),
    creata: Date.now(),
    ora: opts.ora || null,
    durata: opts.durata || null,
    passoDi: null,
    /* scritta dopo: serve a saperlo guardando i dati, e a non contarla come
       una cosa pianificata quando si guarda se il piano del mattino ha
       funzionato */
    dopo: true
  };
  if (!a.testo) return null;
  s.azioni.push(a);
  var punti = premiaXp('azione', data);
  registra('azione', 'Completata oggi, registrata dopo: «' + a.testo + '»' +
    (a.ora ? ' (' + a.ora + ')' : '') + ' (+' + punti + ' punti)', true);
  save();
  return a;
}
