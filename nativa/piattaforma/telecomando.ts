/* IL TELECOMANDO DELLE PROVE. Solo nelle costruzioni con EXPO_PUBLIC_PROVE: chiede ordini a un
   server su questa macchina e li esegue nella pagina. Nell'app che si pubblica non c'è: la
   condizione in index.ts è falsa quando si costruisce, e il pezzo resta fuori. */
import { mondo } from '../pagina/nodi';
const DOVE = process.env.EXPO_PUBLIC_PROVE || '', NOMI = ['window', 'document', 'localStorage', 'location', 'LM', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement', 'Event', 'CustomEvent', 'MouseEvent', 'PointerEvent', 'KeyboardEvent', 'getComputedStyle', 'innerHeight', 'innerWidth', 'scrollTo', 'scrollBy'];
const albero = (e: any): any => { const r = e.getBoundingClientRect(); return { t: e.localName, k: e.getAttribute('class') || '', r: [r.left, r.top, r.width, r.height].map((x: number) => Math.round(x * 10) / 10), f: e.childNodes.filter((n: any) => n.nodeType === 1 && n.localName !== 'head').map(albero) }; };
async function giro(): Promise<void> {
  for (;;) {
    try {
      const q = await (await fetch(DOVE + '/ordine')).json(); if (!q.id) { await new Promise((f) => setTimeout(f, 150)); continue; }
      let esito: any, errore = ''; try { if (q.js === 'ALBERO') esito = albero(mondo.document.documentElement); else { let f: any; try { f = new Function(...NOMI, 'return (' + q.js + ')'); } catch { f = new Function(...NOMI, q.js); } esito = await f(...NOMI.map((k) => mondo[k])); } } catch (e: any) { errore = String(e && e.message || e); }
      await fetch(DOVE + '/esito/' + q.id, { method: 'POST', body: JSON.stringify({ esito: esito === undefined ? null : typeof esito === 'object' && q.js !== 'ALBERO' ? String(esito) : esito, errore }) });
    } catch { await new Promise((f) => setTimeout(f, 500)); }
  }
}
void giro();
