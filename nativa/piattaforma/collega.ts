/* COLLEGARE UN CALENDARIO O IL SECOND BRAIN. La pagina di Google o Microsoft si apre nel browser del
   telefono; quando ha finito torna qui con lifemax://calendari/. Da lì in poi è come sul sito, dove la
   pagina si ricarica con l'esito nell'indirizzo: qui riparte il codice, con lo stesso indirizzo. */
import { Linking, Platform } from 'react-native';
import * as Browser from 'expo-web-browser';
import { reloadAppAsync } from 'expo';
import { memoria } from './memoria';
const DOVE = 'app.ritorno', ATTESA = 'app.attesa', SEGRETO = 'app.segreto', APP = 'lifemax://calendari/';
/* l'esito della volta prima, da leggere una volta sola all'avvio */
export function ritorno(): string { const q = memoria.getItem(DOVE) || ''; if (q) memoria.removeItem(DOVE); return q; }
function arrivato(u: string): void {
  if (!u.startsWith(APP) || Date.now() - +(memoria.getItem(ATTESA) || 0) > 15 * 60000) return; memoria.removeItem(ATTESA);
  const q = new URLSearchParams((u.split('?')[1] || '').split('#')[0]), ok = q.get('ok'); if (ok) memoria.setItem(SEGRETO, ok);
  memoria.setItem(DOVE, '?lmcal=' + encodeURIComponent(q.get('lmcal') || '') + '&esito=' + encodeURIComponent(q.get('esito') || 'errore')); void reloadAppAsync('calendario collegato');
}
export async function collega(u: string): Promise<void> { memoria.setItem(ATTESA, String(Date.now())); if (process.env.EXPO_PUBLIC_PROVE) { memoria.setItem('prova.apri', u); return; } const r: any = await Browser.openAuthSessionAsync(u, APP); if (r.type === 'success' && r.url) arrivato(r.url); }
if (Platform.OS !== 'web') Linking.addEventListener('url', (e) => arrivato(e.url));
/* le due richieste in cui l'app dice una cosa diversa dal sito: dove tornare, e il segreto tornato con lei */
export function corpo(via: string, b: any): any {
  if (Platform.OS === 'web' || typeof b !== 'string') return b; const fa = /\/api\/calendari\/\w+\/(inizia|conferma)$/.exec(via); if (!fa) return b;
  try { const o = JSON.parse(b); if (fa[1] === 'inizia') o.ritorno = APP; else { const s = memoria.getItem(SEGRETO); if (s) { o.ok = s; memoria.removeItem(SEGRETO); } } return JSON.stringify(o); } catch { return b; }
}
