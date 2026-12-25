/* I DATI DI IERI SI APRONO OGGI, E QUELLI DI OGGI NON FANNO DANNI IERI.

   In prove/comune/versioni/ ci sono i dati (finti) scritti da cinque versioni
   vere dell'app, prese dalla storia di git già costruite: tutta la memoria del
   browser, con dentro un backup, e il file di «Esporta dati». Non si
   rigenerano mai: sono le fotografie di com'erano.

     1  la versione di adesso, aperta sulla memoria lasciata da ognuna
     2  il backup fatto da quella versione, ripristinato con questa
     3  il file esportato da quella versione, importato in questa
     4  il file di questa versione, importato nell'app di ognuna di quelle
        (serve la storia di git: senza, lo dice e passa oltre)

   Il confronto è cosa per cosa, non a numeri: ogni riga, ogni giorno di voti,
   minuti, riflessioni e abitudini, il profilo e i nomi delle aree.

   node prove/dati/versioni.ts   (CHROMIUM=/percorso/di/chrome se serve) */
import lancia from '../comune/lancia.ts';
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { execFileSync } from 'child_process';
import { RAMO, SERVITO } from '../comune/dove.ts';
const DOVE = path.join(import.meta.dirname, '..', 'comune', 'versioni');
const TIPI = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let guai = 0;
const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (d ? '  → ' + String(d).slice(0, 400) : '')); };
const servi = (radice) => new Promise((si) => {
  const s = http.createServer((q, r) => {
    const f = path.join(radice, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end('x'); return; } r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  }).listen(0, () => si(s));
});
/* quello che una persona ci ha messo, in righe confrontabili */
function censimento(s) {
  const out = [], riga = (...x) => out.push(x.join(' | '));
  (s.azioni || []).forEach((a) => riga('attività', a.testo, a.data, !!a.done));
  (s.abitudini || []).forEach((h) => riga('abitudine', h.testo, Object.keys(h.fatti || {}).filter((g) => h.fatti[g]).sort().join(',')));
  (s.backlog || []).forEach((b) => riga('da fare', b.testo, (b.steps || []).map((x) => x.testo).join(',')));
  (s.inbox || []).forEach((n) => riga('nota', n.testo));
  (s.lezioni || []).forEach((l) => riga('scoperta', l.testo, l.verso, l.forza));
  (s.checkins || []).forEach((c) => riga('check-in', c.data, c.energia, c.focus, c.umore, c.contesto));
  (s.registro || []).forEach((r) => riga('diario', r.ts, r.testo));
  ['valutazioni', 'minuti'].forEach((k) => Object.keys(s[k] || {}).forEach((g) => Object.keys(s[k][g]).sort().forEach((a) => riga(k, g, a, s[k][g][a]))));
  Object.keys(s.reviewSera || {}).forEach((g) => riga('sera', g, s.reviewSera[g].vittoria, s.reviewSera[g].blocco));
  Object.keys(s.pianoMattina || {}).forEach((g) => riga('mattina', g, s.pianoMattina[g].intenzione));
  (s.aree || []).forEach((a) => riga('area', a.id, a.nome));
  riga('profilo', s.profilo.nome, s.profilo.visione, s.profilo.modo); riga('punti', s.xp);
  return out;
}
const mancano = (prima, dopo) => { const c = new Set(dopo); return prima.filter((x) => !c.has(x)); };

(async () => {
  const b = await lancia();
  const oggi: any = await servi(SERVITO), errori = [];
  const apri = async (srv, giorno, memoria?: any) => {
    const x = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Rome', locale: 'it-IT', serviceWorkers: 'block' }), p = await x.newPage();
    p.on('pageerror', (e) => errori.push(giorno + ': ' + e.message));
    await p.clock.setFixedTime(new Date(giorno + 'T18:00:00+01:00'));
    const url = 'http://localhost:' + srv.address().port + '/';
    if (memoria) { await p.addInitScript((m) => { if (!sessionStorage.getItem('messo')) { sessionStorage.setItem('messo', '1'); localStorage.clear(); Object.keys(m).forEach((k) => localStorage.setItem(k, m[k])); } }, memoria); }
    await p.goto(url); await p.waitForFunction(() => window.LM && LM.load()); await p.waitForTimeout(300);
    return { p, chiudi: () => x.close(), stato: () => p.evaluate(() => JSON.parse(JSON.stringify(LM.load()))) };
  };
  const nomi = fs.readdirSync(DOVE).filter((f) => f.endsWith('.json.gz')).sort();
  ok('ci sono le fotografie delle versioni di prima', nomi.length >= 5, nomi.length);
  let fileNuovo = '', deveEsserci = [];
  for (const n of nomi) {
    const F = JSON.parse(String(zlib.gunzipSync(fs.readFileSync(path.join(DOVE, n))))), com = JSON.parse(F.file), prima = censimento(com.stato || com);
    console.log('\n' + F.giorno + ' (' + F.versione + '), ' + prima.length + ' cose');
    const A = await apri(oggi, F.giorno, F.memoria);
    let m = mancano(prima, censimento(await A.stato()));
    ok('1 aperta con la versione di adesso, c’è tutto', !m.length, m.slice(0, 3).join(' · '));
    await A.p.reload(); await A.p.waitForFunction(() => window.LM && LM.load());
    m = mancano(prima, censimento(await A.stato())); ok('1 …e anche dopo un riavvio', !m.length, m.slice(0, 3).join(' · '));
    /* tutto sparito per sbaglio, e il backup di allora */
    const rip = await A.p.evaluate(() => {
      const l = LM.listBackups(), s = LM.load();
      ['azioni', 'abitudini', 'backlog', 'lezioni', 'checkins'].forEach((k) => { s[k] = []; }); s.valutazioni = {}; s.reviewSera = {}; s.minuti = {}; s.profilo.nome = 'Altro'; LM.save();
      const vuoto = LM.load().azioni.length;
      return { quanti: l.length, vuoto, fatto: l.length ? LM.restoreBackup(l[l.length - 1].ts) : null };
    });
    m = mancano(prima.filter((x) => !/^(diario|punti)/.test(x)), censimento(await A.stato()));
    ok('2 il suo backup si ripristina, e torna tutto', rip.quanti > 0 && rip.vuoto === 0 && rip.fatto !== false && !m.length, JSON.stringify(rip) + ' ' + m.slice(0, 3).join(' · '));
    if (n === nomi[nomi.length - 1]) { fileNuovo = await A.p.evaluate(() => LM.exportJson()); deveEsserci = prima.filter((x) => !/^(diario|punti)/.test(x)); }
    await A.chiudi();
    /* si importa OGGI, non allora: un orologio di prima del 25 novembre 2026
       l'app lo tratta da sbagliato, e la prova guarderebbe un giorno che non
       può più capitare. Un minuto dopo l'apertura, perché con l'orologio fermo
       i due stati nascerebbero nello stesso istante. */
    const B = await apri(oggi, '2026-12-25');
    await B.p.clock.setFixedTime(new Date('2026-12-25T18:01:00+01:00'));
    const imp = await B.p.evaluate((t) => { const r = LM.importJson(t); return { ok: r.ok, err: r.err }; }, F.file);
    m = mancano(prima.filter((x) => !/^punti/.test(x)), censimento(await B.stato()));
    ok('3 il suo file si importa su un dispositivo nuovo, e c’è tutto', imp.ok && !m.length, JSON.stringify(imp) + ' ' + m.slice(0, 3).join(' · '));
    await B.chiudi();
  }
  console.log('\nIL FILE DI ADESSO, NELLE VERSIONI DI PRIMA');
  for (const n of nomi) {
    const F = JSON.parse(String(zlib.gunzipSync(fs.readFileSync(path.join(DOVE, n))))), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-versione-'));
    try {
      const tar = execFileSync('git', ['archive', F.versione, 'index.html', 'pacco'], { cwd: RAMO, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
      execFileSync('tar', ['-x', '-C', dir], { input: tar });
    } catch (e) { console.log('  ·   4 ' + F.giorno + ': la storia di git qui non c’è, non guardata'); fs.rmSync(dir, { recursive: true, force: true }); continue; }
    const srv: any = await servi(dir), C = await apri(srv, '2026-12-24');
    await C.p.clock.setFixedTime(new Date('2026-12-24T18:01:00+01:00'));
    const imp = await C.p.evaluate((t) => { const r = LM.importJson(t); return { ok: r.ok, err: r.err }; }, fileNuovo);
    /* la versione del 24 novembre non sapeva unire i nomi delle aree: è un
       limite suo, e non si può più correggere */
    const m = mancano(deveEsserci.filter((x) => !(F.giorno < '2026-11-25' && /^area/.test(x))), censimento(await C.stato()));
    ok('4 ' + F.giorno + ': il file di adesso si apre anche lì, e c’è tutto', imp.ok && !m.length, JSON.stringify(imp) + ' ' + m.slice(0, 3).join(' · '));
    await C.chiudi(); srv.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
  ok('nessun errore in pagina', !errori.length, errori.slice(0, 3).join(' · '));
  await b.close(); oggi.close();
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  process.exit(guai ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
