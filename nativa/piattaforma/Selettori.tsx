/* ORA, DATA E SCELTE: i selettori di Android, aperti dai campi della pagina. */
import { createElement as h, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { FlatList, Modal, Platform, Pressable, Text } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { scriviCampo } from '../pagina/Proiezione';
import { Evento } from '../pagina/nodi';
import type { Campo, Scelta } from '../pagina/nodi';
import { schermo } from '../pagina/stile';
import { doc } from './mondo';
import { scegliFile } from './file';

const due = (n: number): string => String(n).padStart(2, '0');
const inData = (t: string, v: string): Date => { const d = new Date(); if (t === 'time') { const [a, b] = (v || '').split(':'); if (v) d.setHours(+a!, +b!, 0, 0); return d; } if (!v) return d; const [g, o] = v.split('T'), [y, m, k] = g!.split('-'); d.setFullYear(+y!, +m! - 1, +(k || 1)); if (o) { const [a, b] = o.split(':'); d.setHours(+a!, +b!); } return d; };
const daData = (t: string, d: Date): string => { const g = d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()), o = due(d.getHours()) + ':' + due(d.getMinutes()); return t === 'time' ? o : t === 'month' ? g.slice(0, 7) : t === 'datetime-local' ? g + 'T' + o : g; };
const cambia = (e: any): void => { e.oggetto = false; e.dispatchEvent(new Evento('change', { bubbles: true })); };
export function Selettori(): ReactNode {
  const [q, metti] = useState<any>(null);
  useEffect(() => { doc.apriSelettore = (e: any) => { if (e.hasAttribute('disabled')) return; if (e.type === 'file') void scegliFile(e as Campo); else metti(e); }; }, []);
  if (!q) return null;
  if (q.localName === 'select') {
    const s = q as Scelta, scuro = schermo.scuro && doc.documentElement.getAttribute('data-mode') !== 'light' || doc.documentElement.getAttribute('data-mode') === 'dark', chiudi = (): void => metti(null);
    return h(Modal, { transparent: true, animationType: 'fade', onRequestClose: chiudi, statusBarTranslucent: true } as any, h(Pressable, { style: { flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'center', padding: 32 }, onPress: chiudi }, h(FlatList as any, { style: { flexGrow: 0, maxHeight: '80%', borderRadius: 18, backgroundColor: scuro ? '#2b2b2b' : '#ffffff' }, contentContainerStyle: { paddingVertical: 8 }, data: s.options, keyExtractor: (_o: any, i: number) => String(i), renderItem: ({ item, index }: any) => h(Pressable, { accessibilityRole: 'radio', accessibilityState: { checked: index === s.selectedIndex }, android_ripple: { color: 'rgba(128,128,128,.2)' }, style: { minHeight: 48, paddingHorizontal: 24, justifyContent: 'center' }, onPress: () => { const era = s.value; s.value = item.value; chiudi(); if (era !== item.value) { s.dispatchEvent(new Evento('input', { bubbles: true })); cambia(s); } } } as any, h(Text, { style: { fontSize: 16, color: scuro ? '#f5f5f5' : '#111111', fontWeight: index === s.selectedIndex ? '700' : '400' } }, item.text)) })));
  }
  const c = q as Campo, t = c.type; if (Platform.OS === 'web') return null;
  return h(DateTimePicker as any, { value: inData(t, c.value), mode: t === 'time' ? 'time' : 'date', is24Hour: true, display: 'default', minimumDate: c.getAttribute('min') ? inData(t, c.getAttribute('min')!) : undefined, maximumDate: c.getAttribute('max') ? inData(t, c.getAttribute('max')!) : undefined, onChange: (ev: any, d?: Date) => { metti(null); if (ev.type !== 'set' || !d) return; const v = daData(t, d); if (v !== c.value) { scriviCampo(c, v); cambia(c); } } });
}
