/* UN TELEFONO CON L'APP DI PRIMA E UN COMPUTER CON QUELLA DI ADESSO, STESSO
   ACCOUNT. Capita a ogni aggiornamento, finché una scheda resta aperta: nei
   due sensi, niente si perde e niente risorge. Cloud vero in piccolo
   (comune/emulatore.ts), app di prima presa dalla storia di git già costruita.

   Per ogni versione di prima:
     a  quello che c'era sul telefono arriva sul computer
     b  quello che scrive il computer arriva sul telefono
     c  una spunta e una cosa tolta dal computer valgono anche sul telefono,
        e alla scrittura dopo del telefono non tornano indietro
     d  un backup si fa, e il computer lo ripristina

   node prove/cloud/due-versioni.ts   (senza la storia di git non guarda niente, e lo dice) */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import * as em from '../comune/emulatore.ts';
import { RAMO } from '../comune/dove.ts';
const VERSIONI = [['2026-11-27', 'bd9c329'], ['2026-12-24', '06661e7']];
let guai = 0, viste = 0;
const ok = (n, c, d) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (c || d === undefined ? '' : '  → ' + JSON.stringify(d).slice(0, 500))); };

(async () => {
  const E = await em.accendi(8600), srv: any = await em.servi(E.P.sito), B = em.banco(E);
  await B.avvia();
  const testi = (p) => p.evaluate(() => LM.load().azioni.map((a) => a.testo + (a.done ? ' ✓' : '')).sort());
  try {
    let n = 0;
    for (const [giorno, c] of VERSIONI) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-versione-'));
      try { execFileSync('tar', ['-x', '-C', dir], { input: execFileSync('git', ['archive', c, 'index.html', 'pacco'], { cwd: RAMO, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }) }); }
      catch (e) { console.log('  ·   ' + giorno + ': la storia di git qui non c’è, non guardata'); continue; }
      viste++; n++;
      const vecchio: any = await em.servi(E.P.sito + 40 + n, dir);
      const T = await B.dispositivo('telefono', { porta: E.P.sito + 40 + n }), chi = 'v' + n, posta = chi + '@prova.it';
      await T.evaluate(() => { const s = LM.load(); s.onboarded = true; s.demoChiusa = true; s.profilo.nome = 'Prova'; LM.save(); });
      await B.accedi(T, chi, posta);
      await T.evaluate(() => { ['Dal telefono', 'Da spuntare', 'Da togliere'].forEach((t) => LM.aggiungiAzione(t, 'studio')); LM.save(); });
      await B.calma(T, 2500);
      const P = await B.dispositivo('pc'); await B.accedi(P, chi, posta); await B.calma(P, 1500);
      ok(giorno + ' a: quello che c’era sul telefono arriva sul computer', (await testi(P)).join() === 'Da spuntare,Da togliere,Dal telefono' && await P.evaluate(() => LM.load().profilo.nome) === 'Prova', await testi(P));
      await P.evaluate(() => { const q = (t) => LM.load().azioni.find((a) => a.testo === t).id; LM.completaAzione(q('Da spuntare')); LM.rimuoviAzione(q('Da togliere')); LM.aggiungiAzione('Dal computer', 'studio'); LM.save(); });
      await B.calma(P, 2500); await B.calma(T, 2500);
      const giusto = 'Da spuntare ✓,Dal computer,Dal telefono';
      ok(giorno + ' b, c: quello che fa il computer arriva sul telefono', (await testi(T)).join() === giusto, await testi(T));
      await T.evaluate(() => { LM.aggiungiAzione('Ancora dal telefono', 'studio'); LM.save(); });
      await B.calma(T, 2500); await B.calma(P, 2500);
      const dopo = [await testi(P), await testi(T)];
      ok(giorno + ' c: il telefono scrive ancora, e niente torna indietro', dopo.every((x) => x.join() === 'Ancora dal telefono,' + giusto), dopo);
      const aree = await P.evaluate(() => LM.load().aree.map((a) => a.nome));
      ok(giorno + ': le aree tengono i nomi del telefono', aree[0] === 'Studio / Università', aree);
      const rip = await P.evaluate(() => { const fatto = LM.backup('prima-import'); LM.load().azioni = []; LM.save(); const b = LM.listBackups()[0]; return { fatto, tornato: LM.restoreBackup(b.ts), quante: LM.load().azioni.length }; });
      await B.calma(P, 2500); await B.calma(T, 2500);
      ok(giorno + ' d: il backup ripristinato torna anche sul telefono', rip.fatto && rip.quante === 4 && (await testi(T)).length === 4, [rip, await testi(T)]);
      ok(giorno + ': nessun errore in pagina', !T.__err.length && !P.__err.length, [T.__err, P.__err]);
      await T.ctx.close(); await P.ctx.close(); vecchio.close(); fs.rmSync(dir, { recursive: true, force: true });
    }
  } finally { await B.chiudi(); srv.close(); await Promise.resolve(E.spegni ? E.spegni() : undefined); }
  console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> ' + (viste ? 'TUTTO A POSTO' : 'NIENTE DA GUARDARE'));
  process.exit(guai ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
