/* I PROMEMORIA: aprirli, e dire in una parola come stanno. */
import { LM_PROMEMORIA as P } from '../../promemoria/promemoria';
import { apriFoglio } from '../iscrizioni';

export type StatoProm = 'non disponibili' | 'da installare' | 'bloccati' | 'accesi' | 'spenti';
export function statoPromemoria(): StatoProm {
  const st = P.stato();
  if (st === 'niente') return 'non disponibili';
  if (P.serveInstallare()) return 'da installare';
  return st === 'denied' ? 'bloccati' : st === 'granted' ? 'accesi' : 'spenti';
}
export function apriPromemoria(): void {
  apriFoglio('Promemoria', 'promemoria', {}, false, { nome: 'Promemoria', apri: apriPromemoria });
}
