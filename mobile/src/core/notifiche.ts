/* PROMEMORIA LOCALI NATIVI (expo-notifications) */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Promemoria as PromemoriaStato, VocePromemoria } from './tipi/stato';

const CHANNEL_ID = 'lifemax-promemoria';
const TIMER_NOTIF_ID = 'lifemax-timer-fine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function preparaNotifiche(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Promemoria LifeMax',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#0151e3',
    });
  }
  const attuale = await Notifications.getPermissionsAsync();
  if (attuale.status === 'granted') return true;
  const chiesto = await Notifications.requestPermissionsAsync();
  return chiesto.status === 'granted';
}

export async function statoPermessoNotifiche(): Promise<'granted' | 'denied' | 'undetermined'> {
  const res = await Notifications.getPermissionsAsync();
  if (res.status === 'granted') return 'granted';
  if (res.status === 'denied') return 'denied';
  return 'undetermined';
}

function parseOra(ora: string | undefined): { hour: number; minute: number } | null {
  if (!ora) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(ora.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

const TESTI_PROMEMORIA: {
  chiave: keyof PromemoriaStato['voci'];
  titolo: string;
  corpo: string;
}[] = [
  { chiave: 'mattina', titolo: 'Piano del giorno', corpo: 'Scegli fino a tre attività da fare oggi.' },
  { chiave: 'checkin', titolo: 'Check-in veloce', corpo: 'Dieci secondi per energia, concentrazione e umore.' },
  { chiave: 'mit', titolo: 'Priorità di oggi', corpo: 'Controlla a che punto è la tua attività principale.' },
  { chiave: 'sera', titolo: 'Fine giornata', corpo: 'Chiudi la giornata: una vittoria e un blocco.' },
];

export async function sincronizzaPromemoria(p: PromemoriaStato): Promise<{ programmati: number; permesso: boolean }> {
  const tutte = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of tutte) {
    if (n.identifier !== TIMER_NOTIF_ID) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
  const attive = TESTI_PROMEMORIA.filter((d) => p.voci[d.chiave]?.on);
  if (attive.length === 0) return { programmati: 0, permesso: true };

  const ok = await preparaNotifiche();
  if (!ok) return { programmati: 0, permesso: false };

  let programmati = 0;
  for (const def of attive) {
    const voce: VocePromemoria | undefined = p.voci[def.chiave];
    const orario = parseOra(voce?.ora);
    if (!orario) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: def.titolo,
        body: def.corpo,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: orario.hour,
        minute: orario.minute,
        channelId: CHANNEL_ID,
      },
    });
    programmati += 1;
  }
  return { programmati, permesso: true };
}

export async function programmaNotificaTimer(fineMs: number, titolo: string, corpo: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(TIMER_NOTIF_ID);
    const attesaSec = Math.round((fineMs - Date.now()) / 1000);
    if (attesaSec < 2) return;
    const ok = await preparaNotifiche();
    if (!ok) return;
    await Notifications.scheduleNotificationAsync({
      identifier: TIMER_NOTIF_ID,
      content: { title: titolo, body: corpo, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: attesaSec,
        channelId: CHANNEL_ID,
      },
    });
  } catch {
    /* non bloccare il timer se le notifiche sono disabilitate */
  }
}

export async function cancellaNotificaTimer(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(TIMER_NOTIF_ID);
  } catch {
    /* niente */
  }
}
