# LifeMax per Android

Un'app React Native ed Expo che usa **lo stesso codice del sito**: schermate, testi, stile e dati
stanno in `../src` e si correggono una volta sola. Qui c'è quello che li fa vivere su un telefono.

## Come funziona

1. `piattaforma/mondo.ts` prepara una finestra: indirizzo, memoria, rete, eventi.
2. `avvio.js` importa `../src/main`. Il codice del sito monta la sua pagina come sempre, ma la pagina è
   quella di `pagina/nodi.ts`: nodi, attributi ed eventi, senza disegno.
3. `pagina/stile.ts` calcola lo stile di ogni elemento con i CSS di `../src/stile`, che
   `strumenti/foglio.mjs` mette in `pagina/foglio-generato.ts`.
4. `pagina/Proiezione.tsx` disegna ogni elemento con una **vista nativa**. Non c'è nessun browser
   dentro l'app.
5. `App.tsx` porta i tocchi, la tastiera e il tasto Indietro dentro alla pagina.

Si è scelto così, e non di riscrivere 89 schermate, perché due copie divergono: qui una funzione nuova
del sito arriva nell'app da sola. **Costo:** `pagina/` è codice nostro da mantenere, e un CSS che il
motore non conosce va insegnato lì.

| Cartella | Che cosa contiene |
|---|---|
| `pagina/` | nodi, selettori, stile, misure, movimento, proiezione |
| `piattaforma/` | quello che nel browser c'era già: memoria, file, suoni, notifiche, accesso, rete |
| `prove/` | il confronto col sito |
| `strumenti/` | chi scrive i file generati |

## Lavorarci

    npm install
    npm run foglio          # dopo aver toccato src/stile o src/index.html
    npm run tipi
    npx expo run:android    # su un telefono collegato o un emulatore

Il sito che cambia non rompe l'app in silenzio: `.github/workflows/android.yml` la ricostruisce.

## Le prove

    node prove/misura-sito.ts misure              # il metro: ogni elemento del sito, in 101 scene
    node prove/stile.ts misure                    # lo stile calcolato è quello del browser?
    node prove/posti.ts pacco-web misure          # ogni elemento sta dove sta nel sito?
    node prove/telefono.ts misure foto            # lo stesso, su un Android

## Far uscire una versione

Si alza `version` (e `versionCode`) in `app.json`, si scrive `NOVITA.md` e si pubblica: la Release la crea
GitHub. La chiave della firma sta nei segreti della repo, mai nei file.
