/* LA PAGINA È FERMA? — si aspetta il fatto, non l'orologio.

   Le prove dicevano «aspetta 700 millesimi e guarda». Su una macchina libera erano quasi
   tutti buttati (la pagina è ferma dopo 200), su una carica potevano non bastare: la
   prova guardava troppo presto e cadeva a caso. Qui si chiede alla pagina.

   FERMA VUOL DIRE, TUTTO INSIEME:
     · nessun timer breve in sospeso. È la parte che conta: se il codice ha detto «fra 500
       millesimi faccio una cosa», la pagina non è ferma anche se sembra. Una pausa più
       corta se la sarebbe persa;
     · nessuna animazione che deve finire. Quelle infinite non contano, e nemmeno quelle
       che cominciano più tardi: il messaggio che fra sei secondi se ne va adesso è lì, e
       va guardato, non aspettato finché sparisce;
     · nessuna richiesta in corso verso il nostro sito;
     · niente che cambia nel documento da un decimo di secondo, disegnato.
   BREVE è fino a 700 millesimi, cioè quanto aspettavano le pause di prima: quello che
   allora si faceva in tempo a vedere si vede ancora. I timer lunghi (il messaggio che se
   ne va dopo sette secondi) non si aspettano: per quelli il tempo È la prova, e lì
   restano le pause vere.

   Se la pagina non si ferma mai entro il tetto, è un errore e lo dice: non si va avanti
   in silenzio a misurare una cosa che si muove. */
const BREVE = 700;

/* entra in ogni pagina prima del codice dell'app (lo mette `lancia.ts`): tiene il conto
   dei timer senza cambiarli. Una catena di timer che si richiamano (un giro che controlla
   qualcosa per sempre) conta per un secondo e mezzo, il doppio di quanto aspettavano le
   pause di prima. */
export const SPIA = `(() => {
  if (window.__ferma) return;
  const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), f = window.fetch && window.fetch.bind(window), ora = performance.now.bind(performance);
  const vivi = new Map(); let capo = null, reti = 0, mosso = ora();
  window.setTimeout = function (fn, ms, ...a) {
    if (typeof fn !== 'function') return st(fn, ms, ...a);
    /* da quando dura la catena di timer che si richiamano: oltre un secondo e mezzo è un giro che non finisce */
    const da = capo === null ? ora() : capo, id = st(function () { vivi.delete(id); const p = capo; capo = da; try { return fn.apply(this, a); } finally { capo = p; } }, ms);
    if (ora() - da <= 1500) vivi.set(id, [+ms || 0, ora() + (+ms || 0)]); return id;
  };
  window.clearTimeout = (id) => { vivi.delete(id); return ct(id); };
  if (f) window.fetch = function (x, o) { const u = String((x && x.url) || x), nostro = !/^https?:/.test(u) || u.startsWith(location.origin); if (nostro) reti++; const fine = () => { if (nostro) reti--; }; return f(x, o).then((r) => { fine(); return r; }, (e) => { fine(); throw e; }); };
  const parti = () => new MutationObserver(() => { mosso = ora(); }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  if (document.documentElement) parti(); else document.addEventListener('readystatechange', parti, { once: true });
  const brevi = () => { let n = 0; vivi.forEach((x) => { if (x[0] <= ${BREVE}) n++; }); return n; };
  window.__ferma = {
    /* quanti timer scattano entro tot, fra quelli messi per non più di cinque secondi */
    inArrivo: (entro) => { let n = 0; vivi.forEach((x) => { if (x[0] <= 5000 && x[1] - ora() < entro) n++; }); return n + reti; },
    aspetta: (tetto) => new Promise((ok, no) => {
      const da = ora(); let quieti = 0;
      const guarda = () => {
        const anim = document.getAnimations().filter((x) => { const t = x.effect && x.effect.getComputedTiming(); return x.playState === 'running' && t && isFinite(t.endTime) && t.delay - (x.currentTime || 0) <= ${BREVE}; }).length;
        const perche = document.readyState !== 'complete' ? 'non ha finito di caricare' : brevi() ? brevi() + ' timer in sospeso' : reti ? reti + ' richieste in corso' : anim ? anim + ' animazioni in corso' : ora() - mosso < 100 ? 'il documento cambia ancora' : '';
        quieti = perche ? 0 : quieti + 1;
        if (quieti >= 2) return ok(Math.round(ora() - da));
        if (ora() - da > tetto) return no(new Error('la pagina non si ferma: ' + perche));
        requestAnimationFrame(() => st(guarda, 25));
      };
      guarda();
    })
  };
})();`;

/* aspetta che la pagina sia ferma. Va portata davanti: una scheda dietro il browser non la
   disegna, e quello che non si disegna non si ferma */
export async function ferma(p, tetto = 8000): Promise<void> {
  await p.bringToFront();
  for (let giro = 0; ; giro++) {
    try { await p.waitForFunction(() => (window as any).__ferma, null, { timeout: tetto }); await p.evaluate((t) => (window as any).__ferma.aspetta(t), tetto); return; }
    /* la pagina ha cambiato indirizzo mentre si aspettava: si ricomincia su quella nuova */
    catch (e) { if (giro > 2 || !/Execution context was destroyed|navigat/i.test(String(e))) throw e; }
  }
}
/* l'app è arrivata e risponde: è quello che si aspettava dopo ogni «apri» */
export const pronta = (p) => p.waitForFunction(() => (window as any).LM && document.readyState !== 'loading');

/* APRE UNA SCHERMATA COI SUOI DATI, CARICANDO L'APP UNA VOLTA SOLA.
   Ogni scena apriva l'app, ci metteva i dati di prova e la riapriva: due avvii, e il primo
   non lo guardava nessuno. La prima volta si fa ancora così e si tiene da parte la memoria
   che ne esce; dalla seconda si rimette quella, identica, prima di aprire. `quali` è il
   nome dei dati: dati diversi, nome diverso. */
const memorie = new Map<string, Record<string, string>>();
export async function apriCon(p, base: string, via: string, quali: string, semina: () => Promise<unknown>): Promise<void> {
  const m = memorie.get(quali), dove = base.replace(/^(https?:\/\/[^/]+).*/, '$1');
  if (!m) {
    await p.goto(base); await pronta(p); await semina();
    memorie.set(quali, await p.evaluate(() => ({ ...localStorage })));
    await p.evaluate((v) => { location.hash = '#/' + v; }, via); await p.reload();
  } else {
    await p.goto(dove + '/pagina-vuota');
    await p.evaluate((f) => { localStorage.clear(); for (const k in f) localStorage.setItem(k, f[k]); }, m);
    await p.goto(base + '#/' + via);
  }
  await ferma(p);
}
