/* LE SCOPERTE: che cosa funziona e che cosa no. */
import { presa } from '../tipi/presa';
import type { Lezione, Verso } from '../tipi/stato';
import { registra } from './diario';
import { load, save, uid } from './stato';

/* ---------- quello che funziona per te, senza esperimento ----------
   Fra «mi sono accorto di una cosa su di me» e «ho fatto un esperimento
   N-of-1 di quattro settimane» non c'era niente, e l'esperimento è troppo
   per il novantacinque per cento di quello che uno capisce di sé. Qui una
   riga di testo, un verso e COME FAI A SAPERLO: la stessa onestà che la
   pagina della scienza usa per gli studi (alta / media / euristica),
   applicata a te.

   La forza non è un giudizio su di te, è un'etichetta su quella riga: serve
   a chi vuole essere preciso per dire «questa l'ho vista una volta» senza
   dover scegliere fra tacere e affermare. */

interface ForzaLezione { id: string; eti: string; breve: string; peso: number }
export var FORZE_LEZIONE: ForzaLezione[] = [
  { id: 'notato',   eti: 'notato una volta',   breve: 'una volta',   peso: 1 },
  { id: 'ripetuto', eti: 'notato più volte', breve: 'più volte',  peso: 2 },
  { id: 'misurato', eti: 'misurato',           breve: 'misurato',    peso: 3 }
];
/* `id` puo mancare: la chiamano anche con quello che arriva da un campo.
   Il ripiego e' la prima forza, e `presa` dice perche' quell'indice c'e'. */
export function forzaLezione(id?: string): ForzaLezione {
  return FORZE_LEZIONE.find(function (f) { return f.id === id; }) || presa(FORZE_LEZIONE[0]);
}
function nomeArea(id: string) {
  var a = load().aree.find(function (x) { return x.id === id; });
  return a ? a.nome : id;
}
/* la riga di diario, con il segno del verso: due categorie e non una, così
   nel diario si vede da lontano se è una cosa che funziona o una che no */
function registraLezione(l: Lezione, testo: string) {
  registra(l.verso === 'no' ? 'lezione-no' : 'lezione-si', testo, false);
}
export function aggiungiLezione(testo: string, verso: Verso, opts?: { forza?: string; areaId?: string | null; espId?: string | null }) {
  var s = load();
  opts = opts || {};
  var l = {
    id: uid(),
    testo: String(testo || '').trim(),
    verso: (verso === 'no' ? 'no' : 'si') as Verso,
    forza: forzaLezione(opts.forza).id,
    areaId: opts.areaId || null,
    espId: opts.espId || null,
    creata: Date.now(),
    aggiornata: Date.now()
  };
  if (!l.testo) return null;
  s.lezioni.unshift(l);
  if (!(opts as { interna?: boolean }).interna) {
    registraLezione(l, 'Scoperta · ' + (l.verso === 'si' ? 'funziona' : 'non funziona') + ': «' + l.testo + '»');
  }
  save();
  return l;
}
export function trovaLezione(id: string) {
  return load().lezioni.find(function (x) { return x.id === id; }) || null;
}
export function modificaLezione(id: string, campi: Partial<Lezione>) {
  load();
  var l = trovaLezione(id);
  if (!l) return null;
  var prima = { testo: l.testo, verso: l.verso, forza: l.forza, areaId: l.areaId };
  if (campi.testo !== undefined) l.testo = String(campi.testo).trim() || l.testo;
  if (campi.verso !== undefined) l.verso = campi.verso === 'no' ? 'no' : 'si';
  if (campi.forza !== undefined) l.forza = forzaLezione(campi.forza).id;
  if (campi.areaId !== undefined) l.areaId = campi.areaId || null;
  if (campi.espId !== undefined) l.espId = campi.espId || null;
  l.aggiornata = Date.now();
  /* si racconta solo quello che è cambiato davvero: «rinominata» su una
     riga in cui è cambiata l'area sarebbe una riga di diario che mente */
  if (!(campi as { interna?: boolean }).interna) {
    if (prima.verso !== l.verso) {
      registraLezione(l, 'Spostata: «' + l.testo + '» adesso è fra quelle che ' +
        (l.verso === 'si' ? 'funzionano' : 'non funzionano'));
    } else if (prima.testo !== l.testo) {
      registraLezione(l, 'Modificata una scoperta → «' + l.testo + '»');
    } else if (prima.forza !== l.forza) {
      registraLezione(l, '«' + l.testo + '» · ' + forzaLezione(l.forza).eti);
    } else if (prima.areaId !== l.areaId) {
      registraLezione(l, 'Area di «' + l.testo + '» → ' + (l.areaId ? nomeArea(l.areaId) : 'nessuna'));
    }
  }
  save();
  return l;
}
export function giraLezione(id: string) {
  var l = trovaLezione(id);
  if (!l) return null;
  return modificaLezione(id, { verso: l.verso === 'si' ? 'no' : 'si' });
}
export function rimuoviLezione(id: string) {
  var s = load();
  var i = s.lezioni.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  var l = presa(s.lezioni[i]);
  s.lezioni.splice(i, 1);
  registraLezione(l, 'Eliminata dalle Scoperte: «' + l.testo + '»');
  save();
}
/* ordinate per quanto sono solide, poi per quanto sono recenti: in cima
   quello che sai davvero, e a pari forza quello di cui ti sei accorto ora */
export function lezioni(verso?: Verso) {
  var s = load();
  return s.lezioni
    .filter(function (l) { return !verso || l.verso === verso; })
    .slice()
    .sort(function (a, b) {
      var d = forzaLezione(b.forza).peso - forzaLezione(a.forza).peso;
      return d !== 0 ? d : (b.aggiornata || b.creata) - (a.aggiornata || a.creata);
    });
}
