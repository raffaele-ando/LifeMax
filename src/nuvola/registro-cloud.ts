/* ==================================================================
   IL REGISTRO DI TUTTI I DISPOSITIVI, NEL CLOUD (dicembre 2026)
   ==================================================================
   Ogni dispositivo mette i suoi eventi (src/registro/registro.ts) in
   `users/{uid}/registro/{dispositivo}_{giorno}`, un documento per giorno
   (e se un giorno pesa troppo, `_1`, `_2`…: nessun documento oltre ~480
   KB). È FUORI da tutto quello che si sincronizza: non è nello stato, non
   è nei pezzi, non è nelle copie, e non passa mai dal giro — niente
   transazione, niente `rev`. Si aggiunge con `arrayUnion` (un lotto è una
   stringa JSON), senza leggere prima.
   Quando: alla fine di ogni giro, quando l'app va in secondo piano, e ogni
   tanto. Mai quando il cloud non risponde (`inDifficolta`): lì si aspetta.
   E se non riesce non succede niente: non è un problema da dire
   (`problema`), non accende la sonda, non rallenta il giro — riprova la
   volta dopo da dove era rimasto (`lm-registro-su`).
   Si tiene quindici giorni: una volta al giorno ogni dispositivo toglie i
   suoi documenti più vecchi. Le regole di Firestore coprono già
   `users/{uid}/**` (firestore.rules): solo il proprietario. */
import type { Evento } from '../registro/rapporto';
import { conTempo, ev, leggi, messaggio, scrivi } from './attrezzi';
import { FSM, ULTIMA, ascoltoAttivo, currentUser, db, inDifficolta, primaFusione, sporco } from './nuvola';

const REG_SU = 'lm-registro-su';
const REG_PESI = 'lm-registro-pesi';
const REG_PULITO = 'lm-registro-pulito';
const REG_DOC_MAX = 480000;
let caricamento: Promise<void> | null = null;
let fotoAlle = 0;
export function dispositivoLeggibile(): string {
  try { return window.LMLog && window.LMLog.dispositivo ? window.LMLog.dispositivo().de : ''; } catch { return ''; }
}
function giornoDi(t: number): string { return window.LM.dayKey(new Date(t)); }
export function dopoIlGiro(errore: boolean): void {
  /* la fotografia: a ogni errore, e alla fine dei giri al più ogni cinque minuti */
  const ora = Date.now();
  if (errore || ora - fotoAlle > 5 * 60000) {
    fotoAlle = ora;
    if (window.LMLog && window.LMLog.fotografia) {
      void window.LMLog.fotografia().then(function (f) {
        ev('stato.foto', Object.assign(f, { sospeso: sporco, ascolto: ascoltoAttivo, ultimaSync: Number(leggi(ULTIMA)) || 0, online: navigator.onLine, difficolta: inDifficolta }));
      });
    }
  }
  if (!errore) setTimeout(function () { caricaRegistro('fine del giro'); }, 1500);
}
export function caricaRegistro(perche: string): void {
  const LG = window.LMLog;
  if (!currentUser || !FSM || !db || primaFusione || inDifficolta || !navigator.onLine || caricamento || !LG || !LG.daCaricare) return;
  const uid = currentUser.uid, fs = FSM, base = db, io = LG.dispositivo();
  caricamento = (async function () {
    let dopo = Number(leggi(REG_SU)) || 0;
    let pesi: Record<string, number> = {};
    try { pesi = JSON.parse(leggi(REG_PESI) || '{}') || {}; } catch { pesi = {}; }
    let quanti = 0;
    for (let giri = 0; giri < 6; giri++) {
      const x = await LG.daCaricare(dopo, 90000);
      if (!x.ev.length) break;
      const perGiorno: Record<string, Evento[]> = {};
      x.ev.forEach(function (e) { const g = giornoDi(e.t); (perGiorno[g] = perGiorno[g] || []).push(e); });
      const scritture: Promise<void>[] = [];
      Object.keys(perGiorno).forEach(function (g) {
        const testo = JSON.stringify(perGiorno[g]);
        let n = 0, id = '';
        for (; n < 8; n++) { id = io.dev + '_' + g + (n ? '_' + n : ''); if ((pesi[id] || 0) + testo.length < REG_DOC_MAX) break; }
        if (n >= 8) return;   /* un giorno oltre i 4 MB: il resto resta solo qui */
        pesi[id] = (pesi[id] || 0) + testo.length + 16;
        scritture.push(fs.setDoc(fs.doc(base, 'users', uid, 'registro', id),
          { dev: io.dev, de: io.de, giorno: g, aggiornato: Date.now(), lotti: fs.arrayUnion(testo) }, { merge: true }));
      });
      const ok = await conTempo(Promise.all(scritture), 20000);
      if (ok === false) { ev('registro.upload', { esito: 'non riuscito', motivo: perche }, undefined, 'avviso'); break; }
      dopo = x.ultimo; quanti += x.ev.length;
      scrivi(REG_SU, String(dopo));
    }
    /* i pesi dei giorni che non si toccano più se ne vanno */
    const limite = giornoDi(Date.now() - 16 * 86400000);
    Object.keys(pesi).forEach(function (k) { const g = k.split('_')[1] || ''; if (g < limite) delete pesi[k]; });
    scrivi(REG_PESI, JSON.stringify(pesi));
    if (quanti) ev('registro.upload', { esito: 'ok', eventi: quanti, motivo: perche });
    /* quindici giorni: una volta al giorno, via i documenti più vecchi di questo dispositivo */
    const oggi = giornoDi(Date.now());
    if (leggi(REG_PULITO) !== oggi) {
      scrivi(REG_PULITO, oggi);
      const b = fs.writeBatch(base);
      for (let gg = 15; gg <= 21; gg++) for (let n = 0; n < 3; n++) b.delete(fs.doc(base, 'users', uid, 'registro', io.dev + '_' + giornoDi(Date.now() - gg * 86400000) + (n ? '_' + n : '')));
      await conTempo(b.commit(), 20000);
    }
  })().catch(function (e) { ev('registro.upload', { esito: 'errore', errore: messaggio(e).slice(0, 300) }, undefined, 'avviso'); }).finally(function () { caricamento = null; });
}
export async function leggiRegistro(giorni: number): Promise<Evento[]> {
  if (!currentUser || !FSM || !db) throw new Error('nessun account');
  const fs = FSM, base = db;
  const da = giornoDi(Date.now() - giorni * 86400000);
  const q = await conTempo(fs.getDocs(fs.query(fs.collection(base, 'users', currentUser.uid, 'registro'), fs.where('giorno', '>=', da))), 15000);
  if (q === false) throw new Error('il cloud non risponde');
  const out: Evento[] = [];
  q.forEach(function (d) {
    const v = d.data() as unknown as { lotti?: string[] } | undefined;
    (v && Array.isArray(v.lotti) ? v.lotti : []).forEach(function (t) {
      try { const arr = JSON.parse(t); if (Array.isArray(arr)) arr.forEach(function (e: Evento) { out.push(e); }); } catch { /* un lotto rovinato non ferma gli altri */ }
    });
  });
  return out;
}
export function avviaRegistroCloud(): void { setInterval(function () { if (!document.hidden) caricaRegistro('ogni tanto'); }, 10 * 60000); }
