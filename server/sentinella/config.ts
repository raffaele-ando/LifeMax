/* ============================================================
   COSA SERVE ALLA SENTINELLA PER PARTIRE, e da dove lo prende.

   I SEGRETI stanno nel pannello di Cloudflare (Worker «lifemax» →
   Impostazioni → Variabili e segreti), mai nel repository:
     GOOGLE_CLIENT_SECRET     il segreto del client OAuth di Google
     MICROSOFT_CLIENT_SECRET  il segreto dell'app Microsoft
     CHIAVE_CALENDARI         la chiave che cifra i permessi (32 byte base64)
   Le istruzioni passo per passo: src/calendari/LEGGIMI.md.

   SENZA SEGRETI NON SI ROMPE NIENTE. Il servizio di quel calendario
   risponde «non configurato», e l'app continua come prima: il permesso
   nel browser, come ha sempre fatto. Ogni fornitore parte da sé: con solo
   il segreto di Google, Google va dal server e Outlook resta nel browser.

   Gli ID dei client NON sono segreti (finiscono comunque nell'indirizzo
   della pagina di Google): stanno qui e in src/calendari/config.ts. Le
   altre voci si possono cambiare dall'ambiente solo per le prove.
   ============================================================ */
import { GOOGLE_ID, MICROSOFT_ID } from './fornitori.ts';
import type { Collegabile, Config, Env, Provenienza } from './tipi.ts';
import { chiaveValida } from './cifra.ts';

export const ORIGINI = ['https://lifemax.theproject.world', 'https://raffaele-ando.github.io'];
export const RITORNI = ['https://lifemax.theproject.world/', 'https://raffaele-ando.github.io/LifeMax/'];
/* L'APP ANDROID (nativa/). Google e Microsoft si aprono nel browser del telefono, e da lì si torna
   all'app con un indirizzo suo. Il segreto della conferma non può stare in un biscotto, che resterebbe
   nel browser: viaggia nell'indirizzo, e si riconosce da `app_` (vedi `ritorno` in sentinella.ts). */
export const APP = 'lifemax://calendari/';

export function config(env: Env | undefined): Config {
  const e: Env = env || {};
  const lista = function (v: string | undefined, d: string[]): string[] { return v ? String(v).split(',').map(function (x) { return x.trim(); }).filter(Boolean) : d; };
  return {
    base: (e.INDIRIZZO || 'https://lifemax.theproject.world').replace(/\/$/, ''),
    progetto: e.FIREBASE_PROGETTO || 'lifemax-9dc63',
    chiaviFirebase: e.CHIAVI_FIREBASE || '',
    chiave: e.CHIAVE_CALENDARI || '',
    origini: lista(e.ORIGINI, ORIGINI),
    ritorni: lista(e.RITORNI, RITORNI).concat(APP),
    google: { id: e.GOOGLE_CLIENT_ID || GOOGLE_ID, segreto: e.GOOGLE_CLIENT_SECRET || '' },
    microsoft: { id: e.MICROSOFT_CLIENT_ID || MICROSOFT_ID, segreto: e.MICROSOFT_CLIENT_SECRET || '' },
    /* il second brain: si entra con Project ID, e il permesso vale solo per
       quell'indirizzo (`risorsa`) */
    project: { id: e.PROJECT_ID_CLIENT || '', segreto: e.PROJECT_ID_SEGRETO || '',
      base: (e.PROJECT_ID_URL || 'https://id.theproject.world').replace(/\/$/, ''), risorsa: e.SECOND_BRAIN_URL || 'https://brain.theproject.world' }
  };
}

/* il servizio di un fornitore c'è se ci sono: il posto dove tenere i dati
   (il Durable Object), la chiave per cifrarli, e il segreto di quel
   fornitore */
export function attivo(cfg: Config, env: Env | undefined, p: Collegabile): boolean {
  if (p === 'project' && !(env && env.SECOND_BRAIN && env.PONTE_PER)) return false;
  return !!(env && env.SENTINELLA) && chiaveValida(cfg.chiave) && !!cfg[p] && !!cfg[p].id && !!cfg[p].segreto;
}

export function redirect(cfg: Config, p: Collegabile): string { return cfg.base + '/api/calendari/' + p + '/ritorno'; }

export const PROVENIENZE: Provenienza[] = ['google', 'microsoft'];
/* tutto quello che si collega con questo percorso: i calendari, e il second
   brain — che calendario non è, e quindi non entra in PROVENIENZE */
export const COLLEGABILI = (PROVENIENZE as Collegabile[]).concat('project');
/* il second brain è di una persona: il collegamento c'è solo per le email
   scritte in PONTE_PER (separate da virgole). Vuoto = per nessuno. */
export function puoPonte(env: Env | undefined, email: string): boolean {
  return !!email && String((env && env.PONTE_PER) || '').toLowerCase().split(',').some(function (x) { return x.trim() === email; });
}
