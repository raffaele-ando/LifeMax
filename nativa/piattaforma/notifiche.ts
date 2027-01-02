/* LE NOTIFICHE. Che cosa ricordare lo decide src/promemoria, uguale al sito, e lo manda «al server»:
   qui il server è questo telefono, che programma le sveglie per i prossimi giorni. Arrivano senza rete
   e ad app chiusa. Stesse regole di server/postino/piano.ts: giorni, ore di silenzio, chi non si ripete. */
import { Platform } from 'react-native';
import * as N from 'expo-notifications';
import { Evento, mondo } from '../pagina/nodi';

/* le regole del postino, le sue (i tipi li controlla già il server) */
const { inSilenzio, minutiDaOra } = require('../../server/postino/piano') as { inSilenzio(s: any, m: number): boolean; minutiDaOra(o: any): number | null };
const GIORNI = 10, RITARDO = 90; let permesso = 'default'; export const attive = Platform.OS !== 'web';
const daStato = (p: any): string => p.granted ? 'granted' : p.canAskAgain ? 'default' : 'denied';
const contenuto = (titolo: string, corpo: string, o: any = {}): any => ({ title: titolo, body: corpo, data: { vai: o.vai || '#/oggi', tipo: o.tipo || '' }, sound: o.tipo === 'stato' ? false : 'default', sticky: o.tipo === 'stato', autoDismiss: o.tipo !== 'stato', color: '#0151e3' });
const canale = (t: string): string => t === 'stato' ? 'stato' : t === 'timer' ? 'timer' : 'promemoria';
/* una alla volta: due piani insieme si cancellerebbero le sveglie a vicenda */
let fila: Promise<any> = Promise.resolve(); const inFila = <T,>(f: () => Promise<T>): Promise<T> => (fila = fila.catch(() => { /* la prossima va lo stesso */ }).then(f));
const via = async (inizio: string): Promise<void> => { for (const n of await N.getAllScheduledNotificationsAsync()) if (n.identifier.startsWith(inizio)) await N.cancelScheduledNotificationAsync(n.identifier); };
async function programma(p: any): Promise<void> {
  await via('piano-'); const ora = Date.now(), oggi = new Date();
  for (let g = 0; g < GIORNI; g++) for (const v of p.voci || []) {
    if (g > 0 && !v.ripete) continue; let m = minutiDaOra(v.ora); if (m === null) continue; const d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + g); if (v.giorni?.length && !v.giorni.includes(d.getDay())) continue;
    if (inSilenzio(p.silenzio, m)) { const fine = minutiDaOra(p.silenzio.a)!, attesa = (fine - m + 1440) % 1440; if (attesa > RITARDO || m + attesa >= 1440) continue; m += attesa; }
    d.setHours(Math.floor(m / 60), m % 60, 0, 0); if (d.getTime() <= ora) continue;
    await N.scheduleNotificationAsync({ identifier: 'piano-' + g + '-' + v.id, content: contenuto(v.titolo, v.corpo, v), trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: d, channelId: canale(v.tipo) } as any });
  }
}
/* la fine del timer: la dice il telefono anche se l'app è chiusa. Con l'app davanti la dice già lei */
async function sveglia(): Promise<void> {
  await via('timer'); const LM = mondo.LM, t = LM && LM.timerVivo && LM.timerVivo(); if (!t || permesso !== 'granted' || t.fermoDa || t.tipo === 'libero') return; const fine = t.inPausa && t.pausaFine ? t.pausaFine : t.fine; if (!fine || fine <= Date.now() + 1000) return;
  const a = (LM.load().azioni || []).find((x: any) => x.id === t.azioneId), titolo = t.inPausa ? 'Pausa finita' : t.tipo === 'avvio' ? 'Avvio rapido completato' : 'Timer finito';
  await N.scheduleNotificationAsync({ identifier: 'timer', content: contenuto(titolo, a ? a.testo : t.testo || 'Il tempo è terminato.', { tipo: 'timer' }), trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(fine), channelId: 'timer' } as any });
}
/* ------------------------------ le porte che src/promemoria si aspetta */
const mostra = (titolo: string, o: any = {}): Promise<void> => inFila(async () => { const stato = o.tag === 'lifemax-stato'; await N.scheduleNotificationAsync({ identifier: o.tag || 'lifemax-locale', content: contenuto(titolo, o.body || '', { vai: o.data?.vai, tipo: stato ? 'stato' : 'locale' }), trigger: { channelId: stato ? 'stato' : 'timer' } as any }); });
const iscrizione = { endpoint: 'telefono', unsubscribe: async () => { await inFila(() => via('piano-')); return true; }, toJSON: () => ({ endpoint: 'telefono' }) };
let iscritto = false;
const registrazione: any = { active: {}, showNotification: mostra, getNotifications: async (o: any) => [{ close: () => { void N.dismissNotificationAsync(o.tag); } }], pushManager: { getSubscription: async () => iscritto ? iscrizione : null, subscribe: async () => { iscritto = true; return iscrizione; } } };
export function avviaNotifiche(): void {
  if (!attive) return; const W = mondo;
  W.navigator.serviceWorker = { ready: Promise.resolve(registrazione), register: async () => registrazione, getRegistration: async () => registrazione, addEventListener() { /* il tocco arriva da sotto */ } };
  W.navigator.setAppBadge = (n: number) => N.setBadgeCountAsync(n); W.navigator.clearAppBadge = () => N.setBadgeCountAsync(0); W.PushManager = class { /* c'è */ };
  W.Notification = { get permission() { return permesso; }, requestPermission: async () => { permesso = daStato(await N.requestPermissionsAsync()); void inFila(sveglia); return permesso === 'default' ? 'denied' : permesso; } };
  const apri = (r: any): void => { const v = r.notification.request.content.data?.vai; if (v) W.location.hash = v; N.clearLastNotificationResponse(); };
  void (async () => {
    await N.setNotificationChannelAsync('promemoria', { name: 'Promemoria', importance: N.AndroidImportance.HIGH, lightColor: '#0151e3' }); await N.setNotificationChannelAsync('timer', { name: 'Timer', importance: N.AndroidImportance.HIGH, lightColor: '#0151e3' }); await N.setNotificationChannelAsync('stato', { name: 'Attività rimaste oggi', importance: N.AndroidImportance.LOW });
    permesso = daStato(await N.getPermissionsAsync()); iscritto = permesso === 'granted'; W.document.dispatchEvent(new Evento('lm:change')); const u = N.getLastNotificationResponse(); if (u) apri(u);
  })();
  N.setNotificationHandler({ handleNotification: async (n) => { const mia = n.request.identifier === 'timer'; return { shouldShowBanner: !mia, shouldShowList: !mia, shouldPlaySound: !mia, shouldSetBadge: false }; } }); N.addNotificationResponseReceivedListener(apri);
  W.document.addEventListener('lm:change', () => { void inFila(sveglia); });
}
/* quello che nel sito va al Worker dei promemoria */
export async function postino(via_: string, o: any): Promise<any> {
  const ok = (j: any): any => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
  if (/\/piano\/[^/]+$/.test(via_)) { iscritto = false; await inFila(() => via('piano-')); return ok({ ok: true }); } if (/\/piano$/.test(via_)) { await inFila(() => programma(JSON.parse(o.body))); return ok({ ok: true }); } return ok({ ok: true });
}
