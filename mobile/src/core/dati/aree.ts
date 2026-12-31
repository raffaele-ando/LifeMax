/* LE AREE: quelle di partenza, rinominarle, aggiungerle, rimuoverle. */
import { presa } from '../tipi/presa';
import type { Area, Slot } from '../tipi/stato';
import { registra } from './diario';
import { load, save, uid } from './stato';

/* ---------- aree di vita (ordine fisso ⇒ slot colore fisso) ---------- */
/* Lo slot colore segue l'entità, mai il rango: la mappatura non cambia
   se un'area viene filtrata o riordinata in una vista. */

export var AREE_DEFAULT: Area[] = [
  { id: 'studio',       nome: 'Studio e università', icona: 'book',      slot: 1, sistema: 'Pianifica lo studio la sera prima' },
  { id: 'salute',       nome: 'Salute e sport',      icona: 'heart',     slot: 2, sistema: 'Fai allenamento o una camminata prima delle 10:00' },
  { id: 'relazioni',    nome: 'Relazioni', icona: 'users',     slot: 3, sistema: 'Dedica tempo a una persona ogni giorno' },
  { id: 'finanze',      nome: 'Finanze',             icona: 'wallet',    slot: 4, sistema: 'Controlla le spese ogni domenica sera' },
  { id: 'associazioni', nome: 'Associazioni',        icona: 'landmark',  slot: 5, sistema: 'Riserva un momento fisso ogni settimana' },
  { id: 'founder',      nome: 'Progetti personali',    icona: 'rocket',    slot: 6, sistema: 'Lavora al progetto nella prima ora del mattino' },
  { id: 'lavoro',       nome: 'Lavoro',              icona: 'briefcase', slot: 7, sistema: 'A fine giornata scrivi le attività di domani' },
  { id: 'altro',        nome: 'Altro',icona: 'lightbulb', slot: 8, sistema: 'Prova qualcosa di nuovo ogni settimana' }
];

/* IL COLORE DI UN'AREA È UN NOME, NON UN VALORE.
   Qui c'era la tavolozza scritta a mano — slot → [chiaro, scuro] — e
   `coloreArea()` sceglieva fra i due guardando il tema IN QUEL MOMENTO.
   Due difetti venivano da lì: chi la chiamava senza passare da qui
   (l'onboarding prendeva sempre il valore chiaro, anche al buio) e chi
   aveva già disegnato restava del tema vecchio finché non ridisegnava.
   Adesso restituisce `var(--area-N)`, e i valori per chiaro e scuro
   stanno in token.css con tutti gli altri colori: il browser sceglie da
   sé, sempre.
   I colori sono quelli del sistema «Kubo» (Studio non è più blu, perché
   il blu è il tasto; Salute non è più verde, perché il verde è «fatto»).
   NON sono distinguibili fra loro da chi ha una carenza cromatica — in
   deuteranopia Salute, Finanze e Altro si avvicinano — e non devono
   esserlo: un'area non si dice mai col colore da solo, c'è sempre il suo
   segno e il suo nome (SC 1.4.1).

   I DATI SALVATI NON CAMBIANO. Un'area salvata porta il suo `slot`, mai un
   colore: il colore si ricava dallo slot a ogni disegno. Per questo il
   nuovo sistema arriva a tutti — anche alle aree rinominate o aggiunte a
   mano, che tengono nome, icona e slot — senza nessuna migrazione dello
   stato, e un dispositivo col codice vecchio che si sincronizza con uno
   nuovo non riceve niente da tradurre. */
export function coloreArea(area: Area): string {
  var slot = area && area.slot >= 1 && area.slot <= 8 ? area.slot : 8;
  return 'var(--area-' + slot + ')';
}

/* ---------- gestione aree (personalizzabili) ---------- */

export function rinominaArea(id: string, nome: string) {
  var s = load();
  var a = s.aree.find(function (x) { return x.id === id; });
  if (a && nome.trim()) { registra('area', 'Area rinominata «' + a.nome + '» → «' + nome.trim() + '»', false); a.nome = nome.trim(); save(); }
}
export function toggleArea(id: string, attiva: boolean) {
  var s = load();
  var i = s.areeAttive.indexOf(id);
  if (attiva && i < 0) s.areeAttive.push(id);
  if (!attiva && i >= 0) s.areeAttive.splice(i, 1);
  if (!s.areeAttive.length) s.areeAttive.push(id); // almeno una attiva
  var a = s.aree.find(function (x) { return x.id === id; });
  registra('area', (attiva ? 'Attivata' : 'Disattivata') + ' l’area «' + (a ? a.nome : id) + '»', false);
  save();
}
export function aggiungiArea(nome: string, icona: string, slot?: Slot) {
  var s = load();
  var id = 'a' + uid();
  var usati = s.aree.map(function (a) { return a.slot; });
  var scelto: Slot = slot || 1;
  if (!slot) {
    for (var n = 1 as Slot; n <= 8; n = (n + 1) as Slot) {
      if (usati.indexOf(n) < 0) { scelto = n; break; }
      scelto = (((s.aree.length) % 8) + 1) as Slot;
    }
  }
  s.aree.push({ id: id, nome: nome.trim() || 'Nuova area', icona: icona || 'lightbulb', slot: scelto, sistema: '' });
  s.areeAttive.push(id);
  registra('area', 'Nuova area: «' + (nome.trim() || 'Nuova area') + '»', true);
  save();
  return id;
}
export function rimuoviArea(id: string) {
  var s = load();
  if (s.aree.length <= 1) return;
  var rimossa = s.aree.find(function (a) { return a.id === id; });
  registra('area', 'Eliminata l’area «' + (rimossa ? rimossa.nome : id) + '» (le sue attività passano ad Altro)', true);
  s.aree = s.aree.filter(function (a) { return a.id !== id; });
  var i = s.areeAttive.indexOf(id); if (i >= 0) s.areeAttive.splice(i, 1);
  /* le azioni/backlog di quell'area passano a "altro" se esiste, così
     nessun elemento resta orfano e invisibile */
  var fallback = s.aree.find(function (a) { return a.id === 'altro'; });
  var fid = fallback ? fallback.id : presa(s.aree[0]).id;
  s.azioni.forEach(function (a) { if (a.areaId === id) a.areaId = fid; });
  s.backlog.forEach(function (b) { if (b.areaId === id) b.areaId = fid; });
  save();
}
