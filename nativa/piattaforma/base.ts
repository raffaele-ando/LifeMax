/* L'INDIRIZZO DEL SITO, e del suo server. Nelle prove non è mai quello vero: o il server finto che la prova
   ha acceso su questa macchina, o un indirizzo dove non risponde nessuno. */
import { memoria } from './memoria';
export const BASE: string = process.env.EXPO_PUBLIC_PROVE ? memoria.getItem('prova.base') || 'http://127.0.0.1:9/' : 'https://lifemax.theproject.world/';
