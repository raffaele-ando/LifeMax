# I componenti di LifeMax

L'interfaccia è tutta componenti React. Questa pagina dice quando un pezzo diventa un
componente, quando no, e quali ci sono già.

## La regola

Diventa un componente quello che ha:

- **un comportamento, uno stato o un'accessibilità da non dimenticare** (un tasto, una scelta,
  un interruttore), anche se compare una volta sola;
- oppure **più parti che si ripetono in almeno tre posti** (una riga col nome a sinistra e il
  valore a destra).

Resta HTML semplice tutto il resto: un `<b>`, uno `<span>`, un `<div className="card">`. Lì la
forma la dà il foglio di stile, che è già scritto una volta sola.

**Perché non un componente per ogni elemento.** È stato misurato: sarebbero 2.441 elementi
avvolti. La velocità non cambierebbe in modo che si senta (0,42 contro 0,65 ms ogni 2.100
elementi), ma un `<Testo>` che fa solo `<span>` è un nome in più da andare a leggere, e non
impedisce nessuno sbaglio.

**Perché non lasciare le copie.** Una copia si corregge da sola e le altre no. Undici scelte a
pastiglia non dicevano al lettore di schermo quale fosse quella attiva, mentre le linguette sì:
nessuno aveva sbagliato, erano scritte in posti diversi.

## Come sono fatti

- **Le proprietà dicono il ruolo, mai l'aspetto:** `tipo="pieno"` e non `tipo="blu"`. Così la
  regola di `docs/design.md`, uno pieno per schermata, vive nel codice.
- **Sono trasparenti.** Un `Tasto` prende tutto quello che prende un `<button>`: `id`,
  `onClick`, `disabled`, `data-…`, `aria-…`, e il contenuto dentro. Aggiunge solo quello che a
  mano si dimentica. Se al pezzo manca qualcosa si aggiunge al pezzo, non si riscrive a mano.
- `piu` aggiunge una classe, quando un posto ha una misura sua.

```jsx
<Tasto tipo="pieno" misura="grande" id="salva" onClick={salva}><Segno nome="save" /> Salva</Tasto>
```

## Quelli che ci sono (`src/componenti/`)

### I comandi (`Tasto.tsx`, `Interruttore.tsx`)

| | Che cos'è | Da sapere |
|---|---|---|
| `Tasto` | un comando | `tipo`: `pieno` l'azione della schermata, una sola · `tonale` e `tinta` la seconda · `quieto` tutto il resto · `velato` non deve attirare · `chiude` conferma · `pericolo` elimina · `accedi` l'ingresso con Google. `misura`: `normale`, `grande`, `mini`. `invia` manda il modulo in cui sta |
| `Pastiglia` | una risposta fra poche | con `scelta` dice se è quella in vigore; senza, fa una cosa e basta |
| `Linguetta` | una voce di una fila `.segmenti` | `attiva`, `ico`, `conta` |
| `Interruttore` | acceso o spento, vale subito | `acceso`, `etichetta`, `onCambia` |
| `EtichettaApre` | l'etichetta che apre quello che ha sotto | `aperta`, `testo`, `conta` |

### Le righe (`righe.tsx`)

| | Che cos'è | Da sapere |
|---|---|---|
| `RigaGruppo` | una riga delle impostazioni: nome a sinistra, valore a destra | con `htmlFor` è l'etichetta del suo campo |
| `AzioneGruppo` | l'ultima riga di un gruppo, quella che fa una cosa | `pericolo` se elimina |
| `RigaSc` | lo stesso, dentro a un elenco | come `RigaGruppo` |
| `Riga` | una riga che si tocca | `mestiere`: `porta` va altrove e ha la freccetta, `fa` agisce, `ferma` si legge |
| `CorpoRiga` | la cosa, e sotto quello che serve saperne | `titolo`, `sotto` |
| `RigaAggiunta` | il campo per aggiungere (`RigaAggiunta.tsx`) | |

### Il resto

| | Che cos'è |
|---|---|
| `Segno` | un'icona. Il nome è un tipo: una che non esiste non compila |
| `SegnoArea`, `SceltaArea` | l'icona di un'area, e la scelta di un'area |
| `Etichetta` | il nome di un gruppo, con l'icona e quante cose contiene |
| `Testa` | la riga in cima a una schermata |
| `Vuoto` | che cosa manca, che cosa farci e al massimo un tasto |
| `CampoOra`, `Giorni`, `Salvataggio` | l'ora, i giorni della settimana, la nota «salvato» |

## Chi lo controlla

- `prove/progetto/forme-ripetute.ts` legge il codice: se uno di questi pezzi è riscritto a mano
  in una schermata è rossa, e lo è anche se un componente non lo usa nessuno.
- `prove/schermate/scelte.ts` tocca ogni scelta nell'app: quello che si vede acceso e quello che
  dice il lettore di schermo devono coincidere.

Il laboratorio (`src/lab/`) ha pezzi suoi: prova apposta interfacce diverse da questa.
