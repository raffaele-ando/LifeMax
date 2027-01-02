/* LO SFOGLIO FRA LE SEZIONI, riconosciuto da Android e non da JavaScript. Nel sito lo sente una manciata di
   eventi touch; qui, appena il dito scendeva un po', lo scorrimento della pagina si prendeva il gesto e lo
   sfoglio si perdeva. Le regole (da dove, quanto, il muro in fondo) restano quelle di ../src/gesti/scorri.ts:
   Metro dà questo file al suo posto, e questo usa quello. */
import { createElement as h, useEffect, useReducer, useRef } from 'react';
import type { ReactNode } from 'react';
import { Animated, Platform } from 'react-native';
import { GestureDetector, GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import { mondo } from '../pagina/nodi';
import { segna } from './tempi';

/* si carica al primo tocco, non adesso: questo file serve al proiettore, che nasce prima della pagina */
const sito = (): typeof import('../../src/gesti/scorri') => require('../../src/gesti/scorri');
let sopra: () => boolean = () => false;
export function avviaScorrimento(f: () => boolean): void { sopra = f; }
/* quanto è spostata di lato la schermata. A ogni sfoglio riuscito ne nasce uno nuovo: la schermata che arriva
   parte da ferma, quella che se ne va resta dov'è finché non sparisce */
export const LATO = { v: new Animated.Value(0) };
const NATIVO = Platform.OS !== 'web';
export function Sfoglia({ children }: { children: ReactNode }): ReactNode {
  const [giro, rifai] = useReducer((n: number) => n + 1, 0), buono = useRef(false), v = LATO.v;
  const torna = (x: Animated.Value, dopo = 0): void => { Animated.timing(x, { toValue: 0, duration: 160, delay: dopo, useNativeDriver: NATIVO, isInteraction: false }).start(); };
  const g = usePanGesture({ activeOffsetX: [-10, 10], failOffsetY: [-18, 18], maxPointers: 1, disableReanimated: true, runOnJS: true, useAnimated: true,
    onUpdate: Animated.event([{ nativeEvent: { handlerData: { translationX: v } } }], { useNativeDriver: NATIVO }) as any,
    onTouchesDown: (e: any) => { const t = e.allTouches?.[0] || e.changedTouches?.[0]; buono.current = !!t && !sopra() && sito().sfogliaAcceso() && sito().sfogliaDa(mondo.document.elementFromPoint(t.absoluteX, t.absoluteY), t.absoluteX); if (!buono.current) GestureStateManager.fail(e.handlerTag); },
    onDeactivate: (e: any) => { const { SCORRI, sfoglia } = sito(), dx = e.translationX, dy = e.translationY, veloce = Math.abs(e.velocityX) / 1000 >= SCORRI.velocita; if (!buono.current || e.canceled || Math.abs(dx) < Math.abs(dy) * SCORRI.quota || !(Math.abs(dx) >= SCORRI.passo || (Math.abs(dx) >= SCORRI.colpo && veloce))) { segna('sfoglio', 0); torna(v); return; }
      segna('sfoglio', 1); const nuovo = new Animated.Value(0); LATO.v = nuovo; if (sfoglia(dx)) { torna(v, 220); rifai(); } else { LATO.v = v; torna(v); } } } as any);
  useEffect(() => undefined, [giro]);
  return h(GestureDetector, { gesture: g } as any, children as any);
}
