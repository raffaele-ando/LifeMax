# In che cosa l'app è diversa dal sito

Schermate, pannelli, testi, stile, dati e regole sono **gli stessi file** di `../src`. Quello che non
è scritto qui deve essere uguale.

| Che cosa | Nell'app | Perché |
|---|---|---|
| Carattere | Roboto, quello del telefono | è quello che usa anche il sito aperto su Android |
| Angoli | arco di cerchio invece della curva continua | Android non la disegna; in diagonale toglie la stessa punta, cambia di meno di un pixel |
| Vetro sfocato della barra | tinta piena del tema | sfocare a ogni fotogramma scalda i telefoni |
| Ora, data | i selettori di Android | come fa già il browser del telefono |
| Scelte (area, durata…) | una finestra dell'app con l'elenco | idem |
| Promemoria | li programma il telefono, per dieci giorni avanti | arrivano senza rete e ad app chiusa, quindi non serve il Worker |
| «Server delle notifiche» in Promemoria | non c'è | vedi sopra |
| Accesso con Google | la finestra di Android | |
| Esporta dati | Android chiede dove mettere il file | |
| Versione nuova | l'app avvisa e apre il download | un'app installata non si ricarica da sé |
| Tasto Indietro | chiude il pannello, poi torna alla schermata di prima | è la regola di Android |
| Trasferimento da github.io | non c'è | riguarda solo il sito |
| Laboratorio | non c'è | deciso insieme: serve a confrontare stili, resta sul sito |
| Scorciatoie da tastiera e passaggio del mouse | non ci sono | |
| Testi che nominano il browser o la pagina da ricaricare | parlano dell'app e di Android | elenco in `parole-app.js`, controllato da `prove/parole.ts` |
