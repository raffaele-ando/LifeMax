/* SUONI, VIBRAZIONE E FESTA. */
import { LM } from '../dati/dati';
import { burst, coloriFesta, pioggiaCoriandoli } from '../gesti/animazioni';
import { presa } from '../tipi/presa';

/* ============================================================
   LA FESTA — coriandoli, un suono, una vibrazione

   Tre canali per la stessa notizia, e non è ridondanza: nell'ADHD la
   ricompensa conta se è IMMEDIATA e se si sente (Barkley: la sensibilità
   alle conseguenze differite è quella che manca). Un contatore che sale in
   un'altra schermata non è una ricompensa, è un dato.
   Il suono è generato dal browser, non è un file: nessun peso da scaricare,
   nessun ritardo alla prima volta, e parte nello stesso istante del tocco.
   Due note che salgono, una quinta giusta — un intervallo consonante che
   non suona come una notifica di sistema.
   Tutto si spegne: chi lavora in silenzio non deve dover scegliere fra
   l'app e le persone intorno. E chi ha chiesto meno animazioni al sistema
   operativo non vede i coriandoli, senza doverlo dire di nuovo qui.
   ============================================================ */
/* ---------- I SUONI ----------
   Il browser li genera, non sono file: nessun peso da scaricare, nessun
   ritardo la prima volta, e partono nello stesso istante del tocco. Ogni
   voce è una o più note con la sua forma d'onda, la sua durata e il suo
   volume, e le altezze sono scelte in intervalli consonanti — mai due note
   che stridono, perché un suono che si sente cento volte al giorno deve
   poter passare inosservato.

   Perché ogni cosa suoni DIVERSA: un ritorno uguale per gesti diversi non
   dice niente in più di quanto già si vede. Diverso, invece, diventa una
   conferma che arriva prima dello sguardo — sai di aver spuntato e non
   cancellato senza guardare lo schermo. Per chi ha l'ADHD conta il doppio,
   perché è un ritorno immediato su un gesto piccolo, che è esattamente il
   tipo di ritorno che manca.

   I volumi sono bassissimi apposta (da 0.02 a 0.13): un'app che si sente
   dall'altra parte della stanza si mette in muto e non si riaccende più.

   tipo:  sine = morbido, triangle = un po' più presente
   salita/discesa: l'ordine delle note dice il verso della cosa — si apre e
   si sale, si chiude e si scende, si annulla e si torna indietro. */
/* UNA VOCE: le note, la forma d'onda, quanto dura, quanto è forte, e ogni
   quanto parte la nota dopo. `passo` ce l'ha solo chi ha più di una nota. */
interface Voce {
  note: number[];
  tipo: OscillatorType;
  dur: number;
  vol: number;
  passo?: number;
}
const SUONI: Record<string, Voce> = {
  tocco:    { note: [660],            tipo: 'sine',     dur: 0.055, vol: 0.030 },
  tastoPieno:{ note: [523.25, 659.25], tipo: 'triangle', dur: 0.085, vol: 0.055, passo: 0.045 },
  segmento: { note: [784],            tipo: 'sine',     dur: 0.05,  vol: 0.035 },
  campo:    { note: [523.25],         tipo: 'sine',     dur: 0.045, vol: 0.022 },
  apri:     { note: [440, 587.33],    tipo: 'sine',     dur: 0.10,  vol: 0.045, passo: 0.055 },
  chiudi:   { note: [587.33, 440],    tipo: 'sine',     dur: 0.10,  vol: 0.040, passo: 0.055 },
  spunta:   { note: [659.25, 987.77], tipo: 'triangle', dur: 0.13,  vol: 0.070, passo: 0.070 },
  finito:   { note: [523.25, 659.25, 783.99], tipo: 'triangle', dur: 0.20, vol: 0.100, passo: 0.080 },
  avvio:    { note: [392, 523.25],    tipo: 'sine',     dur: 0.14,  vol: 0.060, passo: 0.075 },
  fine:     { note: [783.99, 659.25, 523.25], tipo: 'sine', dur: 0.22, vol: 0.090, passo: 0.090 },
  annulla:  { note: [523.25, 392],    tipo: 'sine',     dur: 0.12,  vol: 0.050, passo: 0.060 },
  scarto:   { note: [349.23],         tipo: 'sine',     dur: 0.09,  vol: 0.040 },
  guaio:    { note: [311.13, 293.66], tipo: 'triangle', dur: 0.16,  vol: 0.070, passo: 0.070 }
};
/* i tredici nomi che stanno nella tabella qui sopra, e non uno di più: un
   nome scritto male prendeva il ripiego («tocco») senza dire niente */
type NomeSuono = keyof typeof SUONI;

let udio: AudioContext | null = null;
export function suona(che: NomeSuono): void {
  const p = LM.load().profilo;
  if (p.suono === 'no') return;
  const V = SUONI[che] || presa(SUONI['tocco']);
  try {
    /* `webkitAudioContext` è il nome che usava Safari e non sta nei tipi
       standard: si chiede alla finestra invece di darlo per scontato */
    const conFinestra = window as Window & { webkitAudioContext?: typeof AudioContext };
    const AC = window.AudioContext || conFinestra.webkitAudioContext;
    if (!AC) return;
    if (!udio) udio = new AC();
    const ctx = udio;
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    V.note.forEach(function (f, n) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = V.tipo; o.frequency.value = f;
      const q = t0 + n * (V.passo || 0);
      g.gain.setValueAtTime(0.0001, q);
      g.gain.exponentialRampToValueAtTime(V.vol, q + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, q + V.dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(q); o.stop(q + V.dur + 0.02);
    });
  } catch { /* niente audio: si va avanti in silenzio */ }
}

/* i cinque modelli di vibrazione: sono cinque, e sono questi */
type NomeVibra = 'pieno' | 'finito' | 'spunta' | 'leggero' | 'tocco';
const VIBRAZIONI: Record<NomeVibra, number[]> = {
  pieno: [14, 40, 22], finito: [14, 40, 22], spunta: [10], leggero: [8], tocco: [6]
};
export function vibra(che: NomeVibra): void {
  const p = LM.load().profilo;
  if (p.vibra === 'no') return;
  if (!navigator.vibrate) return;
  const q = VIBRAZIONI[che] || [8];
  try { navigator.vibrate(q); } catch { /* niente vibrazione */ }
}

/* OGNI COSA CHE PREMI HA IL SUO SUONO, e lo decide un posto solo.
   Attaccarlo a mano su ogni comando vorrebbe dire dimenticarsene sul
   prossimo che si scrive; qui si guarda che cosa è stato toccato e si
   sceglie la voce. Chi vuole dire la sua mette `data-suono` addosso. */
function voceDi(el: Element | null): NomeSuono | null {
  if (!el) return null;
  const esplicita = el.closest('[data-suono]');
  if (esplicita) return (esplicita.getAttribute('data-suono') as NomeSuono | null) || null;
  if (el.closest('.spunta, [data-fa-fatto], [data-steptoggle]')) return 'spunta';
  if (el.closest('.icona-pericolo, [data-stepdel], .sc-pericolo')) return 'scarto';
  if (el.closest('.segmenti button, .segmenti a, .q-chip, .att-chip, .giorno-chip')) return 'segmento';
  if (el.closest('.btn-primario, .btn-grande, .btn-ok, .btn-tinta, .fab')) return 'tastoPieno';
  if (el.closest('.lista-porta, .sc-porta, [data-bkapri], .rit-riga, .lista-eti-btn')) return 'apri';
  if (el.closest('button, a[href], [role="button"], summary')) return 'tocco';
  if (el.closest('label, input, select, textarea')) return 'campo';
  return null;
}

/* DUE FESTE, non una stringa qualunque: quella grande (una cosa finita, con
   la pioggia) e quella piccola (una riga spuntata, lo scoppio attorno al
   dito). Chi la chiamava con un terzo nome prendeva il ramo piccolo. */
type NomeFesta = 'pieno' | 'leggero';
export function festeggia(che: NomeFesta, x?: number, y?: number): void {
  if (che === 'pieno') { pioggiaCoriandoli(); suona('finito'); vibra('pieno'); return; }
  if (x != null && y != null) burst(x, y);
  suona('spunta');
  vibra('leggero');
}

/* LA FESTA: una manciata di coriandoli dal centro dello schermo. Sta su
   quello che si chiude davvero — un rituale, la giornata — non su ogni tocco.
   I colori sono gli stessi della pioggia di `moto.ts`, presi dallo stesso
   posto (`coloriFesta`, che li legge da token.css): oro, il blu di Kubo e il
   suo corpo bianco. Prima qui c'era una seconda tavolozza scritta a mano —
   rosso, giallo, verde, blu, viola, rosa — diversa da quella della pioggia:
   due feste con due arcobaleni, e dentro il verde di «fatto» e il rosso
   dell'errore. */
export function festa(): void {
  if ((LM.load().profilo.effetti || 'pieni') === 'minimi') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const strato = document.createElement('div');
  strato.className = 'festa'; strato.setAttribute('aria-hidden', 'true');
  const COL = coloriFesta();
  for (let i = 0; i < 36; i++) {
    const ang = (Math.PI * 2 * i) / 36 + Math.random() * 0.4, forza = 110 + Math.random() * 190, c = document.createElement('i');
    c.style.setProperty('--x', Math.round(Math.cos(ang) * forza) + 'px');
    c.style.setProperty('--y', Math.round(Math.sin(ang) * forza - 90) + 'px');
    c.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
    c.style.setProperty('--d', Math.round(Math.random() * 120) + 'ms');
    c.style.background = COL[i % COL.length] || '';
    if (i % 3 === 0) c.style.borderRadius = '50%';
    strato.appendChild(c);
  }
  document.body.appendChild(strato);
  setTimeout(function () { strato.remove(); }, 1500);
}


/* ---------- gli ascoltatori di questo file: li mette app.ts ---------- */
export function avviaSuoni(): void {
  document.addEventListener('pointerdown', function (ev) {
    /* al TOCCO, non al clic: il suono deve arrivare col dito, non dopo che il
       browser ha deciso che era un clic — trecento millisecondi dopo un gesto
       non sono più una conferma di quel gesto */
    if (!(ev.target instanceof Element)) return;
    const v = voceDi(ev.target);
    if (!v) return;
    suona(v);
    vibra(v === 'spunta' ? 'spunta' : 'tocco');
  }, true);
}
