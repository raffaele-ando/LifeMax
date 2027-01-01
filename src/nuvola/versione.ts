/* L'APP NUOVA, E QUANDO RICARICARE LA PAGINA senza portare via niente a chi la usa. */
import { ev, log } from './attrezzi';
import { currentUser, sporco } from './nuvola';

function staiScrivendo(): boolean {
  const a = document.activeElement as HTMLElement | null;
  return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable);
}
/* ricaricare adesso porta via qualcosa? `nascosta`: la pagina è in secondo
   piano, e la ricarica non la vede nessuno (il fuoco su un campo vuoto, lì,
   non conta) */
export function ricaricareSicuro(nascosta?: boolean): boolean {
  if (!nascosta && (document.hidden || staiScrivendo())) return false;
  const visibile = function (el: Element): boolean { return el.getClientRects().length > 0 || !!nascosta; };
  /* nascosto può essere chi lo contiene: il foglio dei pannelli è sempre nella pagina, e guardando
     solo lui sembrava sempre aperto — in secondo piano non ci si ricaricava mai */
  const sopra = document.querySelectorAll('.sheet-overlay, .overlay, .avviso-ovl, [role="dialog"], [role="alertdialog"], dialog[open]');
  for (let i = 0; i < sopra.length; i++) { const el = sopra[i]; if (el && !el.closest('[hidden]') && visibile(el)) return false; }
  const campi = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea, input:not([type]), input[type="text"], input[type="search"], input[type="number"], input[type="time"], input[type="date"], input[type="url"], input[type="email"]');
  for (let i = 0; i < campi.length; i++) {
    const c = campi[i];
    if (c && c.value !== c.defaultValue && c.value !== '') return false;
  }
  if ((document.querySelector('[contenteditable="true"]') as HTMLElement | null)?.textContent) return false;
  return true;
}
/* LA RICARICA CHE NON SI VEDE (sync silenziosa). Una versione nuova
   dell'app, l'SDK del cloud tornato raggiungibile: prima lo diceva una
   striscia con «Ricarica», e toccava a te. Adesso la pagina si ricarica da
   sola nel momento in cui non la stai guardando — l'app va in secondo
   piano — se non porta via niente (`ricaricareSicuro`) e se il cloud ha già
   tutto quello che c'era da mandare. Se non si può, si riprova al prossimo
   secondo piano; e intanto, comunque, la prossima apertura prende la
   versione nuova da sé. */
let ricaricaDovuta: { perche: string; prima?: (() => void) | undefined } | null = null;
export function ricaricaQuandoNonGuardi(perche: string, prima?: () => void): void {
  if (!ricaricaDovuta) { log('info', 'ricarico la pagina appena non la stai guardando', perche); ev('sw.update', { motivo: perche }); }
  ricaricaDovuta = { perche: perche, prima: prima };
}

/* C'È UNA VERSIONE NUOVA. Due casi, e si trattano diversi.
   · QUELLA CHE SI PUÒ PRENDERE CON CALMA (il server ha un pacco nuovo,
     `guardaVersione`): niente striscia. La pagina si ricarica da sola
     quando non la guardi (vedi `ricaricaQuandoNonGuardi`), e comunque la
     prossima apertura è già quella nuova. Prima compariva una striscia con
     «Ricarica» a ogni rilascio: per chi tiene l'app aperta, quasi ogni giorno.
   · QUELLA OBBLIGATORIA (il cloud dice che questa versione non può più
     scrivere, `versioneMinima`): se il server ha già la versione nuova e
     ricaricare adesso non porta via niente, ci si ricarica subito, una volta
     sola; se no la striscia resta — è l'unico caso in cui il cloud si ferma
     davvero finché non fai qualcosa. */
export const TESTO_VERSIONE = 'Nuova versione di LifeMax. Ricarica la pagina per continuare a salvare nel cloud. Le modifiche sono salvate su questo dispositivo.';
const RICARICA_VERSIONE = 'lm-ricarica-per-versione';
let versioneObbligatoria = false;
export function versioneNuova(): void {
  if (versioneObbligatoria) return;
  versioneObbligatoria = true;
  void paccoSulServer().then(function (nuovo) {
    let gia = '';
    try { gia = sessionStorage.getItem(RICARICA_VERSIONE) || ''; } catch { /* niente */ }
    if (nuovo && gia !== nuovo && ricaricareSicuro()) {
      try { sessionStorage.setItem(RICARICA_VERSIONE, nuovo); } catch { /* niente */ }
      log('info', 'versione obbligatoria: il server ce l’ha, ricarico adesso', nuovo);
      location.reload();
      return;
    }
    if (nuovo) ricaricaQuandoNonGuardi('versione obbligatoria ' + nuovo);
    strisciaVersione();
  });
}
function strisciaVersione(): void {
  if (!document.body) { document.addEventListener('DOMContentLoaded', strisciaVersione); return; }
  if (document.getElementById('lm-versione-nuova')) return;
  const d = document.createElement('div');
  d.id = 'lm-versione-nuova';
  d.setAttribute('role', 'alert');
  d.style.cssText = 'position:fixed;left:12px;right:12px;top:max(10px,env(safe-area-inset-top));z-index:9998;display:flex;gap:12px;align-items:center;' +
    'background:var(--superficie-1,Canvas);color:var(--testo-1,CanvasText);border:1px solid var(--bordo,ButtonBorder);border-radius:var(--r-2,12px);padding:8px 12px;' +
    'font:400 15px/1.45 system-ui,sans-serif;box-shadow:var(--e3);max-width:560px;margin:0 auto';
  const s = document.createElement('span');
  s.style.flex = '1';
  s.textContent = TESTO_VERSIONE;
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Ricarica';
  b.style.cssText = 'font:600 15px system-ui,sans-serif;min-height:44px;padding:8px 16px;border-radius:var(--r-2,12px);border:0;background:var(--accento-pieno,ButtonFace);color:var(--accento-ink,ButtonText);cursor:pointer';
  b.addEventListener('click', function () { location.reload(); });
  d.appendChild(s); d.appendChild(b);
  document.body.appendChild(d);
}
/* il pacco che nomina index.html sul server, se è diverso da quello di
   questa pagina ('' se è lo stesso, o se non si sa) */
function paccoSulServer(): Promise<string> {
  const mio = document.querySelector('script[src*="pacco/index-"]') as HTMLScriptElement | null;
  if (!mio || !navigator.onLine) return Promise.resolve('');
  const nome = (mio.getAttribute('src') || '').replace(/^.*pacco\//, '');
  return fetch('index.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
    const m = /pacco\/(index-[\w-]+\.js)/.exec(h || '');
    return m && m[1] && m[1] !== nome ? m[1] : '';
  }).catch(function () { return ''; });
}
/* e per le schede aperte da giorni: ogni tanto (tornando sull'app, al
   massimo ogni dieci minuti) si chiede index.html al server e si guarda se
   nomina lo stesso pacco di questa pagina. Se no, è uscita una versione
   nuova: la si prende quando non guardi. */
let versioneGuardata = 0;
export function guardaVersione(): void {
  if (!navigator.onLine || Date.now() - versioneGuardata < 10 * 60000) return;
  versioneGuardata = Date.now();
  void paccoSulServer().then(function (nuovo) {
    if (nuovo) ricaricaQuandoNonGuardi('sul server c’è una versione nuova dell’app: ' + nuovo);
  });
}
export function avviaVersione(): void {
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden || !ricaricaDovuta) return;
    /* un attimo: nel frattempo parte quello che manca (vedi il secondo piano
       più sotto, che manda le modifiche) */
    setTimeout(function () {
      const r = ricaricaDovuta;
      if (!r || !document.hidden || (currentUser && sporco) || !ricaricareSicuro(true)) return;
      log('info', 'ricarico la pagina mentre non la guardi', r.perche);
      try { if (r.prima) r.prima(); } catch { /* niente */ }
      location.reload();
    }, 1500);
  });
  setInterval(function () { if (!document.hidden) guardaVersione(); }, 30 * 60000);
}
