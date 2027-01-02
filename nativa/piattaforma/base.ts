/* L'INDIRIZZO DEL SITO, e del suo server. Nelle prove può essere un server su questa macchina. */
import { memoria } from './memoria';
export const BASE: string = (process.env.EXPO_PUBLIC_PROVE && memoria.getItem('prova.base')) || 'https://lifemax.theproject.world/';
