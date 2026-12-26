/* LE PAROLE: i testi che si leggono nell'app seguono le regole di docs/design.md
   («Le parole»). Legge i sorgenti con un analizzatore vero, quindi guarda i
   testi e non i commenti né il codice; e lascia fuori quello che non è un
   testo dell'app: il registro tecnico, i dati di esempio, il laboratorio.

     1. l'app non parla in prima persona
     2. niente gergo né sigle dove c'è una parola comune
     3. una cosa ha un nome solo
     4. i puntini solo per quello che è in corso
     5. una scelta o un tasto comincia con la maiuscola
     6. le stesse regole nelle pagine Info, Privacy e Chiavi
     7. la controprova: ognuna di queste regole sa ancora riconoscere un errore

   node prove/design/parole.ts  */
import fs from 'fs';
import path from 'path';
const R = path.join(import.meta.dirname, '..', '..');
const REGOLE = [
  ['prima persona', /(^|[^\p{L}])(non riesco|riprovo|ho tenuto|non ho |faccio (un|una)|mi assicuro|ti chiedo|sto (guardando|cercando|portando|sincronizzando|caricando)|non so ancora|non sono riuscito|scrivimelo|le tolgo)(?!\p{L})/iu, 'Non riesco a salvare.'],
  ['prima persona nelle domande', /(^|[^\p{L}])(aggiungo|rimuovo|elimino|importo|scarico|sostituisco|sincronizzo) (i|il|la|le|lo|gli|l’|un)/iu, 'Aggiungo i dati?'],
  ['frecce al posto delle parole', /\p{L} → \p{L}/u, 'Impostazioni → Importa dati'],
  ['sigla o gergo', /(^|[^\p{L}])(XP|sync|baseline|review|\d+g|MIT|JSON)(?!\p{L})/u, 'Hai 10 XP'],
  ['modo di dire', /al sicuro|partono da sole|appena c’è rete|di là |basta un tocco|per colpa tua|in cima alla|ci ha messo troppo|a mucchi|fatto posto/i, 'I dati sono al sicuro'],
  ['«copia» invece di «backup»', /copi[ae] (di sicurezza|di prima|online|nel cloud|del giorno|senza)|(questa|quella) copia/i, 'Riprendere questa copia?'],
  ['«togli» invece di «rimuovi»', /(^|[^\p{L}])([Tt]ogli|[Tt]olt[oaie]|[Tt]ogliere)(?!\p{L})/u, 'Togli l’orario'],
  ['«rimetti» invece di «ripristina»', /(^|[^\p{L}])([Rr]imett[ie]|[Rr]imess[oaie]|[Rr]iprendi (tutto|il profilo))(?!\p{L})/u, 'Rimetti'],
  ['«cancella» invece di «elimina»', /cancella(re)? (tutt|quest)/i, 'Cancella tutto'],
  ['maschile dato per scontato', /^Benvenut[oa]|(^|[^\p{L}])[Ss]ei (sicuro|connesso|collegato|uscito|riuscito|andato)(?!\p{L})/u, 'Sei sicuro?'],
  ['puntini fuori posto', /…$/, 'Nuova attività…']
];
const IN_CORSO = /in corso…$|^[^\p{L}]*…$|^B…$/u;
const FUORI = /^src\/(lab|tipi|registro)\/|^src\/grafica\/(icone|angoli)\.ts$|^src\/dati\/esempio\.ts$|^src\/schermi\/Lab\.tsx$|^src\/nuvola\/(documenti|sdk)\.ts$/;
/* testo per testo: quello che resta apposta, e perché */
const APPOSTA = [
  [/^Tolti i dati di esempio$/, 'serve a riconoscere le righe scritte prima'],
  [/implementation|\(\d{4}/, 'le fonti citate restano come sono state pubblicate'],
  [/\.json/i, 'è il nome del formato che si vede scegliendo il file']
];
const SALTA = /(^|\.)(LMLog\.\w+|log|eventoRegistro|evento|querySelector(All)?|addEventListener|getElementById|closest|matches|test|exec|indexOf|getItem|setItem|removeItem|setAttribute|getAttribute)$/;
const SALTA_ATTR = /^(className|id|key|style|tipo|piu|nome|d|ico|misura)$/;

(async () => {
  const { parseSync } = await import('vite');
  let guai = 0, visti = 0;
  const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (d ? '  → ' + d : '')); };
  const trovati = REGOLE.map(() => []);
  const minuscole: string[] = [];
  /* `scritto`: sta fra due tag, quindi si legge di sicuro, anche se è una parola sola in
     minuscolo. «togli» era sfuggito così */
  const guarda = (testo, dove, scritto = false) => {
    for (const pezzo of testo.replace(/<\/?(b|i|em|strong|code|span|small|kbd)\b[^>]*>/g, '').split(/<[^>]*>|<[^<>]*$|^[^<>]*">/)) {
      const t = pezzo.replace(/\s+/g, ' ').trim();
      /* un testo: comincia con la maiuscola o ha uno spazio e lettere vere */
      if (!/\p{L}{2}/u.test(t) || !(scritto || /^[A-ZÀÈ«+]/.test(t) || / \p{L}/u.test(t)) || /[{};]|--|=>|querySelector/.test(t)) continue;
      visti++;
      if (APPOSTA.some(([re]: any) => re.test(t))) continue;
      REGOLE.forEach(([nome, re]: any, i) => { if (re.test(t) && !(nome === 'puntini fuori posto' && IN_CORSO.test(t))) trovati[i].push(dove + ' «' + t.slice(0, 90) + '»'); });
    }
  };
  const file = [];
  (function giro(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) giro(p); else if (/\.tsx?$/.test(f)) file.push(p); } })(path.join(R, 'src'));
  for (const f of file) {
    const corto = path.relative(R, f).replace(/\\/g, '/');
    if (FUORI.test(corto)) continue;
    const src = fs.readFileSync(f, 'utf8'), riga = (p) => src.slice(0, p).split('\n').length;
    (function v(n: any) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(v); return; }
      if (n.type === 'ImportDeclaration' || (n.type || '').startsWith('TSType')) return;
      if (n.type === 'CallExpression') {
        const chi = src.slice(n.callee.start, n.callee.end);
        if (SALTA.test(chi)) { n.arguments.forEach((a) => { if (/Function/.test(a.type)) v(a); }); return; }
      }
      if (n.type === 'JSXAttribute' && SALTA_ATTR.test(n.name.name)) return;
      if (n.type === 'Literal') { if (typeof n.value === 'string') guarda(n.value, corto + ':' + riga(n.start)); return; }
      if (n.type === 'JSXText') { guarda(n.value, corto + ':' + riga(n.start), true); return; }
      /* quello che si tocca comincia con la maiuscola */
      if (n.type === 'JSXElement' && /^(Tasto|Pastiglia|Linguetta|option)$/.test(src.slice(n.openingElement.name.start, n.openingElement.name.end))) {
        const primo = n.children.find((x) => x.type !== 'JSXText' ? x.type !== 'JSXElement' : x.value.trim());
        if (primo && primo.type === 'JSXText' && /^\p{Ll}/u.test(primo.value.trim())) minuscole.push(corto + ':' + riga(n.start) + ' «' + primo.value.trim() + '»');
      }
      if (n.type === 'TemplateElement') { guarda(n.value.cooked || '', corto + ':' + riga(n.start)); return; }
      for (const k in n) if (k !== 'type' && typeof n[k] === 'object') v(n[k]);
    })(parseSync(f, src).program);
  }
  /* le pagine fuori dall'app: solo la parte in italiano */
  let pagine = 0;
  for (const f of ['public/info.html', 'public/privacy.html', 'public/promemoria/chiavi.html']) {
    const h = fs.readFileSync(path.join(R, f), 'utf8').replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, '').replace(/<(\w+)[^>]* lang="en"[\s\S]*?<\/\1>/g, '');
    for (const pezzo of h.replace(/<\/?(b|strong|a|code|em)\b[^>]*>/g, '').split(/<[^>]*>/)) { if (pezzo.trim()) pagine++; guarda(pezzo, f, true); }
  }
  console.log('\nLE PAROLE');
  REGOLE.forEach(([nome], i) => ok('nessun testo con: ' + nome, !trovati[i].length, trovati[i].slice(0, +process.env.QUANTI || 12).join('\n        ')));
  ok('ogni tasto e ogni scelta comincia con la maiuscola', !minuscole.length, minuscole.slice(0, 8).join(', '));
  ok('ha guardato i testi davvero', visti > 900 && pagine > 80, visti + ' testi, ' + pagine + ' nelle pagine web');
  ok('controprova: ogni regola riconosce il suo errore', REGOLE.every(([, re, male]: any) => re.test(male)), REGOLE.filter(([, re, male]: any) => !re.test(male)).map((x) => x[0]).join(', '));
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
  process.exit(guai ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
