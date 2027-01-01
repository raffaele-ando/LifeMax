/* L'ORA CHE DICE LA PROVA. Senza, la stessa schermata cambia da un'ora all'altra e una prova
   passa di giorno e cade di sera. Si chiama prima di aprire la pagina. */
type Pagina = { addInitScript(f: (t: number) => void, t: number): Promise<unknown> };
const istante = (q: string | number | Date): number => new Date(q).getTime();

/* ferma: è sempre quell'istante */
export const orologioFermo = (p: Pagina, quando: string | number | Date) => p.addInitScript((t) => {
  const D = Date;
  class F extends D { constructor(...a) { if (!a.length) super(t); else super(...(a as [any])); } static now() { return t; } }
  (window as any).Date = F;
}, istante(quando));

/* parte da lì e va avanti: per chi misura cose che durano */
export const orologioCheScorre = (p: Pagina, quando: string | number | Date) => p.addInitScript((t) => {
  const D = Date, base = D.now();
  class F extends D { constructor(...a) { if (!a.length) super(t + (D.now() - base)); else super(...(a as [any])); } static now() { return t + (D.now() - base); } }
  (window as any).Date = F;
}, istante(quando));
