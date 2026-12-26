# Il design di LifeMax

Questo file esiste perché una scoperta fatta misurando: il foglio di stile
dichiarava **tredici pesi tipografici** e il browser ne disegnava **due**.
Nessuno aveva sbagliato niente — semplicemente non c'era un posto dove fosse
scritto quanti pesi ha LifeMax, e in tre anni di modifiche i numeri si sono
moltiplicati uno alla volta, ognuno ragionevole da solo.

Da qui in poi c'è scritto. Quello che sta qui vale più di qualsiasi consiglio
di design che arrivi da fuori: se una regola esterna dice il contrario di
questo file, ha ragione questo file, o si cambia questo file per primo.

## Che cosa è questa interfaccia

**È una superficie da usare, non da guardare.** Serve a portare a termine un
compito: scegliere cosa fare adesso, far partire un timer, spuntare una cosa,
chiudere la giornata. Chi la apre non è venuto ad ammirarla — la apre venti
volte al giorno, spesso di corsa, spesso stanco, a volte con una mano sola
camminando.

Ne discende una gerarchia che decide ogni caso dubbio:

1. **si legge a colpo d'occhio** — la risposta prima della domanda
2. **è sempre la stessa** — la stessa cosa nello stesso posto con lo stesso nome
3. **rispetta le abitudini del telefono** — non si inventano gesti nuovi
4. **e solo dopo: è bella** — la personalità sta nei dettagli precisi, non nell'effetto

Chi la usa ha **bassa coscienziosità, alta apertura, ADHD**. Ogni elemento in
più è una via d'uscita legittima dalla cosa che stava facendo. Non si aggiunge
niente «per dare vita alla pagina».

## Come si decide

Da head designer esigente: ogni scelta si regge su una regola, e la regola si
nomina. Se due si contraddicono vince quella che fa capire prima cosa fare.

| tema | regola | qui vuol dire |
|---|---|---|
| spazi | griglia a 4 e 8; prossimità e regione comune (Gestalt) | dentro un gruppo c'è sempre meno spazio che fra gruppi |
| griglia | sistemi a griglia (Müller-Brockmann) | stesso margine e stessa linea di partenza del testo ovunque |
| caratteri | scala tipografica (Bringhurst) | pochi gradini che si riconoscono, mai mezzi pixel |
| cornici | raggi concentrici; figura e sfondo (Gestalt) | prima separa lo spazio, poi il fondo, per ultima la linea |
| contrasto | WCAG 2.2: 1.4.3 testo 4,5:1 (3:1 da 24px, o 18,5 grassetto), 1.4.11 controlli e grafici 3:1, 1.4.1 mai solo il colore, 2.5.8 bersagli 24×24 | minimi, non obiettivi |
| movimento | WCAG 2.2.2: oltre 5 secondi si deve poter fermare | niente si muove all'infinito da solo |
| colore | luminosità percepita (OKLCH); contrasto di quantità (Itten) | le categorie pesano uguale, l'accento è poco e quindi si nota |
| vuoti | Nielsen Norman Group, «Designing Empty States» | dire lo stato, insegnare qualcosa, dare la strada: un tasto solo |
| quantità | legge di Hick, carico cognitivo | quello che non aiuta a decidere si toglie |

I numeri WCAG e le tre regole dei vuoti sono stati riletti alla fonte il 23
dicembre 2026. La griglia a 4/8 (Material) e il minimo di 11 (Apple) no: quelle
pagine non si aprono senza JavaScript. Valgono come convenzione, non come
citazione.

**Prima di mostrare una schermata la si boccia**: a occhi socchiusi si vede
ancora una cosa sola? In grigio la gerarchia regge? I pezzi dello stesso tipo,
messi in fila, sembrano fratelli? Togliendone uno, manca?

## Le misure

Stanno in `src/stile/base.css`, una volta sola, e `prove/design/misure.ts` legge il
foglio e si ferma su quello che è fuori.

    spazi      2 · 4 · 8 · 12 · 16 · 24 · 32 · 40        --s0 … --s7
    caratteri  11 · 12 · 13 · 15 · 16 · 17 · 20 · 26 · 34 · 62
               micro nota voce testo nome titolo sezione grande display eroe
    interlinea 1,1 · 1,25 · 1,45       fra lettere  -0,03 · -0,02 · 0
    cornici    1px divide, 2px è un controllo o una cosa scelta

- Dentro una scheda 16. Fra due blocchi di una schermata 16, fra le schede di
  uno stesso gruppo 12, prima di un titolo di gruppo 24.
- 16 è la misura di quello che scrivi: il campo e il nome nell'elenco.
- Chi esce dalla scala porta il motivo nella regola: `/* misura: … */`.
  Griglie orarie, grafici e miniature sono esenti: lì la misura è il dato.

## Il passato si può sempre aprire

LifeMax è anche un diario. Una finestra («14 giorni», «8 righe») è una scelta
di partenza, mai un muro: accanto c'è la strada per il resto (`sfogliaTempo`,
«Mostra tutte», «Primo giorno»). Quello che non è più negli elenchi sta nel
Diario, nel suo giorno, smorzato, con «Rimetti» accanto: è storia, non una
cosa da fare, e non deve pesare come una.

## La scala dei pesi

    --peso-testo:    400    il testo
    --peso-forte:    600    quello che va notato dentro al testo
    --peso-titolo:   750    titoli, etichette, numeri
    --peso-display:  850    i numeri grandi, il tempo del timer

Quattro, e non uno di più. Il numero scritto a mano nel foglio non si usa:
si usa il token.

**Perché quattro e non tredici.** Misurato in pagina, la stessa frase a tutti
e tredici i pesi che c'erano: 400 e 500 escono larghe uguali, e da 550 a 850
escono tutte larghe uguali. Fra 620 e 650 non c'è nessuna differenza che un
occhio possa vedere, nemmeno dove il font è variabile. Tredici numeri
raccontavano una gerarchia che sullo schermo non esisteva.

`<b>` e `<strong>` nascono a 700 nel foglio del browser: sono riportati a
`--peso-titolo`, se no in mezzo alla prosa c'è un peso fuori scala.

## I raggi

    --r-1: 8px    --r-2: 12px    --r-3: 18px    --r-tondo: 99px

e in modalità compatta 6 / 10 / 14. Ogni regola usa un token. Per
mesi questa pagina ha detto «non c'è un solo raggio scritto a numero» e ce
n'erano un'ottantina, con `--r-2` e `--r-3` ridefiniti più sotto: adesso lo
conta `prove/design/misure.ts`.

A schermo se ne vedono quaranta valori diversi, e non è un difetto: la forma
degli angoli è la **curva continua di Apple**, disegnata in pixel da
`forma.js` sulla misura vera di ogni elemento, che riscrive il `border-radius`
al 99% perché l'arco resti dentro al ritaglio. Più lo schiacciamento che fa il
browser sugli elementi troppo piccoli per il loro raggio.

## L'identità visiva

Il difetto di partenza l'ha detto chi la usa: **«la UI di questo sito è troppo
AI slop»**. Aveva ragione, e le skill di design lo dicono con dei nomi:

| il «tell» | dove stava |
|---|---|
| il gradiente viola→blu, *«the most common AI design fingerprint»* | il tasto «+», il logo, ogni tasto pieno |
| il kit di schede SaaS: riquadri identici, stessa ombra sotto a ognuno | tutte le schede |
| l'etichetta in MAIUSCOLETTO SPAZIATO sopra a ogni titolo | undici punti |
| le lavate di gradiente come decorazione | la scheda dell'andamento |
| l'alone colorato sotto al logo | la barra laterale |

**L'accento è il blu di Kubo, e fa una cosa sola.** La marca è la mascotte:
il blu delle sue antenne e dei suoi piedi (`--azione`, `#0151e3`) è il tasto
principale, identico nei due temi, col bianco sopra a 6,4:1. Piatto, senza
gradiente, e **al 10% della schermata**: un pieno per schermata, la linea
attiva, Kubo. Mai un fondo grande, mai un'intestazione blu. Le parole, i
fondi e le linee sono grigi senza tinta: vedi «Il colore». Prima l'accento è stato un petrolio, poi un indaco
che sembrava una nona area; le aree si sono spostate perché il blu non fosse
di nessuna (Studio adesso è viola-ardesia).

**Le cifre hanno un carattere loro.** Un graziato di sistema — New York sugli
Apple, Cambria o Georgia su Windows, Noto Serif su Android — sul tempo del
timer, sui numeri grandi, sui titoli di schermata. Zero byte scaricati, su un
progetto dove questa settimana ne ho tolti seicentododici.

È l'unico posto in cui questa interfaccia alza la voce, ed è il posto giusto:
misurare è quello che fa. Non su tutte le cifre — quelle dentro a un elenco
restano nel sans, se no non è più un accento, è un tema.

**Una scheda non galleggia.** L'ombra `--e2` è di una cosa staccata dalla
pagina; sotto a ogni scheda voleva dire che tutto galleggiava allo stesso
modo, cioè che niente galleggiava. Una scheda sta *sulla* pagina: la separa un
filo. L'ombra resta dov'è un'informazione — questa cosa sta sopra a quella, e
sotto ci torni.

## Le icone

Le disegniamo noi, tutte, in un programma solo: `strumenti/segni/disegna.ts`. Prima
erano due famiglie accostate, 64 a mano e 39 di Lucide, con misure e curve diverse.
Lucide così com'è è stata provata il 25 dicembre 2026 e scartata da chi usa l'app.

**Il disegno**

- Nate per 11 e 13 px, le misure più usate, e poi ingrandite. A 13 px la linea è 2,3
  unità su 24: due linee vicine stanno ad almeno 4,2, se no si impastano.
- Linea sola. Un angolo solo, con la curva dell'app. Le cose uguali sono lo stesso pezzo.
- Il centro si controlla a occhio e non solo col compasso: il primo bersaglio di
  «Oggi» era centrato nei numeri e storto da vedere.
- **Un'icona, una cosa.** Lo tiene fermo `prove/design/icone.ts`, che legge i nomi delle
  voci: Andamento e Riepilogo avevano lo stesso disegno.
- L'icona di un'area non scende sotto 13: può essere una figura fitta.
- Prima di entrare, un'icona si mostra **senza nome** a chi non sa che cos'è. Se dice
  un'altra cosa, si cambia idea, non si ritocca.

**Due stati**

- In barra, linguette e interruttori l'icona ha una forma a riposo e una accesa, che
  resta: la freccia piantata nel bersaglio, il sole pieno. Così la voce attiva non si
  riconosce solo dal colore (WCAG 1.4.1).
- **Accesa vuol dire una piccola parte piena o in più.** A riposo il pieno non c'è mai:
  sembrerebbe selezionata.
- Le azioni (esporta, elimina, salta) si muovono e tornano com'erano: se restassero
  accese sembrerebbero ancora in corso.

**Il movimento** (`src/gesti/icone.ts`)

- Si muove la parte che dice che cosa fa, non tutta l'icona. Una freccia corre sulla sua
  linea, dove punta: in «Abitudini» le due frecce si scambiano il posto lungo l'anello.
- Una breve rincorsa, il gesto, l'assestamento. Nessun pezzo salta: si parte da dove ci
  si trova, anche cambiando idea a metà.
- Una alla volta, solo dopo un tocco, mai all'apertura di una schermata e mai in ciclo.
  Chi si spegne ci mette 200 ms, senza scena.
- Con «Animazioni» spente o «riduci movimento» lo stato cambia lo stesso, da fermo.
- **Costo:** durano da 0,7 a 1,2 secondi. Nielsen Norman Group consiglia 100–500 ms, e
  Apple di non animare quello che si tocca spesso. È una scelta di chi usa l'app; in
  cambio la pagina cambia subito e non aspetta mai l'icona.
- **Costo:** ogni icona nuova va disegnata, invece che presa già pronta.

## Le illustrazioni

Una famiglia sola (`src/grafica/Illustrazioni.tsx`), nata dal sole di «Oggi» e dai
foglietti delle attività. Compaiono dove **una sezione intera** è vuota; un
vuoto piccolo dentro a una scheda resta una riga di testo.

- Niente contorni spessi: le forme si staccano per strati di carta. Una serie
  coi contorni grigi da 3 è stata disegnata e bocciata da chi usa l'app:
  sembravano icone ingrandite.
- Due scene: una mensola dritta, o i foglietti (storti, o tondi per timer e
  luna). Le onde di carta sotto agli oggetti sono state tolte: non piacevano.
- **Una cosa sola colorata**, piena, con la luce da in alto a destra: d'oro se
  parla del giorno, blu se è da fare.
- Entrano e si fermano (WCAG 2.2.2).
- Sotto: che cos'è, che cosa farci, al massimo un tasto. Lo scrive `vuoto()`.

## Il colore

**Una fonte sola: `src/stile/token.css`.** Fuori da lì non si scrive un
esadecimale né un `rgb()`, e `prove/design/colori.ts` lo controlla. Tre piani:
primitive (i colori veri, `--blu-50`), semantici (il mestiere, `--azione`,
`--testo-2`: gli unici che cambiano fra chiaro e scuro) e componenti (le
scelte di un pezzo, `--campo-bordo`, `--timer-anello`). I valori e le loro
ragioni stanno in `docs/revisioni/mascotte/colore/kubo/rapporto-brand-kubo.md`.

Un colore, un significato:

| colore | vuol dire | dove |
|---|---|---|
| blu di Kubo | agisci | il tasto principale (uno per schermata), il fuoco, la linea dell'ora |
| blu tenue + parola blu | scelto | chip, voti, giorni, voce di navigazione: **tonale, mai pieno** |
| smeraldo | fatto | la spunta fatta, le barre di quello che hai fatto. Arriva DOPO il tasto |
| oro | ricompensa | la serie e la fiamma, gli XP, la costanza, la festa |
| rosso | distrugge | «Elimina» e «Cancella tutti i dati», ovunque compaiano, e il tasto della domanda di conferma. «Scarta» (si annulla), «Scollega» e «Termina l'abitudine» non cancellano niente: neutri |
| colore dell'area | categoria | solo il segno o il puntino accanto al nome. Mai il fondo di una scheda |

**Non c'è un colore d'attenzione.** In ritardo, mancata, scaduta sono neutri
— grigi, con la parola e l'orologio. Un giallo d'avviso sarebbe l'oro della
ricompensa usato per un rimprovero, e per una testa ADHD una lista che si
accende di rosso è un rimprovero.

Ogni colore ha due o tre varianti che non sono intercambiabili: la linea
(`--azione-linea`, `--successo`: ≥ 3:1) e la parola (`--azione-testo`,
`--successo-testo`: ≥ 4,5:1). Confonderle è già successo: un «+10» verde
scritto col colore delle linee faceva 2,89:1.

I controlli hanno una linea loro, `--linea-controllo`, a 3:1 su ogni
superficie: il bordo dei campi, il cerchio della spunta, l'interruttore
spento. La linea che divide (`--linea-decor`) è un'altra cosa e può essere
leggera. Il segnaposto ha un colore esplicito (`--testo-3`, ≥ 4,5:1).

**I grigi non hanno tinta.** La carta era gialla e la notte era blu, e un grigio
tinto sporca i colori vicini (contrasto simultaneo, Albers). Una famiglia sola,
`--grigio-NN`, per i due temi.

- **Chiaro**: pagina `#f6f6f6`, schede bianche. La differenza è poca (1,08:1),
  quindi la scheda tiene un'ombra leggera.
- **Scuro**: una sfumatura ferma, dal grigio quasi nero in cima al nero. Al buio
  le ombre non si vedono: chi sta sopra è più chiaro, un gradino alla volta.
  Niente fondi pieni color pagina sopra alla sfumatura: la tagliano. Quello che
  resta fermo mentre si scorre è una superficie.

**Le otto aree pesano quasi uguale.** Un'area che contrasta il doppio di
un'altra sembra più importante, e non lo è (contrasto di quantità, Itten): da
3,5 a 5,1 nel chiaro, da 6,3 a 10,7 nello scuro. Le luminosità sono sfalsate di
poco apposta: identiche, chi vede poco il verde confondeva Associazioni e
Founder (0,8 di distanza in OKLab; adesso la coppia più vicina è a 6,2). Non
basta a distinguerle sempre, e non serve: un'area porta **sempre** anche il suo
segno e il suo nome (WCAG 1.4.1). Il colore da solo non dice mai niente.


## Le parole
I testi dell'app seguono ISO 24495-1, le guide di Google, Microsoft e Apple e
«Scrivere chiaro» della Commissione europea. Le controlla `prove/design/parole.ts`,
anche nelle pagine Info, Privacy e Chiavi.

- **Un'idea per frase**, la più importante per prima. Si nomina la cosa: niente
  «questa», «di là», «qui sotto».
- **L'app non dice «io».** «Backup non creato», non «non riesco a salvare». Le
  parole di chi la usa («Non avevo abbastanza energia») restano sue.
- **Un errore dice cosa è successo e poi cosa fare.** Niente colpe, niente
  battute, niente codici da soli.
- **Un tasto è un verbo preciso.** «OK» solo negli avvisi che informano.
- **Forma neutra**: «Mantenere la concentrazione», non «restare concentrato».
- **Niente gergo**: punti (non XP), concentrazione (non focus), sigle spiegate.
- **I puntini solo per quello che è in corso** o per un testo tagliato.
- Maiuscola solo la prima lettera, ma sempre: anche una scelta o un valore da soli
  («Sì», «Spenti»). Dentro a una frase o sotto a un numero restano minuscoli.
- Niente «&», «/» e frecce nei percorsi: «vai in Impostazioni e tocca «Importa dati»».

| Si dice | Non si dice |
|---|---|
| attività | azione, cosa, task |
| nota | pensiero, cattura |
| backup | copia, copia di sicurezza |
| Ripristina; Ripeti (dopo un Annulla) | rimetti, riprendi, recupera |
| Elimina: sparisce dagli elenchi, resta nel Diario | cancella |
| Rimuovi: via da qui, la cosa esiste ancora | togli |
| Fine giornata, Bilancio della settimana | review |
| Accedi, Esci, Accesso come | connesso, disconnesso |
| non completata | non riuscita, mancata |

Dove le guide si contraddicono: Microsoft ammette «noi» e i puntini sui comandi,
Apple e Google no. Vale la più severa.

**Le righe già scritte nel Diario non si riscrivono.** Dove il codice le
riconosce dalle parole (`diario()`, `senzaInventati()`), deve capire le vecchie
e le nuove.
## I comandi

**Uno pieno per schermata.** Pieno vuol dire: questa è la cosa che sei venuto
a fare qui. Se ce ne sono due, non ce n'è nessuno.

- `.btn-primario` — l'azione della schermata. Uno.
- `.btn-tonale` — salva un blocco dentro una schermata più lunga. Stessa
  forma, stessa misura, stesso posto: alza meno la voce.
- `.btn-ok` — verde, la conferma che chiude qualcosa.

Su «Rituali» ce n'erano quattro pieni insieme: «Come sempre», «Salva», «Ho
finito», «Concludi la giornata». Adesso pieno è solo quello che chiude il
rituale.

## La spunta, i messaggi, il primo avvio

- **La spunta è una sola**: cerchio da 24, bersaglio da 44, a sinistra del
  nome. In Oggi, in Da fare, nei passi, nelle abitudini. Chi è diviso in passi
  ha allo stesso posto un anello che dice a che punto è: non si spunta in un
  colpo, e i nomi dell'elenco restano incolonnati.
- **I messaggi stanno dove arriva la mano**: in basso sul telefono, sopra la
  barra; in alto sul computer. Mai sopra la navigazione.
- **Un rituale ha un nome solo**: Piano del giorno, Sonno e pasti, Check-in,
  Fine giornata, Bilancio della settimana. Vale per la porta in Oggi, il tasto,
  il pannello, il diario e la notifica.
- **Il primo avvio usa i pezzi dell'app**: tasti piatti, stessi raggi, stessa
  carta. La festa in fondo resta, fatta dalla spunta e dai coriandoli.

## La misura dei campi e dei bersagli

- **Un campo che si tocca è da 16px**, mai meno: sotto, Safari su iPhone
  ingrandisce la pagina quando il campo prende il fuoco e non la rimette a
  posto. Etichette e valori della stessa riga stanno a 15.
- **Un comando è almeno 24×24, e 44 col dito.**
- **A 320px il contenuto si dispone**: niente nomi tagliati, niente etichette
  scritte sopra al loro valore (è anche quello che si vede con lo zoom).
- **Un cerchio è `corner-shape: round`.** L'angolo continuo vale per tutto il
  resto, e su un raggio del 50% fa un quadrato smussato.
- **Quello che è fatto si smorza col colore, non con l'opacità**: a `.6` la
  scritta scendeva a 2,7:1.

Le controlla `prove/strumenti/foto.ts`, che apre ogni schermata e ogni pannello.

## Il testo

- `text-wrap: pretty` su tutto il corpo. Tocca solo l'ultima riga di un blocco
  che va a capo, e toglie le parole rimaste sole in fondo: erano sessanta.
- `text-wrap: balance` sui titoli, che su due righe le divide a metà.
- **La misura: `max-width: 52ch`** sulla prosa. Il numero è misurato, non
  scelto: `ch` è la larghezza dello zero, che qui è il 45% più largo della
  lettera media, quindi 64ch tenevano ancora 84 caratteri. 52ch ne tengono
  settantasei, che è il punto oltre il quale l'occhio non ritrova più da solo
  l'inizio della riga dopo.

## I tempi del movimento

    --d-scatto    40ms   lo sfalsamento fra un elemento e il successivo
    --d-svelto   150ms   si chiude un pannello, si scambia una scritta
    --d-cambio   250ms   si cambia pagina o sezione, scorrono le linguette
    --d-esce     350ms   un pannello si chiude, un avviso se ne va
    --d-entra    400ms   un pannello si apre
    --d-momento  500ms   il momento che vale: l'anello del timer che parte

La regola per sceglierli: **si guarda cosa fa il movimento, mai quale numero è
più vicino.** Un cambio di pagina è un cambio di pagina e dura 250ms, che il
numero di prima fosse 380 o 240. Se un valore non corrisponde a nessun uso
della scala, si lascia stare.

**Chi apre ci mette più di chi chiude.** Aprire è un invito, chiudere è
togliersi di mezzo. Il pannello entra in 400ms e se ne va in 350.

Erano lenti i cambi di schermata: 380ms per una pagina, 340 per una sezione, e
la griglia 550ms con 55 di sfalsamento — l'ultima scheda si posava dopo
**825ms**. In un'app che si apre venti volte al giorno, e per una testa che
corre, è un pedaggio pagato venti volte. Adesso l'ultima si posa a **450ms**.

Una cosa era già giusta prima di andarla a guardare: `--ease-out` qui vale
`cubic-bezier(.22, 1, .36, 1)`, che è alla virgola la curva che quella scala
chiama `--ease-smooth-out` e usa come predefinita.

## Il movimento

Si muove solo quello che dice qualcosa. Ogni animazione è stata misurata, non
sentita: un'aurora sfocata dietro a elementi che si muovevano portava l'app a
**18,7 fps**, e non si vedeva (massimo 3 su 255 di differenza). È stata tolta.

Le regole che ne restano, tutte pagate con un bug vero:

- niente `filter` su un genitore di cose che si animano — decompositano i
  figli e ogni fotogramma si ridisegna da capo
- niente immagini generate per fare un bordo — su Android la scheda grafica
  finiva la memoria delle texture e mostrava rettangoli di memoria sporca
- niente maschere più alte di mezzo schermo, per lo stesso motivo
- niente letture del layout in mezzo a un'animazione
- **niente velature sotto ai cambi di pagina**, che la scala dei tempi
  suggerisce: è la cosa che mandava l'app a 18,7 fps. Una regola di stile non
  batte una misura.
- «Effetti» ha tre gradini fino a **minimi**, che spegne tutto. Non è
  un'impostazione di comodo: è lo strumento con cui si è trovata la causa dei
  rettangoli grigi, e resta lì per la prossima volta.

## Il suono

Tredici voci, una per tipo di gesto, tutte in Web Audio senza un file. Il
suono conferma il tocco, non lo commenta: dura meno di 120ms e non copre mai
la voce di sistema.

## Chi ha l'ultima parola

Le prove in `prove/` non sono controlli di qualità: sono **il sistema di
design scritto in forma eseguibile**. Il contrasto lo decide `colori.js`, la
griglia `spazi.js`, un'icona una cosa `segni.js`, gli stati `stati.js`, gli
angoli e i bordi `bordi.js` su 312 schermate, le dieci larghezze
`larghezze.js`.

`prove/strumenti/rapporto-design.ts` è l'unico che non giudica: conta quanti valori diversi usa il
sistema e stampa un rapporto da leggere.

**Se un consiglio di design fa diventare rossa una prova, non è il consiglio a
vincere e non è la prova: è una domanda da portare a chi decide, con i due
numeri davanti.**

## Due cose imparate contando

Vale la pena tenerle qui, perché tutte e due sembravano difetti gravi e non lo
erano.

**«Quarantuno raggi diversi, sistema incoerente.»** Falso: 152 regole su 152
usano un token, la dispersione la fa `forma.js` apposta.

**«Ottantaquattro caratteri per riga sul diario.»** Falso: il blocco è largo
390px e ne tiene sessantasette. Era lo stimatore a sbagliare — divideva
l'altezza per l'interlinea invece di contare le righe vere.

Un numero grosso non è una diagnosi. Prima di scrivere «incoerente» si va a
vedere da dove viene.
