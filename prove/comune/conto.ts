/* IL CONTO DI UNA PROVA: una riga per controllo, e quanti sono caduti. Ogni prova è un
   processo suo, quindi il conto è uno. */
export let guai = 0;
export const ok = (nome: string, va: unknown, dettaglio?: unknown): void => {
  if (!va) guai++;
  console.log('  ' + (va ? 'ok  ' : 'KO  ') + nome + (dettaglio ? '  → ' + dettaglio : ''));
};
