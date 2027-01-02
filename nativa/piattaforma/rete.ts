/* LE RICHIESTE. Gli indirizzi corti del sito (/api/…) qui vogliono il dominio davanti; quelle per il
   server dei promemoria le serve il telefono. */
import { Platform } from 'react-native';
import { postino } from './notifiche';
import { BASE } from './base';
import { corpo } from './collega';
export async function chiedi(u: any, o?: any): Promise<any> {
  let via = String(u && u.url ? u.url : u); if (Platform.OS !== 'web' && /\/(piano(\/[^/]+)?|prova|salute)$/.test(via) && !via.startsWith(BASE)) return postino(via, o);
  if (!/^https?:/.test(via)) { if (/^(\.\/)?(index\.html|sw\.js)?$/.test(via)) return { ok: false, status: 404, text: async () => '', json: async () => ({}) }; via = BASE + via.replace(/^\.?\//, ''); }
  const { keepalive: _k, mode: _m, cache: _c, credentials: _d, ...r } = o || {}; if (r.body !== undefined) r.body = corpo(via, r.body); return fetch(via, r);
}
