/* L'OROLOGIO DEI DATI: l'ora corretta sul server, e chi è questo dispositivo. */

/* ==================================================================
   L'OROLOGIO DEI DATI
   ==================================================================
   Fra due dispositivi vince la modifica più recente, e «più recente» lo
   dice un orologio. Prima era quello del dispositivo e basta: un computer
   indietro di due minuti faceva risorgere una cosa cancellata, uno avanti
   di tre ore vinceva su modifiche fatte dopo di lui.
   Le ore che decidono la fusione passano tutte da qui, con due correzioni:
     · lo SCARTO col server: la nuvola misura di quanto l'orologio di
       questo dispositivo è avanti o indietro rispetto a quello di
       Firestore (`impostaScarto`, chiamata da nuvola.ts) e lo toglie;
     · e non si torna MAI indietro rispetto a un'ora già vista arrivare
       dagli altri: una cosa fatta qui dopo averne vista una fatta là ha
       sempre un'ora più grande. È l'idea dell'«orologio logico ibrido». */
/* OROLOGI MOLTO SBAGLIATI (verifica del 25 novembre 2026, M7). Prima lo
   scarto si misurava solo all'accesso, stava solo in memoria e oltre 400
   giorni non si applicava: un telefono avanti di tre ore aperto senza
   cloud vinceva su modifiche fatte dopo, un tablet tornato al 2001
   faceva tornare indietro rinomine e cancellazioni, un PC avanti di due
   anni buttava tutte le lapidi. Adesso:
     · lo scarto misurato si RICORDA (`lm-scarto-orologio`), e vale anche
       quando il cloud non risponde; si rimisura a ogni ritorno della rete;
     · un orologio prima del PAVIMENTO (il giorno di questa versione) è
       certamente sbagliato: finché non c'è una misura si scrive dal
       pavimento in su, e le ore che arrivano dagli altri si prendono;
     · anche l'ultima ora vista si ricorda (`lm-ultimo-istante`), così
       riaprendo non si scrive mai più indietro di prima;
     · lapidi e orologi delle chiavi scadono solo con un orologio misurato
       (`scadenzaSicura`), e contando con l'ora corretta. */
var SCARTO_KEY = 'lm-scarto-orologio';
export var ISTANTE_KEY = 'lm-ultimo-istante';
export var PAVIMENTO = Date.UTC(2026, 10, 25);
export var scartoServer = 0;
export var scartoMisurato = false;
export var ultimoIstante = 0;
export function avviaOrologio(): void {
  (function () {
    try {
      var v = JSON.parse(localStorage.getItem(SCARTO_KEY) || 'null');
      if (v && typeof v.ms === 'number' && isFinite(v.ms)) { scartoServer = v.ms; scartoMisurato = true; }
      var u = Number(localStorage.getItem(ISTANTE_KEY)) || 0;
      if (u > 0 && isFinite(u)) ultimoIstante = u;
    } catch (e) { /* senza memoria si parte da zero */ }
  })();
}
export function oraCorretta(): number {
  var t = Date.now() + scartoServer;
  return (!scartoMisurato && t < PAVIMENTO) ? PAVIMENTO : t;
}
export function adesso(): number {
  var t = oraCorretta();
  if (t <= ultimoIstante) t = ultimoIstante + 1;
  ultimoIstante = t;
  return t;
}
/* un'ora arrivata da fuori: da qui in poi non si scrive niente di più
   vecchio. Un'ora più avanti di un giorno non si prende: è un orologio
   rotto, e seguirlo vorrebbe dire rompere anche questo — tranne quando il
   rotto è questo (prima del pavimento, e non ancora misurato). */
export function osserva(t: unknown): void {
  if (typeof t !== 'number' || !isFinite(t)) return;
  var dubbio = !scartoMisurato && Date.now() + scartoServer < PAVIMENTO;
  if (!dubbio && t > oraCorretta() + 86400000) return;
  if (t > ultimoIstante) ultimoIstante = t;
}
/* sotto i cinque secondi non vale la pena correggere: è il tempo di un
   giro di rete, e la misura stessa non è più precisa di così. Nessun tetto
   di giorni: un orologio indietro di venticinque anni va corretto più di
   tutti. */
export function impostaScarto(ms: number): void {
  if (typeof ms !== 'number' || !isFinite(ms)) return;
  scartoServer = Math.abs(ms) > 5000 ? Math.round(ms) : 0;
  scartoMisurato = true;
  /* UN OROLOGIO CHE ERA AVANTI NON AVVELENA PIÙ IL DISPOSITIVO (verifica 3,
     N4). Prima l'orologio logico non si riportava mai indietro: un PC
     rimasto un momento avanti di 400 giorni scriveva, per 400 giorni, ore
     che vincevano su tutto quello che gli altri facevano DOPO. La regola
     «una modifica fatta dopo qui ha un'ora più grande» vale per i
     secondi, non per un anno: adesso, misurato l'orologio, l'orologio
     logico si riporta al più a un secondo davanti all'ora vera. Le ore
     scritte nel frattempo restano quelle che sono. */
  tetto();
  try { localStorage.setItem(SCARTO_KEY, JSON.stringify({ ms: scartoServer, quando: Date.now() + scartoServer })); } catch (e) { /* vale per questa sessione */ }
}
/* quanto l'orologio logico può stare davanti all'ora vera (misurata) */
export var ANTICIPO_MAX = 1000;
function tetto(): void {
  if (!scartoMisurato) return;
  var limite = Date.now() + scartoServer + ANTICIPO_MAX;
  if (ultimoIstante > limite) ultimoIstante = limite;
}
/* da quando in là lapidi e orologi possono scadere; null = non si sa, e
   allora non scade niente */
export function scadenzaSicura(durata: number): number | null {
  if (!scartoMisurato) return null;
  return Date.now() + scartoServer - durata;
}

/* IL NOME DI QUESTO DISPOSITIVO, lo stesso che usano il timer e i
   promemoria. Serve ai punti (`xpConti`): ognuno conta i suoi. */
var questoDispositivo = '';
export function idDispositivo(): string {
  if (questoDispositivo) return questoDispositivo;
  var v = '';
  try { v = localStorage.getItem('lm-dispositivo') || ''; } catch (e) { v = ''; }
  if (!v) {
    v = 'd' + Math.random().toString(36).slice(2, 10);
    try { localStorage.setItem('lm-dispositivo', v); } catch (e) { /* vale per questa sessione */ }
  }
  questoDispositivo = v;
  return v;
}
