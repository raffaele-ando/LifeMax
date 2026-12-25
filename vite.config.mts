/* IL BUILD, UNO SOLO.

   Prima erano due: `costruisci.mjs` con esbuild per il sito, e Vite in
   modalità libreria per l'isola React. Due motori vogliono dire due posti
   dove una regola può essere diversa — e infatti l'isola per un giro intero
   è finita nel pacco in versione di sviluppo senza che nessuno lo notasse.
   Adesso è Vite e basta.

   `base: './'`, perché il sito non sta alla radice del dominio ma sotto
   /LifeMax/: un indirizzo assoluto come /pacco/x.js là non esiste.  */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';

const QUI = dirname(fileURLToPath(import.meta.url));

/* IL SERVICE WORKER HA UN INDIRIZZO CHE NON PUÒ CAMBIARE: `sw.js`, accanto alla pagina.
   I telefoni lo cercano lì, e controlla solo le pagine al suo livello o sotto. Per
   questo non passa dal pacco (che mette l'impronta nel nome): si tolgono i tipi e
   lo si scrive intero, coi suoi commenti. */
const serviceWorker = {
  name: 'lm-service-worker',
  apply: 'build' as const,
  async generateBundle(this: { emitFile(f: { type: 'asset'; fileName: string; source: string }): string }) {
    const via = resolve(QUI, 'src', 'sw', 'sw.ts');
    const { code } = await transform(readFileSync(via, 'utf8'), { loader: 'ts', target: 'es2019', charset: 'utf8' });
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: '/* GENERATO da src/sw/sw.ts */\n' + code });
  }
};

export default defineConfig({
  root: resolve(QUI, 'src'),
  publicDir: resolve(QUI, 'public'),
  base: './',
  plugins: [react(), serviceWorker],
  build: {
    /* SI COSTRUISCE IN `sito/`, e in rete va solo quella cartella: Cloudflare
       la legge da wrangler.jsonc, il vecchio indirizzo da
       .github/workflows/pagine.yml. Prima usciva nella radice, e per non
       pubblicare un documento di lavoro bisognava ricordarsi di escluderlo.
       La cartella è tutta del build: si svuota ogni volta. */
    outDir: resolve(QUI, 'sito'),
    emptyOutDir: true,
    /* i telefoni di qualche anno fa: la stessa scelta del build di prima */
    target: 'es2019',
    /* MA LO STILE NON SI TRADUCE, e queste due righe valgono un bug vero.

       `cssTarget` senza un valore suo prende quello di `target`, e a quel
       punto il CSS che quei browser non conoscono non viene tradotto: viene
       TOLTO. `esnext` vuol dire «non toccarlo» — questo foglio è scritto a
       mano per i browser di questa app, e i prefissi `-webkit-` se li porta
       già dietro dove servono.

       E il minificatore è esbuild e non lightningcss (che in Vite 8 è
       quello di serie). Lightningcss guarda `backdrop-filter` e
       `-webkit-backdrop-filter` scritti uno sotto l'altro, decide che sono
       la stessa dichiarazione due volte, e ne tiene UNA: quella col
       prefisso. Su Chrome, che l'alias col prefisso non ce l'ha più, il
       vetro della barra e della colonna spariva — cioè metà dell'aspetto
       dell'app — e insieme se ne andavano `inset` e `grid-row`. Nessun
       errore, nessun avviso: il sito esce e si vede diverso.
       L'ha trovato `prove/design/disegno.ts`, che conta le sfocature e ne ha
       trovate zero dove ne aspettava trentotto. */
    cssTarget: 'esnext',
    cssMinify: 'esbuild',
    assetsDir: 'pacco',
    sourcemap: true
  }
});
