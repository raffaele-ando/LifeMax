# LifeMax

App personale, in italiano. Rispondi in italiano.

## Design
Chi la usa ha chiesto che valga sempre: ragiona da **head designer esigente** e
appoggia ogni scelta alle linee guida, alla letteratura e alle regole del
design. In pratica:

- leggi `DESIGN.md` prima di toccare qualcosa che si vede, soprattutto «Come si
  decide» e «Le misure»; se una regola nuova lo smentisce, aggiornalo nello
  stesso commit;
- per ogni scelta visiva di' quale regola la giustifica e che cosa costa;
- non inventare misure né colori: token in `src/stile/app.css` e
  `src/stile/token.css`;
- i testi seguono «Le parole» in `DESIGN.md` (`node prove/parole.js`);
- guarda le foto prima di dire che è fatto (`FOTO=cartella node prove/occhio.js`),
  chiaro e scuro, telefono e computer, e boccia quello che non regge.

## Da sapere
- La cartella `pacco/` e `index.html` sono costruiti (`npm run build:nuovo`) e
  stanno nel repository: vanno nel commit.
- Un push sul ramo di lavoro pubblica subito sul sito. Prima le prove
  (`prove/LEGGIMI.md`), al massimo tre insieme.

## Niente si cancella
LifeMax è anche un diario: chi la usa vuole poter tornare al primo giorno e
ritrovare **tutto**. Nessun tetto, nessuna finestra che nasconde il passato senza
una strada per arrivarci, nessuna funzione che butta via.
- Quello che sparisce dagli elenchi o viene riscritto finisce da sé in
  `archivio` (`archivia` in `src/dati/dati.ts`, chiamata da `save()`). Chi toglie
  passa da `save()` e, se può, dice il perché con `motivoArchivio`.
- Un campo nuovo dello stato vuole il suo campione in `prove/niente-perso.js`.
- Cancella davvero solo «Azzera tutto».
