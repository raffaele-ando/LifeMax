/* TUTTE LE PROVE, IN UN COMANDO SOLO.

   Le prove erano ventotto e il modo di lanciarle tutte non stava nel ramo:
   `npm run prove` ne girava quattro, le altre ventiquattro bisognava sapere
   che c'erano e chiamarle a mano. Una prova che nessuno lancia è una prova
   che non esiste — e il giorno che ne cade una in silenzio non se ne accorge
   nessuno.

   Si lancia con:
     node prove/tutte.ts              tutte, più d'una alla volta
     node prove/tutte.ts timer bordi  solo quelle
     node prove/tutte.ts cloud        una cartella intera
     node prove/tutte.ts --da pacco   da lì in avanti (per riprendere)
     node prove/tutte.ts --insieme 3  quante alla volta (se no lo decide la macchina)

   PIÙ D'UNA ALLA VOLTA, SENZA GUARDARE DI MENO. In fila ci voleva mezz'ora, coi
   processori fermi per tre quarti: quasi tutte le prove aspettano. Adesso partono dalla
   più lunga (i tempi stanno in `strumenti/tempi.json`), e le più lunghe si
   dividono in parti (`comune/parti.ts`). Chi misura la fluidità porta scritto «gira da
   sola» e va alla fine, uno per volta: col computer carico direbbe il falso.

   UN ROSSO RESTA ROSSO. Una prova che cade si rifà da sola, per capire se è il codice o
   la compagnia, ma il risultato lo dice e la passata non è verde. E se una non parte, si
   interrompe, o una parte non ha fatto i suoi pezzi, è rosso anche quello.

   L'elenco non sta scritto da nessuna parte: sono i file `.ts` nelle
   cartelle qui dentro, in ordine. Le librerie condivise stanno in `prove/comune/`, che è
   esattamente perché ci stanno — così una prova nuova è un file nuovo e
   basta, senza un elenco da aggiornare che prima o poi resta indietro.

   LA PORTA OCCUPATA NON È UN GUASTO. Ogni prova alza un server suo su una
   porta fissa, e quando una passata precedente è stata interrotta il sistema
   operativo tiene giù quella porta ancora per un po'. La prova cade con
   EADDRINUSE, che non dice niente sul codice. Qui si riconosce e si riprova
   una volta sola, dopo qualche secondo: se cade di nuovo, allora è un
   problema vero. */
import { execFileSync, spawn } from 'child_process';
import { SERVITO } from './comune/dove.ts';
import fs from 'fs';
import path from 'path';
import os from 'os';

const QUI = import.meta.dirname;
const TETTO_MS = 20 * 60 * 1000;   /* nessuna prova ha mai passato i quindici minuti */

/* ogni cartella è un argomento; `comune/` sono le librerie e `strumenti/`
   quello che si guarda e non si lancia da solo */
const FUORI = ['comune', 'strumenti'];
const tutte = fs.readdirSync(QUI, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name[0] !== '.' && !FUORI.includes(d.name))
  .flatMap((d) => fs.readdirSync(path.join(QUI, d.name)).filter((f) => f.endsWith('.ts')).map((f) => d.name + '/' + f))
  .sort();
/* si chiama per nome («timer»), per intero («schermate/timer») o per
   cartella («cloud»): se un nome è di due prove, si gira tutte e due */
const cerca = (n) => { const k = n.replace(/\.[jt]s$/, ''); return tutte.filter((f) => f === k + '.ts' || f.startsWith(k + '/') || path.basename(f) === k + '.ts'); };

/* quali girare: tutte, quelle nominate, o da un certo punto in poi */
const arg = process.argv.slice(2);
const nomi = arg.filter((a, i) => a !== '--insieme' && arg[i - 1] !== '--insieme');
let elenco = tutte;
const da = arg.indexOf('--da');
if (da >= 0) {
  const dove = tutte.indexOf(cerca(arg[da + 1] || '')[0]);
  if (dove < 0) { console.error('non c’è nessuna prova che si chiama ' + arg[da + 1]); process.exit(2); }
  elenco = tutte.slice(dove);
} else if (nomi.length) {
  const persa = nomi.find((n) => !cerca(n).length);
  if (persa) { console.error('non c’è nessuna prova che si chiama ' + persa); process.exit(2); }
  elenco = [...new Set(nomi.flatMap(cerca))];
}

const ESITI = fs.mkdtempSync(path.join(os.tmpdir(), 'lifemax-prove-'));

/* IL PACCO NON DEVE CAMBIARE MENTRE LE PROVE CI GIRANO SOPRA.
   Le prove servono la radice del ramo così com'è: un `npm run build:nuovo`
   in un'altra finestra cancella `pacco/` e lo riscrive con nomi nuovi, e
   quelle che in quel momento stanno caricando la pagina la trovano vuota.
   Cadono con errori che non c'entrano niente — «LM is not defined», una
   soglia letta a NaN — e si perde mezz'ora a cercare un guasto che non
   esiste. È successo tre volte in un giorno solo.
   Qui si prende il nome del pezzo principale prima e dopo: se è cambiato,
   la passata non vale, e vale la pena dirlo invece di lasciar credere agli
   esiti. */
/* Si guarda il NOME e l'ISTANTE in cui è stato scritto. Il nome da solo non
   basta: ricostruire senza aver cambiato una riga rifà lo stesso nome — ma
   intanto la cartella è stata cancellata e riscritta, e chi stava caricando
   la pagina in quel mezzo secondo l'ha trovata vuota lo stesso. */
const pezzoPrincipale = () => {
  try {
    const m = /\.\/pacco\/(index-[A-Za-z0-9_-]+\.js)/.exec(
      fs.readFileSync(path.join(SERVITO, 'index.html'), 'utf8'));
    if (!m) return '(non trovato)';
    const quando = fs.statSync(path.join(SERVITO, 'pacco', m[1])).mtimeMs;
    return m[1] + ' scritto alle ' + new Date(quando).toLocaleTimeString('it-IT');
  } catch (e) { return '(index.html non leggibile)'; }
};
const paccoPrima = pezzoPrincipale();

/* INTERROTTA A METÀ, NON LASCIA NIENTE ACCESO. Ogni prova ha i suoi browser e a volte un
   cloud finto: fermando solo lei restavano vivi, con le porte occupate, e la passata dopo
   cadeva per quello. Si ferma lei con tutti i suoi figli, e i figli dei figli: il database
   finto si stacca dal gruppo, e va cercato per nome di chi l'ha acceso. */
const accese = new Set<number>();
const spegni = (pid: number) => {
  const via = [pid], tutti = execFileSync('ps', ['-eo', 'pid=,ppid=']).toString().trim().split('\n').map((r) => r.trim().split(/\s+/).map(Number));
  for (let i = 0; i < via.length; i++) tutti.forEach(([p, su]) => { if (su === via[i] && !via.includes(p)) via.push(p); });
  via.forEach((p) => { try { process.kill(p, 'SIGKILL'); } catch (e) { /* era già finita */ } });
};
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(s, () => { accese.forEach(spegni); console.log('\n  INTERROTTA: la passata non vale'); process.exit(130); });
process.on('exit', () => accese.forEach(spegni));

function gira(file, parte = '') {
  return new Promise((risolvi) => {
    const dentro = [];
    const p = spawn(process.execPath, [path.join(QUI, file)], {
      cwd: path.join(QUI, '..'),
      env: { ...process.env, PARTE: parte },
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true
    });
    accese.add(p.pid!);
    const orologio = setTimeout(() => { spegni(p.pid!); }, TETTO_MS);
    p.stdout.on('data', (d) => dentro.push(d));
    p.stderr.on('data', (d) => dentro.push(d));
    p.on('close', (codice) => {
      clearTimeout(orologio); accese.delete(p.pid!);
      risolvi({ codice: codice === null ? 124 : codice, testo: Buffer.concat(dentro).toString('utf8') });
    });
  });
}

const PORTA_OCCUPATA = /EADDRINUSE/;
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
const minuti = (ms) => Math.floor(ms / 60000) + ' min ' + String(Math.round(ms % 60000 / 1000)).padStart(2, '0') + ' s';

/* ---------- la coda ---------- */
const TEMPI = path.join(QUI, 'strumenti', 'tempi.json');
let tempi: Record<string, number> = {};
try { tempi = JSON.parse(fs.readFileSync(TEMPI, 'utf8')); } catch (e) { /* la prima volta non ci sono: si va in ordine */ }
interface Giro { file: string; nome: string; parte: string; attesa: number }
const sole: Giro[] = [], coda: Giro[] = [], quanteParti: Record<string, number> = {};
for (const file of elenco) {
  const src = fs.readFileSync(path.join(QUI, file), 'utf8'), base = file.replace(/\.ts$/, '');
  const n = +(/si divide in (\d+) parti/.exec(src) || [0, 1])[1], sola = +(/gira da sola la parte (\d+)/.exec(src) || [0, 0])[1];
  quanteParti[file] = n;
  for (let k = 1; k <= n; k++) {
    const nome = base + (n > 1 ? ' ' + k + '/' + n : '');
    /* una prova nuova, che non ha ancora un tempo, parte fra le prime */
    (k === sola || (n === 1 && /gira da sola/.test(src)) ? sole : coda).push({ file, nome, parte: n > 1 ? k + '/' + n : '', attesa: tempi[nome] ?? 100 });
  }
}
/* dalla più lunga: se la più lunga parte per ultima, si aspetta solo lei */
coda.sort((a, b) => b.attesa - a.attesa);
/* le prove aspettano più di quanto calcolano: due e mezzo per processore, e mezzo giga
   l'una (il cloud finto è pesante) */
const di = arg.indexOf('--insieme'), INSIEME = Math.max(1, di >= 0 ? +arg[di + 1] || 1 : Math.min(Math.round(os.cpus().length * 2.5), Math.floor(os.freemem() / 7e8)));

(async () => {
  const caduti = [], ballerine = [], durate: Record<string, number> = {}, perParte: Record<string, number> = {}, parti: Record<string, { conti: any[]; fatte: number }> = {};
  const partenza = Date.now(); let finite = 0; const quante = coda.length + sole.length;
  console.log('  ' + elenco.length + ' prove, ' + INSIEME + ' alla volta\n');
  async function una(g: Giro) {
    const t0 = Date.now(); let esito: any = await gira(g.file, g.parte);
    if (esito.codice !== 0 && /Cannot find (module|package) 'playwright'/.test(esito.testo)) { console.log('  KO   ' + g.nome + '   manca playwright — `npm install` (e `npx playwright install chromium` per il browser)'); caduti.push(g.nome); finite++; return; }
    if (esito.codice !== 0 && PORTA_OCCUPATA.test(esito.testo)) { await attendi(5000); esito = await gira(g.file, g.parte); }
    const sec = (Date.now() - t0) / 1000, nome = g.file.replace(/\.ts$/, ''); durate[nome] = (durate[nome] || 0) + sec; perParte[g.nome] = sec; finite++;
    fs.writeFileSync(path.join(ESITI, g.nome.replace(/[/ ]/g, '-') + '.txt'), esito.testo);
    let male = esito.codice !== 0 ? 'codice ' + esito.codice : '';
    if (g.parte) {
      const p = parti[g.file] = parti[g.file] || { conti: [], fatte: 0 }, r = /\[parti\] (\{.*\})\s*$/.exec(esito.testo.trimEnd()); p.fatte++;
      if (r) p.conti.push(JSON.parse(r[1])); else if (!male) male = 'non ha detto che cosa ha guardato';
    }
    console.log('  ' + (male ? 'KO' : 'ok') + '   ' + g.nome.padEnd(34) + String(Math.round(sec)).padStart(4) + 's   ' + finite + '/' + quante + (male ? '   (' + male + ')' : ''));
    if (male) { caduti.push(g.nome); esito.testo.trimEnd().split('\n').filter((x) => !/^\[parti\]/.test(x)).slice(-12).forEach((x) => console.log('       │ ' + x)); if (esito.codice !== 0) ballerine.push(g); }
  }
  const fila = coda.slice();
  await Promise.all(Array.from({ length: INSIEME }, async () => { for (let g = fila.shift(); g; g = fila.shift()) await una(g); }));
  for (const g of sole) await una(g);

  /* le parti, rimesse insieme: stesso conto per tutte, ogni pezzo una volta sola */
  for (const file of Object.keys(parti)) {
    const { conti } = parti[file], n = quanteParti[file], nome = file.replace(/\.ts$/, ''), tot = conti[0]?.contati || 0, fatti = conti.flatMap((c) => c.fatti).sort((a, b) => a - b), guai = [];
    if (conti.length !== n) guai.push('sono arrivate ' + conti.length + ' parti su ' + n);
    if (conti.some((c) => c.contati !== tot)) guai.push('le parti non contano gli stessi pezzi: ' + conti.map((c) => c.contati).join(', '));
    if (!tot || fatti.length !== tot || fatti.some((x, k) => x !== k)) guai.push('fatti ' + new Set(fatti).size + ' pezzi su ' + tot);
    const somme: Record<string, [number, number]> = {}; conti.forEach((c) => Object.keys(c.somme).forEach((k) => { somme[k] = [(somme[k]?.[0] || 0) + c.somme[k][0], k === 'schermate' ? Math.max(...conti.map((q) => q.somme[k]?.[1] || 0)) : c.somme[k][1]]; }));
    for (const k of Object.keys(somme)) if (somme[k][0] < somme[k][1]) guai.push(k + ': ' + somme[k][0] + ', ne servono ' + somme[k][1]);
    console.log('  ' + (guai.length ? 'KO' : 'ok') + '   ' + nome.padEnd(34) + (guai.length ? guai.join(' — ') : tot + ' pezzi, ognuno una volta sola' + Object.keys(somme).map((k) => ', ' + k + ' ' + somme[k][0]).join('')));
    if (guai.length && !caduti.some((c) => c.startsWith(nome))) caduti.push(nome);
  }
  const tempo = Date.now() - partenza;
  if (ballerine.length) {
    console.log('\n  rifaccio da sola ogni prova caduta, per capire:');
    for (const g of ballerine) { const e: any = await gira(g.file, g.parte); fs.writeFileSync(path.join(ESITI, g.nome.replace(/[/ ]/g, '-') + '-da-sola.txt'), e.testo); console.log('    ' + g.nome + (e.codice ? ': cade anche da sola, è il codice' : ': da sola passa. Non regge la compagnia, e va sistemata: la passata resta rossa')); }
  }
  console.log('');
  const paccoDopo = pezzoPrincipale();
  if (paccoDopo !== paccoPrima) {
    console.log('  ⚠  IL SITO È STATO RICOSTRUITO DURANTE LA PASSATA');
    console.log('     ' + paccoPrima + '  →  ' + paccoDopo);
    console.log('     Gli esiti qui sopra non valgono: le prove hanno letto due siti');
    console.log('     diversi, e quelle passate nel mezzo hanno trovato il pacco a metà.');
    console.log('     Si rilancia a build fermo.');
    process.exit(2);
  }
  if (finite !== quante) { console.log('  ne sono finite ' + finite + ' su ' + quante + ': la passata non vale'); process.exit(1); }
  console.log('  il racconto completo di ognuna: ' + ESITI);
  console.log('  le più lunghe: ' + Object.keys(durate).sort((a, b) => durate[b] - durate[a]).slice(0, 5).map((n) => n + ' ' + Math.round(durate[n]) + 's').join(', '));
  if (!caduti.length) {
    if (elenco.length === tutte.length) fs.writeFileSync(TEMPI, JSON.stringify(Object.fromEntries(Object.keys(perParte).sort().map((n) => [n, Math.round(perParte[n] / 5) * 5])), null, 1) + '\n');
    console.log('  ' + elenco.length + ' prove, tutte a posto (' + minuti(tempo) + ')');
    process.exit(0);
  }
  console.log('  ' + caduti.length + ' su ' + quante + ' non passano: ' + caduti.join(', ') + ' (' + minuti(tempo) + ')');
  process.exit(1);
})();
