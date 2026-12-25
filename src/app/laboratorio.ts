/* IL LABORATORIO DEL DESIGN, caricato solo quando si apre. */
import type { ComponentType } from 'react';

/* ============================================================
   VISTA: DESIGN LAB — dieci vestiti per gli stessi elementi
   ============================================================
   Il foglio di stile del laboratorio si carica SOLO qui, la prima
   volta che si apre la pagina: le altre pagine non lo scaricano
   nemmeno. E ogni sua regola è annidata sotto #lab-demo o
   #lab-scelta, quindi anche restando in memoria non può toccare
   niente fuori da questa stanza. */

/* IL LABORATORIO SI CARICA QUANDO LO APRI, NON PRIMA.
   Sono sessantun kilobyte di codice e settantacinque di stile per una
   schermata in cui non entra quasi nessuno, e finora venivano scaricati e
   analizzati a ogni avvio dell'app — su un telefono, ogni volta, per
   niente.
   Prima erano uno `<script>` e un `<link>` costruiti a mano, coi nomi dei
   file presi da `window.LM_PACCO` — una tabella che scriveva il build,
   perché quei nomi hanno l'impronta del contenuto dentro. Adesso è un
   `import()`: Vite lo riconosce, mette quel codice e quello stile in un
   pezzo a parte, e del nome col trattino si occupa lui. Una tabella in meno
   da tenere allineata a mano. */
let labChiesto: Promise<ComponentType> | null = null;
export function caricaLab(): Promise<ComponentType> {
  if (labChiesto) return labChiesto;
  labChiesto = Promise.all([
    import('../lab/Vetrina'),
    import('../stile/lab.css')
  ]).then(function (parti) {
    return parti[0].Vetrina;
  }).catch(function (e) {
    /* se la rete è caduta a metà, la prossima volta si riprova: tenere in
       mano una promessa rifiutata vorrebbe dire che il laboratorio resta
       rotto fino a un ricarico della pagina */
    labChiesto = null;
    throw e;
  });
  return labChiesto;
}
