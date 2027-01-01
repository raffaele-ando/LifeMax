# Prove

Controlli automatici che guardano una cosa sola ciascuno, ma quella cosa fa
morire l'app — o la fa diventare illeggibile — quando si rompe. Sono nati da
problemi veri.

| Cartella | Che cosa controlla |
|---|---|
| `dati/` | niente si perde: archivio, backup, importazione, memoria del browser, versioni di prima |
| `cloud/` | account e più dispositivi, con Firebase vero in piccolo (l'emulatore) |
| `calendari/` | Google e Outlook, finti, e il server che li tiene aggiornati |
| `schermate/` | quello che si tocca: Oggi, giornata, scoperte, timer, promemoria, gesti |
| `design/` | misure, colori, angoli, parole, impronte delle schermate |
| `progetto/` | il sito costruito, i file nominati, i nomi che non si cambiano |
| `strumenti/` | `foto`, `rapporto-design` e `stessa-pagina`: si guardano, non dicono sì o no da soli |
| `comune/` | quello che le prove si passano: browser, emulatore, scene, dati vecchi |

Le tre che proteggono i dati di chi usa l'app, da non saltare mai:
`dati/versioni.ts` (i dati e i backup di cinque versioni vere di prima),
`cloud/due-versioni.ts` (app vecchia e nuova sullo stesso account) e
`progetto/nomi-fissi.ts` (chiavi, database e indirizzi).

Sono in TypeScript, e Node le esegue così come sono (serve Node 22.18 o più nuovo). Le
regole sui tipi sono meno severe di quelle dell'app (`prove/tsconfig.json`), ma i nomi
dell'API dei dati si controllano: `LM.` seguito da una funzione che non c'è non compila.

**DA DOVE SI SERVE IL SITO lo dice `comune/dove.ts`, in un posto solo.** Le prove
pilotano un browser vero e interrogano il DOM da fuori: non sanno né gli
importa chi ha scritto il markup, ed è per questo che sono sopravvissute
intere al passaggio a TypeScript + React + Vite — cambiava il percorso.
Adesso si serve `sito/`, dove esce il build, e quelle che leggono il
CODICE invece di guardare la pagina leggono `src/` tutto intero: prima
avevano un elenco di file scritto a mano, e un elenco va aggiornato quando
nasce un modulo — il giorno che qualcuno se ne dimentica, la prova continua a
dire «tutto a posto» avendo guardato metà del codice.

**Come si legge una prova.** In testa al suo file c'è scritto che cosa controlla, da quale
problema vero è nata e che cosa si è imparato. Qui sotto c'è solo l'elenco.

Le prove del postino stanno di là, in `server/postino/`, perché lì c'è anche
la parte che gira sul server: `prova.ts` (la cifratura, byte per byte contro
`http_ece`), `prova-piano.ts` (chi tocca adesso: fusi e ora legale),
`prova-worker.ts` (il giro intero con un KV finto, e il pacchetto decifrato
per vedere che cosa è arrivato davvero) e `prova-chiavi.ts` (la pagina che
genera le chiavi, in un browser vero).

## L'elenco

### Dati

| Prova | Che cosa controlla |
|---|---|
| `dati/annulla.ts` | ogni modifica si annulla dal Diario, anche dopo giorni |
| `dati/archivio.ts` | ogni gesto che toglie o riscrive lascia la cosa in archivio |
| `dati/campi-dello-stato.ts` | ogni campo dei dati sopravvive a salvataggio, backup, file e fusione |
| `dati/due-dispositivi.ts` | lo stesso timer su due telefoni: i minuti si scrivono una volta sola |
| `dati/esempio.ts` | «Rimuovi dati di esempio» toglie solo l’esempio, di ogni versione |
| `dati/esporta-importa.ts` | i dati esportati in un file tornano indietro uguali |
| `dati/memoria-esaurita.ts` | che cosa si salva e in che ordine quando il browser non ha più spazio |
| `dati/memoria-limite.ts` | la memoria del browser resta entro il suo limite, e il registro non la riempie |
| `dati/niente-va-perso.ts` | nessuna strada svuota le Scoperte o altri dati da sola |
| `dati/registro.ts` | il registro tecnico di tutti i dispositivi, e l’avviso che il cloud è fermo |
| `dati/ripristino.ts` | eliminare tutto e ripristinare: l’altro dispositivo segue |
| `dati/versioni.ts` | i dati di cinque versioni passate si aprono, e quelli di oggi non rompono quelle |

### Cloud

| Prova | Che cosa controlla |
|---|---|
| `cloud/account.ts` | i dati di un account restano di quell’account |
| `cloud/annulla-e-fusione.ts` | annullare con più dispositivi, spazio pieno, rete e orologi storti |
| `cloud/backup-di-altri.ts` | i backup di un’altra persona non si leggono e non si mescolano |
| `cloud/calendario.ts` | calendario e cloud insieme, con tre dispositivi |
| `cloud/casi-limite.ts` | i problemi medi e minori della verifica di novembre 2026 |
| `cloud/due-versioni.ts` | un dispositivo con l’app di prima e uno con quella di adesso |
| `cloud/firebase-finto.ts` | rete che cade, errori e ritorni, con un Firebase finto |
| `cloud/fusione.ts` | più dispositivi insieme: niente si perde e niente risorge |
| `cloud/nel-tempo.ts` | tanti dati, versioni vecchie, backup, chiusure improvvise, vecchio indirizzo |
| `cloud/ponte.ts` | il second brain: che cosa parte, che cosa arriva |
| `cloud/ricarica.ts` | la pagina si ricarica da sola senza portare via niente |
| `cloud/senza-rete.ts` | l’app si apre senza rete, e con la rete è quella nuova |
| `cloud/silenzio.ts` | la sincronizzazione non disturba |

### Calendari

| Prova | Che cosa controlla |
|---|---|
| `calendari/google-e-outlook.ts` | i calendari nei due sensi, con Google e Microsoft finti |
| `calendari/intoppi.ts` | quando il calendario dice di no o non risponde |
| `calendari/sentinella.ts` | il server dei calendari da solo: permessi, cifratura, accessi |
| `calendari/server.ts` | l’app vera davanti al server vero, anche per le riunioni |
| `calendari/vecchio-indirizzo.ts` | collegare il calendario da github.io |

### Schermate

| Prova | Che cosa controlla |
|---|---|
| `schermate/adesso.ts` | la schermata Oggi sceglie l’attività giusta da mostrare |
| `schermate/campi.ts` | ora e data si aprono con un tocco |
| `schermate/clic.ts` | il dito colpisce quello che si vede, e ogni comando risponde |
| `schermate/gesto.ts` | il pannello si chiude trascinandolo, e dopo l’app risponde ancora |
| `schermate/giornata.ts` | sonno, pasti e attività fatte, e quando l’app lo chiede |
| `schermate/modalita.ts` | ogni pannello, aperto e chiuso in ogni modo, lascia l’app viva |
| `schermate/note-da-sistemare.ts` | una nota dopo l’altra, fino a svuotare l’elenco |
| `schermate/promemoria.ts` | le notifiche, dal lato dell’app |
| `schermate/scelte.ts` | una scelta toccata si vede e si sente |
| `schermate/scoperte.ts` | scrivere cosa funziona, cercarlo, modificarlo |
| `schermate/scorri.ts` | sfogliare di lato fra le schermate, e non farlo quando non è il gesto |
| `schermate/sezioni.ts` | cambiare sezione non ricarica la pagina |
| `schermate/stati.ts` | sopra, a fuoco e premuto: niente si taglia |
| `schermate/timer.ts` | quattro timer, che continuano anche a telefono chiuso |
| `schermate/tocco.ts` | bersagli grandi abbastanza, e meno movimento per chi lo chiede |

### Design

| Prova | Che cosa controlla |
|---|---|
| `design/angoli.ts` | gli angoli sono quelli di Apple, e non costano |
| `design/bordi.ts` | forme e bordi in ogni schermata, larghezza e tema |
| `design/colori.ts` | contrasto dei testi e dei controlli, e colori scritti una volta sola |
| `design/disegno.ts` | l’app resta fluida, e le scritte non si tagliano |
| `design/distanze.ts` | gli spazi seguono una scala sola |
| `design/doppioni.ts` | due comandi della stessa schermata non fanno la stessa cosa |
| `design/forme.ts` | le tre forme della schermata Oggi, una alla volta |
| `design/icone.ts` | un’icona, un significato |
| `design/icone-in-moto.ts` | le icone si muovono, e tornano a posto |
| `design/impronte.ts` | la struttura di ogni schermata è ancora quella |
| `design/larghezze.ts` | dieci larghezze, dal telefono piccolo al tablet |
| `design/misure.ts` | grandezze e raggi vengono solo dai token |
| `design/parole.ts` | i testi seguono «Le parole» di `docs/design.md` |

### Progetto

| Prova | Che cosa controlla |
|---|---|
| `progetto/forme-ripetute.ts` | nessun componente riscritto a mano, niente HTML nelle stringhe |
| `progetto/intestazioni.ts` | la memoria del browser non tiene file vecchi |
| `progetto/nomi-fissi.ts` | chiavi, database e indirizzi non cambiano |
| `progetto/pacco.ts` | `sito/` è quello che uscirebbe adesso dal build |
| `progetto/porte.ts` | due prove non hanno la stessa porta |
| `progetto/postino.ts` | il file del Worker dei promemoria è aggiornato |
| `progetto/radice.ts` | in rete va solo `sito/` |
| `progetto/riferimenti.ts` | chi nomina un file o una classe ne nomina una che esiste, e questo elenco è completo |

## Scriverne una nuova

Un file nella cartella del suo argomento, e una riga nell'elenco qui sopra. I pezzi comuni:

| In `comune/` | A che serve |
|---|---|
| `servi.ts` | il sito costruito, su una porta. Con `servi(0)` la sceglie il sistema |
| `lancia.ts` | il browser, chiuso verso l'esterno |
| `ferma.ts` | `ferma(p)` aspetta che la pagina sia ferma; `apriCon` la apre coi suoi dati |
| `conto.ts` | `ok('che cosa', vero, dettaglio)`, e quanti sono caduti |
| `orologio.ts` | `orologioFermo` e `orologioCheScorre`: l'ora la decide la prova |
| `parti.ts` | per dividere una prova lunga |
| `emulatore.ts` | Firebase vero in piccolo, e più dispositivi |

Deve poter cadere: prima di fidarsi si rompe apposta la cosa che controlla, e si guarda che
diventi rossa.

## Come si lanciano

**Prima si costruisce.** Le prove aprono `index.html`, che è generato: se il
sito costruito è vecchio, provano il codice di ieri e dicono che va tutto
bene. `prove/progetto/pacco.ts` è quello che se ne accorge, ma girarlo per secondo non
serve a niente — si costruisce e basta.

    npm install
    npm run build:nuovo    # tsc --noEmit && vite build → index.html + pacco/
    npm run prove          # tutte: meno di dieci minuti (in fila ne servivano novanta)

`npm run prove` è `node prove/tutte.ts`. **L'elenco non sta scritto da nessuna parte**:
una prova nuova è un file nuovo nella cartella del suo argomento e basta. Le librerie
che le prove si passano stanno in `prove/comune/`.

    node prove/tutte.ts                 tutte
    node prove/tutte.ts timer bordi     solo quelle
    node prove/tutte.ts cloud           una cartella intera
    node prove/tutte.ts --da pacco      da lì in avanti, per riprendere
    node prove/tutte.ts --insieme 3     quante alla volta
    npm run prove:svelte                quelle che non aprono un browser
    node prove/schermate/clic.ts        una da sola, mentre ci si lavora

**Come fa a essere veloce senza guardare di meno.**

- *Più d'una alla volta*, dalla più lunga. I tempi stanno in `strumenti/tempi.json` e li
  riscrive ogni passata intera verde.
- *Le più lunghe si dividono.* Nel file c'è scritto «si divide in N parti»: ogni parte
  conta gli stessi pezzi (schermate, capitoli) e fa i suoi, con porte sue
  (`comune/parti.ts`). Alla fine `tutte.ts` pretende che ogni pezzo sia stato fatto una
  volta sola: un pezzo perso è un rosso.
- *Si aspetta il fatto, non l'orologio* (`comune/ferma.ts`): la pagina è ferma quando non
  ha timer brevi in sospeso, animazioni in corso, richieste aperte, né cose che cambiano.
  Una prova nuova usa `ferma(p)`, non una pausa a occhio. Le pause vere restano dove **il
  tempo è la prova**: «dopo due minuti di silenzio», «in questo intervallo non succede niente».
- *Chi misura la fluidità gira da solo*, alla fine: nel file c'è scritto «gira da sola».

**Che cosa non lo è, e perché.** La prima idea era che le pause fossero quasi tutte tempo
buttato. Misurato: no. L'app ha davvero timer in sospeso fino a un secondo dopo l'avvio, e
una pausa più corta avrebbe smesso di vedere quello che fanno. Il limite è il processore:
ogni schermata costa più di un secondo di calcolo, e più prove insieme di così non lo
fanno finire prima. Provati e scartati, perché non danno niente: fermare l'aurora, tenere
l'app nella cache, un Chromium più leggero.

**Un rosso resta rosso.** Una prova caduta si rifà da sola per capire se è il codice o la
compagnia, e la passata lo dice, ma verde non diventa. Se una non parte, si interrompe o non
finisce, è rosso anche quello.

Di ognuna si stampa una riga, e di quelle che cadono le ultime dodici; il racconto
completo sta in una cartella temporanea, detta alla fine.

**Una porta per prova.** Ognuna alza un server su una porta fissa: due prove con la stessa
porta non possono girare insieme (`prove/progetto/porte.ts` se ne accorge). Se la porta è
rimasta giù da una passata interrotta, `tutte.ts` aspetta e riprova una volta.

Servono Node e Chromium (quelle di `progetto/` si accontentano di Node). Se Chromium sta in un posto suo:

    CHROMIUM=/percorso/di/chrome node prove/schermate/clic.ts
