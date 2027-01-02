/* I TESTI CHE NELL'APP DICONO UN'ALTRA COSA. Il sito parla del browser e di ricaricare la pagina; qui non
   esistono né l'uno né l'altra. Si cambiano mentre l'app si costruisce (babel.config.js), così i testi
   restano scritti una volta sola, in ../src. `prove/parole.ts` è rossa se un testo del sito cambia e la
   sua riga qui non lo trova più, o se ne nasce uno nuovo che parla di browser. */
const PAROLE = [
  ['spazio del browser', 'spazio del dispositivo'],
  ['impostazioni del browser', 'impostazioni di Android'],
  ['memoria del browser', 'memoria dell’app'],
  ['Nuova versione di LifeMax. Ricarica la pagina per', 'Nuova versione di LifeMax. Aggiorna l’app per'],
  ['Riprova. Se succede ancora, apri LifeMax nel browser, non dalla schermata Home.', 'Riprova.'],
  ['Accesso non disponibile da questo indirizzo', 'Accesso con Google non ancora attivo'],
  ['Apri LifeMax da ', 'L’app Android non è ancora nel progetto Firebase. I dati restano su questo dispositivo. Per usare il cloud, apri '],
  ['Riprova più tardi. I dati restano su questo dispositivo.', 'Serve Google Play Services aggiornato. I dati restano su questo dispositivo.'],
  ['Cloud non disponibile in questo browser.', 'Cloud non disponibile.'],
  ['Ricarica la pagina. Se il problema continua, aggiorna il browser.', 'Chiudi e riapri l’app. Se il problema continua, aggiornala.'],
  ['ha usato questo browser', 'ha usato questo dispositivo'],
  ['Questo browser non supporta le notifiche. Prova con un altro browser.', 'Le notifiche non sono disponibili su questo dispositivo.'],
  ['Registro non disponibile. Ricarica la pagina.', 'Registro non disponibile. Chiudi e riapri l’app.'],
  ['una versione più recente di LifeMax. Ricarica la pagina.', 'una versione più recente di LifeMax. Aggiorna l’app.'],
  ['questo browser blocca il salvataggio dei dati', 'il dispositivo blocca il salvataggio dei dati'],
  ['Collegamento a Google non riuscito. Ricarica la pagina e riprova.', 'Collegamento a Google non riuscito. Chiudi e riapri l’app, poi riprova.'],
  ['Il browser ha bloccato la finestra di Google. Consenti i popup e riprova.', 'La finestra di Google non si è aperta. Riprova.']
];
/* non si vedono nell'app, e perché */
const FUORI = [
  ['schermi/Lab.tsx', 'il laboratorio non c’è'],
  ['nuvola/trasloco.ts', 'il trasferimento da github.io non c’è'],
  ['sw/', 'il service worker è solo del sito'],
  ['Il browser non accetta la chiave pubblica', '«Server delle notifiche» non c’è'],
  ['aprilo nel browser con', '«Server delle notifiche» non c’è'],
  ['Su iPhone i promemoria', 'l’app è per Android']
];
const parola = (t) => { for (const [da, a] of PAROLE) if (t.includes(da)) t = t.split(da).join(a); return t; };
module.exports = { PAROLE, FUORI, parola };
