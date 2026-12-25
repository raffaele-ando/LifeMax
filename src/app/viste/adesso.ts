/* ADESSO: qual è la prossima cosa, a che punto è, e che cosa fanno i suoi tasti.
   La disegna schermi/adesso/. */
import type { NomeSegno } from '../../grafica/icone';
import { LM } from '../../dati/dati';
import type { CosaAdesso, VoceAdesso } from '../../dati/dati';
import { flyXp } from '../../gesti/animazioni';
import { render } from '../app';
import { toast } from '../messaggi';
import { festeggia } from '../suoni';
import { fmtMin } from '../tempo';
import { minOf } from './giornata';
import { fermaTimer, minutiDiQuesta, timerDiQuesta } from './timer';

/* "fuocoScelto": quando decidi di fare un'altra cosa invece di quella suggerita,
   resta quella finché non la finisci o torni al piano. */
export let fuocoScelto: string | null = null;
export let ultimoFuocoKey = '';
/* le altre cose di oggi, aperte (solo nella forma «scheda») */
export let altreAperte = false;

export function scegliFuoco(id: string | null): void { fuocoScelto = id; altreAperte = false; render(); }
export function mostraAltre(): void { altreAperte = !altreAperte; render(); }
/* chi aveva scelto questa come «la cosa di adesso» non ce l'ha più */
export function scordaFuoco(id: string): void { if (fuocoScelto === id) fuocoScelto = null; }

export function cosaAdesso(): CosaAdesso {
  /* la scelta a mano può essere un'abitudine come un'attività */
  const pin = fuocoScelto ? LM.vociDiAdesso(LM.todayKey()).find((a) => a.id === fuocoScelto) : null;
  if (!pin) fuocoScelto = null;
  const a: CosaAdesso = pin ? { azione: pin, stato: 'scelta', min: pin.ora ? minOf(pin.ora) : null, fine: null } : LM.azioneAdesso();
  ultimoFuocoKey = pin ? 'pin:' + pin.id : (a.azione ? a.azione.id : '') + '|' + a.stato;
  return a;
}

/* un orario da solo non dice quanto manca o quanto è passato, e «era alle 15» con
   cinque minuti o cinque ore di ritardo sono due situazioni diverse */
function distanza(q: number, prima: string, dopo: string): string {
  if (q <= 0 || q > 12 * 60) return '';
  const ore = Math.round(q / 60);
  return ', ' + prima + (q < 60 ? q + ' minuti' : ore === 1 ? 'un’ora' : ore + ' ore') + dopo;
}

/* DUE DOMANDE, DUE CANALI: quando (è per adesso, è passata, è più tardi, non ha
   un'ora) e che cos'è (un'abitudine che torna, o una cosa di oggi).
   IL TEMPO È UNA BARRA, e ha una forma per ogni caso, così si guarda e non si
   legge:
     · in corso       piena fino a dove siamo;
     · in ritardo     piena tutta, colore d'avviso;
     · più tardi      binario vuoto: il blocco c'è ma non è cominciato;
     · a un'ora, senza durata   un segno solo: è un istante;
     · quando vuoi    binario tratteggiato: nessun confine. */
export interface StatoScena { parola: string; dett: string; cls: string; barra: string; quota: number; ico: NomeSegno | null }
export function statoScena(a: CosaAdesso, q: VoceAdesso): StatoScena {
  const ora = LM.oraDelGiorno(), da = a.min ?? 0, fine = a.fine ?? 0;
  switch (a.stato) {
    case 'scelta': return { parola: 'Scelta da te', dett: a.min != null ? 'In programma alle ' + fmtMin(da) : 'Quando vuoi', cls: 'ora', barra: 'scelta', quota: 1, ico: 'target' };
    case 'corso': return { parola: 'Adesso', dett: fmtMin(da) + ' → ' + fmtMin(fine) + ' · restano ' + Math.max(0, fine - ora) + ' min', cls: 'ora', barra: 'corso', ico: 'target',
      quota: Math.max(0.02, Math.min(1, (ora - da) / Math.max(1, fine - da))) };
    case 'ritardo': return { parola: 'In ritardo', dett: 'Prevista alle ' + fmtMin(da) + distanza(ora - fine, '', ' fa'), cls: 'ritardo', barra: 'ritardo', quota: 1, ico: 'avviso' };
    case 'programmata': return { parola: 'Più tardi', dett: 'Alle ' + fmtMin(da) + (q.durata ? ' · ' + q.durata + ' min' : '') + distanza(da - ora, 'tra ', ''), cls: 'dopo', barra: q.durata ? 'dopo' : 'punto', quota: 0, ico: 'clock' };
    default: return q.mit ? { parola: 'La più importante', dett: 'da fare prima delle altre', cls: 'mit', barra: 'libera', quota: 0, ico: 'star' }
      : { parola: 'Quando vuoi', dett: 'Nessun orario', cls: 'libera', barra: 'libera', quota: 0, ico: null };
  }
}

export function fattoAdesso(q: VoceAdesso, tasto: HTMLElement): void {
  if (timerDiQuesta(q.id)) fermaTimer(true);
  const ab = q.tipo === 'abitudine', xp = ab ? LM.completaAbitudine(q.id) : LM.completaAzione(q.id), r = tasto.getBoundingClientRect();
  flyXp(r.left + r.width / 2, r.top, xp);
  /* i coriandoli per QUALUNQUE cosa finita: il momento in cui la ricompensa conta
     è questo, non un contatore da un'altra parte */
  festeggia('pieno', r.left + r.width / 2, r.top + r.height / 2);
  toast(ab ? 'Abitudine completata.' : q.mit ? 'Hai completato l’attività più importante di oggi.' : 'Attività completata.', xp, ab ? 'refresh' : q.mit ? 'star' : 'check');
  render();
}
/* un'abitudine non si rimanda a domani: domani c'è già. Si salta oggi, e la serie
   lo sa. */
export function nonAdesso(q: VoceAdesso): void {
  const minuti = minutiDiQuesta(q.id), ab = q.tipo === 'abitudine';
  scordaFuoco(q.id);
  if (ab) LM.saltaGiornoAbitudine(q.id); else LM.rimandaAzione(q.id);
  toast((ab ? 'Abitudine saltata per oggi.' : 'Attività rimandata.') + minuti, 0, ab ? 'salta' : 'rimanda');
  render();
}
