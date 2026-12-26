/* LE PAROLE CHE SI COMPONGONO. Un valore o una scelta da soli cominciano con la maiuscola
   («Spenti», «Notato una volta»); gli stessi, dentro a una frase, no. Nei dati si tengono
   minuscoli, e la maiuscola la mette chi li mostra da soli. */
export const maiuscola = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
