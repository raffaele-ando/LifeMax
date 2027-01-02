/* UNA VERSIONE NUOVA. L'app guarda le Release della repo, due volte al giorno al massimo, e la propone
   una volta sola. Android chiede sempre conferma prima di installare. */
import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import { memoria } from './memoria';
const DOVE = 'https://api.github.com/repos/raffaele-ando/LifeMax/releases?per_page=15', num = (v: string): number => v.split('.').reduce((t, x) => t * 1000 + (+x || 0), 0);
export async function guardaVersione(avvisa: (o: any, si: () => void) => void): Promise<void> {
  if (Platform.OS !== 'android' || process.env.EXPO_PUBLIC_PROVE) return; const mia = Constants.expoConfig?.version || '0.0.0'; if (Date.now() - +(memoria.getItem('app.versione.vista') || 0) < 12 * 3600e3) return;
  try {
    const r = await fetch(DOVE, { headers: { Accept: 'application/vnd.github+json' } }); if (!r.ok) return; memoria.setItem('app.versione.vista', String(Date.now()));
    const l = ((await r.json()) as any[]).filter((x) => /^android-v/.test(x.tag_name) && !x.draft).sort((a, b) => num(b.tag_name.slice(9)) - num(a.tag_name.slice(9))), u = l[0]; if (!u) return; const v = u.tag_name.slice(9), apk = (u.assets || []).find((x: any) => /\.apk$/.test(x.name)); if (num(v) <= num(mia) || !apk || memoria.getItem('app.versione.detta') === v) return;
    memoria.setItem('app.versione.detta', v); avvisa({ titolo: 'Nuova versione disponibile', testo: 'LifeMax ' + v + ' è pronta. Scarica il file e toccalo per installarla. I dati restano.', azione: 'Scarica', annulla: 'Non ora' }, () => { void Linking.openURL(apk.browser_download_url); });
  } catch { /* senza rete si riprova più tardi */ }
}
