/* LE FORME SI SCRIVONO UNA VOLTA SOLA.

   Un tasto scritto a mano in trenta posti funziona in trenta posti, finché se ne corregge
   uno. È già successo: undici scelte a pastiglia non dicevano a chi usa un lettore di
   schermo quale fosse quella attiva, mentre le linguette, scritte altrove, sì. La regola
   sta in docs/componenti.md: diventa un componente quello che ha un comportamento, uno
   stato o un'accessibilità da non dimenticare, o più parti ripetute in tre posti.

   COM'ERA PRIMA: un cricchetto. Contava le forme a mano cercandole nel testo, con un tetto
   che poteva solo scendere. Ne perdeva tante (cinque pastiglie viste su sedici: le altre
   avevano la classe dentro a un'espressione). Adesso si legge la struttura del codice,
   come fa design/parole.ts, e il tetto è zero.

   Se è rossa: non aggiungere un'eccezione, usa il pezzo. Se al pezzo manca qualcosa,
   si aggiunge al pezzo.

   Si lancia con: node prove/progetto/forme-ripetute.ts   (solo Node, niente browser)  */
/* ALTRO DA SAPERE

   LE FORME SI SCRIVONO UNA VOLTA SOLA. Legge la struttura del codice e pretende zero
   copie a mano dei pezzi di `src/componenti/`. Prima era un cricchetto che cercava nel
   testo, e di sedici pastiglie ne vedeva cinque. Guarda anche che nessun pezzo resti
   senza chi lo usa, e che non torni HTML scritto in una stringa. */
import { guai, ok } from '../comune/conto.ts';
import fs from 'fs';
import path from 'path';
import { RAMO } from '../comune/dove.ts';


/* la forma: quale tag, con quale classe, e chi la scrive al posto tuo */
const FORME: { tag: RegExp; classe: string; usa: string; dentro?: string }[] = [
  { tag: /^(button|a)$/, classe: 'btn', usa: 'Tasto' },
  { tag: /^button$/, classe: 'q-chip', usa: 'Pastiglia' },
  { tag: /^button$/, classe: 'interr', usa: 'Interruttore' },
  { tag: /^(div|label|button)$/, classe: 'gr-riga', usa: 'RigaGruppo o AzioneGruppo' },
  { tag: /^(div|label|button)$/, classe: 'sc-riga', usa: 'RigaSc o Riga' },
  { tag: /^span$/, classe: 'lista-corpo', usa: 'CorpoRiga' },
  { tag: /^(div|button)$/, classe: 'lista-eti', usa: 'Etichetta o EtichettaApre' },
  { tag: /^button$/, classe: 'attivo', usa: 'Linguetta', dentro: 'segmenti' }
];
/* il laboratorio disegna apposta interfacce diverse da questa: ha pezzi suoi */
const FUORI = /^src\/(lab|componenti)\//;

const { parseSync } = await import('vite');
function aMano(testo: string, dove: string): { forma: string; dove: string; usa: string }[] {
  const fuori: { forma: string; dove: string; usa: string }[] = [];
  /* le classi stanno nelle stringhe, anche dentro a un'espressione: `'btn' + (x ? ' on' : '')` */
  const classiDi = (o: any): string[] => {
    const c = o.attributes.find((a) => a.name && a.name.name === 'className');
    return !c || !c.value ? [] : c.value.type === 'Literal' ? c.value.value.split(/\s+/) : [...testo.slice(c.value.start, c.value.end).matchAll(/(['"`])(.*?)\1/gs)].flatMap((m) => m[2].split(/\s+/));
  };
  (function v(n: any, sopra: string[]) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach((x) => v(x, sopra)); return; }
    if (n.type === 'JSXElement') {
      const o = n.openingElement, tag = testo.slice(o.name.start, o.name.end), classi = classiDi(o);
      FORME.forEach((f) => { if (f.tag.test(tag) && classi.includes(f.classe) && (!f.dentro || sopra.includes(f.dentro))) fuori.push({ forma: f.classe, usa: f.usa, dove: dove + ':' + testo.slice(0, o.start).split('\n').length }); });
      sopra = sopra.concat(classi);
    }
    for (const k in n) if (k !== 'type' && typeof n[k] === 'object') v(n[k], sopra);
  })(parseSync(dove, testo).program, []);
  return fuori;
}
const file: string[] = [];
(function giro(d: string) {
  fs.readdirSync(path.join(RAMO, d), { withFileTypes: true }).forEach((e) => { const v = d + '/' + e.name; if (e.isDirectory()) giro(v); else if (/\.tsx$/.test(v) && !FUORI.test(v)) file.push(v); });
})('src');

console.log('NESSUN PEZZO È SCRITTO A MANO');
const trovate = file.flatMap((v) => aMano(fs.readFileSync(path.join(RAMO, v), 'utf8'), v));
FORME.forEach((f) => { const q = trovate.filter((x) => x.usa === f.usa); ok('«' + f.classe + '» la scrive solo ' + f.usa, !q.length, q.slice(0, 6).map((x) => x.dove).join(', ') || ''); });
ok('ho letto le schermate davvero', file.length > 60, file.length + ' file');
{
  /* controprova: una copia per forma, scritta nei modi in cui si scrive davvero */
  const finta = `const X = () => <><button className="btn btn-mini">a</button><button className={'q-chip' + (x ? ' on' : '')} /><button className={'interr' + y} />
    <label className="gr-riga" /><div className={'lista-riga sc-riga' + z} /><span className="lista-corpo" /><div className="lista-eti mt" /><div className="segmenti mini-seg"><button className={x ? 'attivo' : ''} /></div></>;`;
  const viste = aMano(finta, 'finta.tsx').map((x) => x.forma);
  ok('controprova: scritte a mano, le riconosce tutte', FORME.every((f) => viste.includes(f.classe)), viste.length + ' su ' + FORME.length);
}

/* ============================================================
   NIENTE HTML SCRITTO DENTRO A UNA STRINGA

   L'interfaccia è tutta componenti React: il testo che arriva da fuori è
   scappato per costruzione, e un comando senza filo o un'icona che non esiste
   non compilano. In una stringa di HTML niente di tutto questo vale. Quindi non
   ce n'è più nessuna, e questa prova impedisce che ne torni una.

   Un'eccezione, col suo perché: i tracciati delle icone sono dati generati
   (`icone.ts`), e li mette in pagina solo `Segno`.
   ============================================================ */
console.log('\nNIENTE HTML SCRITTO DENTRO A UNA STRINGA');
{
  const ECCEZIONI = { 'src/grafica/icone.ts': /stringa/, 'src/componenti/Segno.tsx': /dangerously/ };
  const trovati = [];
  const giro = (dir) => fs.readdirSync(path.join(RAMO, dir), { withFileTypes: true }).forEach((f) => {
    const via = dir + '/' + f.name;
    if (f.isDirectory()) return giro(via);
    if (!/\.tsx?$/.test(f.name)) return;
    const testo = fs.readFileSync(path.join(RAMO, via), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/^\s*\/\/.*$/gm, '');
    testo.split('\n').forEach((r, n) => {
      const che = /dangerouslySetInnerHTML/.test(r) ? 'dangerously' : /\b(?:inner|outer)HTML\b|insertAdjacentHTML|createContextualFragment/.test(r) ? 'innerHTML' : /['"`]\s*<\/?[a-z][\w-]*[\s>\/'"`]/.test(r) ? 'stringa' : '';
      if (che && !(ECCEZIONI[via] && ECCEZIONI[via].test(che))) trovati.push(via + ':' + (n + 1) + ' (' + che + ')');
    });
  });
  giro('src');
  ok('l’interfaccia è tutta componenti', !trovati.length, trovati.slice(0, 8).join(', ') || 'nessuna');
  /* e che la prova sappia vedere: una stringa piantata apposta */
  ok('e questa prova sa riconoscerne una', /['"`]\s*<\/?[a-z][\w-]*[\s>\/'"`]/.test("x = '<div class=\"card\">' + nome") && !/['"`]\s*<\/?[a-z][\w-]*[\s>\/'"`]/.test("return n < 3 ? 'a' : 'b'"));
}

/* ============================================================
   E NESSUN PEZZO RESTA FERMO: è la stessa domanda dall'altro lato. Un pezzo che esiste e non
   lo chiama nessuno vuol dire che le schermate scrivono la forma a mano, o che non serviva.
   ============================================================ */
console.log('\nI PEZZI SI USANO');
{
  const dir = path.join(RAMO, 'src', 'componenti');
  const pezzi = fs.readdirSync(dir).filter((f) => f.endsWith('.tsx')).flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/^export (?:function|const) ([A-Z][a-z]\w*)/gm)].map((m) => ({ nome: m[1], file: f })));
  const tutto = (function raccogli(d: string): string[] { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? raccogli(path.join(d, e.name)) : /\.tsx$/.test(e.name) ? [fs.readFileSync(path.join(d, e.name), 'utf8')] : []); })(path.join(RAMO, 'src')).join('\n');
  const fermi = pezzi.filter((p) => !new RegExp('<' + p.nome + '[\\s/>]').test(tutto));
  ok('nessun pezzo resta fermo', pezzi.length > 10 && !fermi.length, fermi.map((p) => p.nome + ' (' + p.file + ')').join(', ') || pezzi.length + ' in uso');
}

/* ============================================================
   LA PORTA PER LE PROVE RESTA UNA PORTA PER LE PROVE

   `main.tsx` mette in pagina `window.__PROVE__`, e ci sono venti righe là
   che spiegano perché: `prove/schermate/promemoria.ts` guida i promemoria da dentro
   alla pagina, e da fuori un modulo non si raggiunge.

   Una porta del genere ha un solo modo di marcire: che l'app cominci a
   usarla. Il giorno che dentro a `src/` qualcuno scrive
   `window.__PROVE__.promemoria.qualcosa()` perché è più corto che
   importarlo, quella non è più una porta per le prove — è un globale, cioè
   esattamente la cosa da cui viene tutto questo lavoro. Si conta che sia
   nominata UNA volta sola, dove viene aperta.
   ============================================================ */
console.log('\nLA PORTA PER LE PROVE NON LA USA L’APP');
{
  /* i `.d.ts` non contano: dichiarare che una cosa esiste non è usarla, ed è
     anzi il modo di farla esistere per il compilatore. Quello che si conta
     sono gli USI, e devono essere uno: l'assegnazione in `main.tsx`. */
  const codice = (function raccogli(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const v = path.join(dir, e.name);
      if (e.isDirectory()) return raccogli(v);
      if (/\.d\.ts$/.test(e.name)) return [];
      return /\.(ts|tsx)$/.test(e.name) ? [fs.readFileSync(v, 'utf8')] : [];
    });
  })(path.join(RAMO, 'src')).join('\n');
  const usi = (codice.match(/__PROVE__/g) || []).length;
  ok('`window.__PROVE__` è nominata una volta sola, dove si apre',
    usi === 1, usi === 1 ? 'solo in main.tsx' : usi + ' volte in src/ — l’app la sta usando');
}

console.log(guai ? '\n>>> ' + guai + (guai === 1 ? ' PROBLEMA' : ' PROBLEMI') : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
