/* I SUONI DI app/suoni.ts. Nel sito li genera il browser (Web Audio); qui le stesse note, con la
   stessa forma d'onda e lo stesso volume, si scrivono una volta in un file e poi si suonano. */
import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
interface Nota { f: number; tipo: string; q: number; vol: number; dur: number }
const PRONTI = new Map<string, any>(), HZ = 22050;
function onda(l: Nota[]): Uint8Array {
  const fine = Math.max(...l.map((n) => n.q + n.dur)) + .03, N = Math.ceil(fine * HZ), b = new Uint8Array(44 + N * 2), v = new DataView(b.buffer), s = (o: number, t: string): void => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + N * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, N * 2, true);
  for (let i = 0; i < N; i++) { const t = i / HZ; let x = 0; for (const n of l) { const k = t - n.q; if (k < 0 || k > n.dur) continue; const g = k < .008 ? .0001 * (n.vol / .0001) ** (k / .008) : n.vol * (.0001 / n.vol) ** ((k - .008) / (n.dur - .008)), fa = (k * n.f) % 1; x += g * (n.tipo === 'triangle' ? 4 * Math.abs(fa - .5) - 1 : Math.sin(2 * Math.PI * fa)); } v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true); }
  return b;
}
function suona(l: Nota[]): void {
  const k = l.map((n) => [n.f, n.tipo, n.q.toFixed(3), n.vol, n.dur].join('_')).join('-'); let p = PRONTI.get(k);
  if (!p) { const nome = 'suono-' + [...k].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36) + '.wav', f = new File(Paths.cache, nome); if (!f.exists) { f.create(); f.write(onda(l)); } p = createAudioPlayer({ uri: f.uri }); PRONTI.set(k, p); }
  void p.seekTo(0); p.play();
}
/* quel tanto di AudioContext che suoni.ts usa: raccoglie le note di un suono e le fa partire insieme */
export class Suono {
  state = 'running'; destination = {}; private l: Nota[] = []; private fa = false;
  constructor() { if (Platform.OS !== 'web') void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false } as any).catch(() => { /* pazienza */ }); }
  get currentTime(): number { return 0; } resume(): Promise<void> { return Promise.resolve(); }
  createGain(): any { const g: any = { vol: .05, q: 0, dur: .1, connect() { /* niente */ }, gain: { setValueAtTime: (_v: number, q: number) => { g.q = q; }, exponentialRampToValueAtTime: (v: number, t: number) => { if (v > .001) g.vol = v; else g.dur = t - g.q; } } }; return g; }
  createOscillator(): any { const io = this, o: any = { type: 'sine', frequency: { value: 440 }, g: null, connect(g: any) { o.g = g; }, start() { /* parte con le altre */ }, stop() { if (o.g) io.l.push({ f: o.frequency.value, tipo: o.type, q: o.g.q, vol: o.g.vol, dur: o.g.dur }); if (!io.fa) { io.fa = true; queueMicrotask(() => { const l = io.l; io.l = []; io.fa = false; try { suona(l); } catch { /* senza suono si va avanti */ } }); } } }; return o; }
}
