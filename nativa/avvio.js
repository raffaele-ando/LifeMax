/* L'APP DEL SITO, com'è: main.tsx monta la pagina, il proiettore la disegna. In JavaScript perché i
   tipi di ../src li controlla già il sito, con le regole sue. */
import '../src/main';
import { avviso } from '../src/app/messaggi';
globalThis.__pagina.LM_AVVISO = avviso;
import { LM_PROMEMORIA as P } from '../src/promemoria/promemoria';
/* i promemoria li programma il telefono: il server c'è sempre, ed è lui (piattaforma/notifiche.ts) */
if (globalThis.__pagina.navigator.serviceWorker) { P.CONFIG.server = 'https://telefono'; P.CONFIG.chiave = 'AA'; setTimeout(() => { void P.mandaPiano(true); }, 1500); }
