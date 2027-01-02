/* ============================================================
   IL WORKER «lifemax»: il sito come prima, più /api/calendari/ e le
   pagine dell'accesso con Google (/__/auth/*, vedi `accessoFirebase`).

   Il sito resta quello che era: i file statici della radice, serviti da
   Cloudflare con le regole di `_headers` e il ritorno a index.html per gli
   indirizzi che non esistono. Questo codice NON li tocca: in wrangler.jsonc
   `run_worker_first` gli passa SOLO gli indirizzi che cominciano con
   /api/, e tutto il resto va dritto ai file come prima.

   Le strade (tutte rispondono JSON, mai con un permesso dentro):
     GET  /api/calendari/stato                quali calendari il server sa
                                              gestire (senza segreti: nessuno)
     POST /api/calendari/<p>/inizia           comincia il collegamento: torna
                                              l'indirizzo di /vai
     GET  /api/calendari/<p>/vai              lascia il biscotto del «legame» col
                                              browser e manda da Google o Microsoft
     GET  /api/calendari/<p>/ritorno          dove Google e Microsoft rimandano
                                              dopo il «sì»; si torna all'app
     POST /api/calendari/cambi                lo specchio: cosa è cambiato
     POST /api/calendari/scrivi               le modifiche da riportare là
     POST /api/calendari/<p>/calendari        l'elenco dei calendari
     POST /api/calendari/<p>/evento           un evento solo, letto adesso
     POST /api/calendari/<p>/scollega         ritira il permesso e cancella tutto
     POST /api/calendari/project/ponte         lo scambio col second brain
     POST /api/calendari/project/posso         questo account può collegarlo?
   <p> è `google` o `microsoft`; `project` (il second brain, con Project ID)
   usa le stesse porte per collegarsi e scollegarsi.

   CHI CHIEDE. Ogni POST porta nel corpo il «gettone» di Firebase dell'utente
   (`gettone`), controllato da identita.ts. Nel corpo e non in
   un'intestazione per una ragione pratica: così la richiesta è «semplice»
   (text/plain) e il browser non deve fare la domanda preliminare (CORS
   preflight) — che una richiesta `keepalive`, quella che parte mentre
   chiudi l'app, non sempre può fare.

   DA DOVE. Il CORS dice sì solo a https://lifemax.theproject.world e a
   https://raffaele-ando.github.io. Il gettone resta comunque la vera porta.
   ============================================================ */
import type { Collegabile, Config, Corpo, Env } from './tipi.ts';
import { Sentinella } from './sentinella.ts';
import type { Chi } from './identita.ts';
import { chiE } from './identita.ts';
import { APP, config, attivo, COLLEGABILI, puoPonte } from './config.ts';

export { Sentinella };

function cors(cfg: Config, req: Request): Record<string, string> {
  const o = req.headers.get('Origin') || '';
  const h: Record<string, string> = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (o && cfg.origini.indexOf(o) >= 0) {
    h['Access-Control-Allow-Origin'] = o;
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type';
    h['Access-Control-Max-Age'] = '600';
  }
  return h;
}
function json(cfg: Config, req: Request, o: unknown, stato?: number): Response {
  return new Response(JSON.stringify(o), { status: stato || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors(cfg, req)) });
}

function aggiungi(url: string, campi: Record<string, string>): string {
  const u = new URL(url);
  Object.keys(campi).forEach(function (k) { u.searchParams.set(k, campi[k]); });
  if (!u.hash) u.hash = '#/profilo';
  return u.toString();
}

/* una pagina di due righe per quando il ritorno non porta da nessuna parte */
function pagina(cfg: Config, testo: string): Response {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>LifeMax</title>' +
    '<p style="font:16px system-ui;margin:2em">' + testo + ' <a href="' + cfg.ritorni[0] + '#/profilo">Torna a LifeMax</a></p>',
  { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* il nome del biscotto del legame porta un pezzo dello `state`: due
   collegamenti iniziati insieme (due schede) hanno due biscotti, e il
   secondo non cancella il primo (verifica 2, m5) */
function segno(stato: string): string { return String(stato || '').split('.').pop()!.replace(/[^A-Za-z0-9_-]/g, '').slice(-12); }
function biscotto(req: Request, p: string): string {
  const m = new RegExp('(?:^|;\\s*)lmcal_' + p + '=([^;]*)').exec(req.headers.get('Cookie') || '');
  return m ? m[1] : '';
}

/* quello che la sentinella risponde: i campi che il Worker legge qui */
interface Risposta { errore?: string; ritorno?: string; esito?: string; conferma?: string; url?: string; legame?: string; h?: string[]; servizio?: Servizio }
type Servizio = Partial<Record<Collegabile, boolean>>;

async function alDO(env: Env, id: DurableObjectId, az: string, uid: string, corpo: Partial<Corpo> | Record<string, unknown>): Promise<{ stato: number; j: Risposta }> {
  const stub = env.SENTINELLA!.get(id);
  const h: Record<string, string> = {};
  if (uid) h['x-lm-uid'] = uid;
  const r = await stub.fetch(new Request('https://sentinella.interno/' + az, { method: 'POST', headers: h, body: JSON.stringify(corpo || {}) }));
  let j: Risposta = {};
  try { j = await r.json() as Risposta; } catch { j = { errore: 'altro' }; }
  return { stato: r.status, j: j };
}

async function api(req: Request, env: Env): Promise<Response> {
  const cfg = config(env);
  const u = new URL(req.url);
  const via = u.pathname.replace(/^\/api\/calendari\/?/, '').split('/').filter(Boolean);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(cfg, req) });
  if (!/^\/api\/calendari(\/|$)/.test(u.pathname)) return json(cfg, req, { errore: 'non c’è' }, 404);

  const servizio: Servizio = {};
  COLLEGABILI.forEach(function (p) { servizio[p] = attivo(cfg, env, p); });

  if (via[0] === 'stato' && req.method === 'GET') return json(cfg, req, { servizio: servizio });

  /* il ritorno da Google o Microsoft: chi arriva qui non ha il gettone,
     ha lo `state`. Lo `state` dice a quale sentinella chiedere, e quella
     sentinella lo riconosce solo se l'ha emesso lei, da meno di dieci
     minuti, e non l'ha già usato. */
  if (via.length === 2 && via[1] === 'ritorno' && req.method === 'GET') {
    const p = via[0] as Collegabile;
    if (COLLEGABILI.indexOf(p) < 0 || !env.SENTINELLA) return pagina(cfg, 'Questo collegamento non è valido.');
    const stato = u.searchParams.get('state') || '';
    const h = stato.split('.')[0] || '';
    let id: DurableObjectId;
    try { id = env.SENTINELLA.idFromString(h); } catch { return pagina(cfg, 'Questo collegamento non è valido o è scaduto.'); }
    const r = await alDO(env, id, 'ritorno', '', { p: p, stato: stato, codice: u.searchParams.get('code') || '', errore: u.searchParams.get('error') || '', legame: biscotto(req, p + '_' + segno(stato)) || biscotto(req, p) });
    const dove = (r.j && r.j.ritorno) || cfg.ritorni[0];
    /* all'app il segreto arriva nell'indirizzo: il biscotto resterebbe nel browser (config.ts, `APP`) */
    const alSuo = dove === APP && r.j && r.j.conferma ? { ok: r.j.conferma } : undefined;
    const testa = new Headers({ Location: aggiungi(dove, Object.assign({ lmcal: p, esito: (r.j && r.j.esito) || 'errore' }, alSuo)), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    testa.append('Set-Cookie', 'lmcal_' + p + '_' + segno(stato) + '=; Path=/api/calendari/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
    /* il segreto della conferma resta in QUESTO browser, e da qui non esce:
       l'app lo manda indietro (da sola, è un biscotto) insieme al suo
       gettone, e solo allora il permesso diventa suo (vedi `conferma` in
       sentinella.ts) */
    if (r.j && r.j.conferma && !alSuo) testa.append('Set-Cookie', 'lmcal_ok_' + p + '=' + r.j.conferma + '; Path=/api/calendari/; Max-Age=600; HttpOnly; Secure; SameSite=Lax');
    return new Response(null, { status: 302, headers: testa });
  }

  /* il passaggio dal nostro indirizzo prima di Google o Microsoft: lascia il
     biscotto del legame e manda avanti (vedi `vai` in sentinella.ts) */
  if (via.length === 2 && via[1] === 'vai' && req.method === 'GET') {
    const p = via[0] as Collegabile;
    if (COLLEGABILI.indexOf(p) < 0 || !env.SENTINELLA) return pagina(cfg, 'Questo collegamento non è valido.');
    const stato = u.searchParams.get('s') || '';
    let id: DurableObjectId;
    try { id = env.SENTINELLA.idFromString(stato.split('.')[0] || ''); } catch { return pagina(cfg, 'Questo collegamento non è valido o è scaduto.'); }
    const r = await alDO(env, id, 'vai', '', { p: p, stato: stato });
    if (!r.j || !r.j.url) return pagina(cfg, 'Questo collegamento è scaduto o è già stato usato: ricomincia da LifeMax.');
    return new Response(null, { status: 302, headers: { Location: r.j.url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
      'Set-Cookie': 'lmcal_' + p + '_' + segno(stato) + '=' + r.j.legame + '; Path=/api/calendari/; Max-Age=600; HttpOnly; Secure; SameSite=Lax' } });
  }

  if (req.method !== 'POST') return json(cfg, req, { errore: 'metodo' }, 405);
  if (!env.SENTINELLA) return json(cfg, req, { errore: 'non-configurato', servizio: servizio }, 503);

  let corpo: Partial<Corpo> & { gettone?: unknown };
  try { corpo = JSON.parse(await req.text()) as typeof corpo; } catch { return json(cfg, req, { errore: 'corpo' }, 400); }
  if (!corpo || typeof corpo !== 'object') return json(cfg, req, { errore: 'corpo' }, 400);
  let chi: Chi | null;
  try { chi = await chiE(corpo.gettone, cfg.progetto, cfg.chiaviFirebase); }
  catch { return json(cfg, req, { errore: 'rete' }, 503); }
  if (!chi) return json(cfg, req, { errore: 'gettone' }, 401);
  const uid = chi.uid;
  delete corpo.gettone;
  /* da qui si sa chi è: agli altri il second brain non si offre nemmeno */
  servizio.project = servizio.project && puoPonte(env, chi.email);
  if (via.length === 2 && via[0] === 'project' && via[1] === 'posso') return json(cfg, req, { posso: servizio.project });

  const id = env.SENTINELLA.idFromName(uid);
  let az = '';
  if (via.length === 1 && (via[0] === 'cambi' || via[0] === 'scrivi')) az = via[0];
  else if (via.length === 2 && COLLEGABILI.indexOf(via[0] as Collegabile) >= 0 && ['inizia', 'conferma', 'calendari', 'evento', 'scollega'].indexOf(via[1]) >= 0) {
    az = via[1]; corpo.p = via[0] as Collegabile;
    /* il biscotto della conferma lo legge solo il Worker: chi chiama non
       può metterlo nel corpo al posto suo */
    if (az === 'conferma') {
      /* dall'app il segreto arriva nel corpo, e vale solo se è nato per lei: uno nato per il
         sito non comincia con `app_`, e messo qui non conta */
      const daApp = (corpo as { ok?: unknown }).ok;
      corpo.biscotto = biscotto(req, 'ok_' + via[0]) || (typeof daApp === 'string' && /^[0-9a-f]+\.app_/.test(daApp) ? daApp : '');
    }
    if (az !== 'scollega' && !servizio[via[0] as Collegabile]) return json(cfg, req, { errore: 'non-configurato', servizio: servizio }, 409);
  }
  /* il ponte col second brain: vale solo per lui */
  if (via.length === 2 && via[0] === 'project' && via[1] === 'ponte' && servizio.project) az = 'ponte';
  if (via[0] === 'project' && (az === 'calendari' || az === 'evento')) az = '';
  if (!az) return json(cfg, req, { errore: 'non c’è' }, 404);
  const r = await alDO(env, id, az, uid, corpo);
  if (r.j && typeof r.j === 'object') r.j.servizio = servizio;
  const risp = json(cfg, req, r.j, r.stato);
  if (az === 'conferma') risp.headers.append('Set-Cookie', 'lmcal_ok_' + corpo.p + '=; Path=/api/calendari/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
  return risp;
}

/* L'ACCESSO CON GOOGLE SERVITO DA QUI (/__/auth/* e /__/firebase/*).
   Su iPhone, quando il popup di Google è bloccato, l'accesso passa da un
   redirect: Google rimanda a una pagina di Firebase (`/__/auth/handler`) che
   deve stare sullo STESSO indirizzo del sito, se no Safari — che tiene
   separati i dati dei siti diversi — può perdere l'accesso per strada. Qui
   quelle pagine si prendono dal progetto Firebase e si servono da
   lifemax.theproject.world, così com'erano: il Worker NON guarda e NON
   tocca niente di quello che passa, e non scrive niente su Firestore.
   Basta a far funzionare la strada; a USARLA si passa cambiando una riga in
   src/nuvola/nuvola.ts (`ACCESSO_DAL_DOMINIO`), dopo i passi a mano su
   Google Cloud e Firebase scritti in docs/revisioni/cloud/RAPPORTO.md. */
const FIREBASE_AUTH = 'https://lifemax-9dc63.firebaseapp.com';
export async function accessoFirebase(req: Request): Promise<Response> {
  const u = new URL(req.url);
  const verso = FIREBASE_AUTH + u.pathname + u.search;
  const h = new Headers(req.headers);
  h.delete('host');
  /* i biscotti e le credenziali di lifemax.theproject.world non sono di
     Firebase: non escono (verifica 2, m4). Oggi i biscotti di LifeMax stanno
     solo su /api/calendari/, ma uno futuro su «/» uscirebbe verso Google. */
  h.delete('cookie');
  h.delete('authorization');
  const metodo = req.method || 'GET';
  const r = await fetch(verso, {
    method: metodo, headers: h, redirect: 'manual',
    body: (metodo === 'GET' || metodo === 'HEAD') ? undefined : await req.arrayBuffer()
  });
  /* la risposta torna com'è, tranne due intestazioni che parlerebbero per
     tutto il nostro dominio: i biscotti di Firebase (non tornerebbero
     comunque: vedi sopra) e l'HSTS «includeSubDomains; preload» di Google */
  const out = new Headers(r.headers);
  out.delete('set-cookie');
  out.delete('strict-transport-security');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: out });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const u = new URL(req.url);
    if (u.pathname.indexOf('/__/auth/') === 0 || u.pathname.indexOf('/__/firebase/') === 0) {
      try { return await accessoFirebase(req); }
      catch { return new Response('Accesso momentaneamente non raggiungibile', { status: 502 }); }
    }
    if (u.pathname === '/api' || u.pathname.indexOf('/api/') === 0) {
      try { return await api(req, env); }
      catch { return json(config(env), req, { errore: 'altro' }, 500); }
    }
    /* tutto il resto è il sito: lo serve Cloudflare dai file, come sempre */
    if (env.ASSETS) return env.ASSETS.fetch(req);
    return new Response('Not found', { status: 404 });
  },

  /* LA RISERVA. Ogni sentinella si sveglia da sé ogni dieci minuti; questo
     controlla una volta all'ora che nessuna sveglia sia andata persa. */
  async scheduled(_ev: unknown, env: Env, ctx?: ExecutionContext): Promise<void> {
    if (!env.SENTINELLA) return;
    const lavoro = (async function () {
      const el = await alDO(env, env.SENTINELLA!.idFromName('__elenco'), 'elenco/lista', '', {});
      const tutte = (el.j && el.j.h) || [];
      /* quaranta per ora, A ROTAZIONE (verifica 2, m2): prima erano sempre
         le prime quaranta, e dalla quarantunesima in poi una sveglia persa
         restava persa */
      const quante = Math.min(40, tutte.length);
      const da = tutte.length ? (Math.floor(Date.now() / 3600000) * 40) % tutte.length : 0;
      const turno: string[] = [];
      for (let i = 0; i < quante; i++) turno.push(tutte[(da + i) % tutte.length]);
      for (const h of turno) {
        try { await alDO(env, env.SENTINELLA!.idFromString(h), 'sveglia', '', {}); } catch { /* la prossima volta */ }
      }
    })();
    if (ctx && ctx.waitUntil) ctx.waitUntil(lavoro); else await lavoro;
  }
};
