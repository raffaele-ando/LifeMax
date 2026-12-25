/* IL PRIMO AVVIO: se è aperto, aprirlo, chiuderlo. Lo disegna
   schermi/Benvenuto.tsx. */
import { perId } from '../nodi';
import { disegnaPezzo } from '../iscrizioni';

let aperto = false;
export function benvenutoAperto(): boolean { return aperto; }
export function apriBenvenuto(): void { if (aperto) return; aperto = true; disegnaPezzo('benvenuto', perId('onboarding-root')); }
export function chiudiBenvenuto(): void { if (!aperto) return; aperto = false; disegnaPezzo('benvenuto', perId('onboarding-root')); }
