# LifeMax

App personale, in italiano. Rispondi in italiano.

## Design
Chi la usa ha chiesto che valga sempre: ragiona da **head designer esigente** e
appoggia ogni scelta alle linee guida, alla letteratura e alle regole del
design. In pratica:

- leggi `docs/design.md` prima di toccare qualcosa che si vede, soprattutto «Come si
  decide» e «Le misure»; se una regola nuova lo smentisce, aggiornalo nello
  stesso commit;
- per ogni scelta visiva di' quale regola la giustifica e che cosa costa;
- non inventare misure né colori: token in `src/stile/base.css` e
  `src/stile/token.css`;
- i testi seguono «Le parole» in `docs/design.md` (`node prove/design/parole.ts`);
- guarda le foto prima di dire che è fatto (`FOTO=cartella node prove/strumenti/foto.ts`),
  chiaro e scuro, telefono e computer, e boccia quello che non regge.

## Da sapere
- Dove sta cosa: `docs/architettura.md`. Un file nuovo va nella cartella del suo
  argomento, con un nome che dice cosa contiene, in italiano e minuscolo coi
  trattini (`note-da-sistemare.ts`); i componenti React in `MaiuscoleAttaccate`.
- Tutto è in TypeScript, e tutto quello che si vede è React: niente HTML scritto in
  una stringa. Che cosa resta diverso, e perché, sta in `docs/architettura.md`.
- Chiavi del browser, nomi del database, indirizzi e classe del Worker **non si
  rinominano mai**: `prove/progetto/nomi-fissi.ts`.
- `sito/` è costruito (`npm run build:nuovo`) e sta nel repository: va nel
  commit. In rete va solo quello.
- L'app Android (`nativa/`) usa lo stesso `src/`: dopo aver toccato lo stile o lo scheletro
  della pagina, `npm run foglio` in `nativa/`, e si committa. La chiave della firma non sta
  mai nella repo.
- Un push sul ramo di lavoro pubblica subito sul sito. Prima le prove
  (`prove/LEGGIMI.md`): **`npm run prove`** le gira tutte, più d'una alla volta. Non
  lanciarne altre a mano mentre va: si contendono le porte e il processore.

## Niente si cancella
LifeMax è anche un diario: chi la usa vuole poter tornare al primo giorno e
ritrovare **tutto**. Nessun tetto, nessuna finestra che nasconde il passato senza
una strada per arrivarci, nessuna funzione che butta via.
- Quello che sparisce dagli elenchi o viene riscritto finisce da sé in
  `archivio` (`archivia` in `src/dati/archivio.ts`, chiamata da `save()` in
  `src/dati/stato.ts`). Chi toglie
  passa da `save()` e, se può, dice il perché con `motivoArchivio`.
- Un campo nuovo dello stato vuole il suo campione in `prove/dati/campi-dello-stato.ts`.
- Elimina davvero solo «Elimina tutti i dati».
