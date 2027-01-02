/* LA MEMORIA DEL TELEFONO: le stesse chiavi del sito, lette subito, in un archivio SQLite. */
import Kv from 'expo-sqlite/kv-store';
export const memoria = {
  getItem: (k: string): string | null => Kv.getItemSync(String(k)), setItem: (k: string, v: string): void => { Kv.setItemSync(String(k), String(v)); }, removeItem: (k: string): void => { Kv.removeItemSync(String(k)); },
  clear: (): void => { Kv.clearSync(); }, key: (i: number): string | null => Kv.getAllKeysSync()[i] ?? null, get length(): number { return Kv.getAllKeysSync().length; }
};
