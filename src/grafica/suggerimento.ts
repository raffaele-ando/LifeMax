/* IL SUGGERIMENTO SOTTO AL MOUSE: uno solo, condiviso da tutti i grafici.

   Non è un componente React apposta: segue il puntatore, cioè si muove decine
   di volte al secondo, e passare da un ridisegno a ogni pixel sarebbe solo più
   lento. I testi entrano come testo, mai come HTML. */
export interface RigaSuggerimento { colore?: string; testo: string; forte?: string }

let tip: HTMLDivElement | null = null;

export function mostraSuggerimento(titolo: string, resto: string | RigaSuggerimento[], x: number, y: number): void {
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'lm-tooltip';
    tip.setAttribute('role', 'status');
    document.body.appendChild(tip);
  }
  const b = document.createElement('b');
  b.textContent = titolo;
  tip.replaceChildren(b);
  if (typeof resto === 'string') tip.append(resto);
  else for (const r of resto) {
    tip.append(document.createElement('br'));
    if (r.colore) {
      const q = document.createElement('span');
      q.className = 'lm-swatch';
      q.style.background = r.colore;
      tip.append(q);
    }
    tip.append(r.testo);
    if (r.forte !== undefined) { const f = document.createElement('b'); f.textContent = r.forte; tip.append(f); }
  }
  tip.style.display = 'block';
  const r = tip.getBoundingClientRect();
  const sopra = y - r.height - 10;
  tip.style.left = Math.max(4, Math.min(window.innerWidth - r.width - 8, x + 12)) + 'px';
  tip.style.top = (sopra < 4 ? y + 14 : sopra) + 'px';
}
export function nascondiSuggerimento(): void { if (tip) tip.style.display = 'none'; }
