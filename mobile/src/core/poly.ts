/* POLYFILL SINCRONO per far girare 100% di `src/dati/` intatto su React Native.
   Carica tutte le chiavi da AsyncStorage in memoria PRIMA di caricare `dati/dati.ts`,
   cosi' `localStorage.getItem/setItem` resta sincrono e le scritture vengono persistite
   in coda per chiave su AsyncStorage senza mai perdere aggiornamenti rapidi. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import type { ApiLM } from './dati/dati';

type Listener = (ev: { type: string; detail?: unknown }) => void;

const cache = new Map<string, string>();
const writeQueues = new Map<string, Promise<void>>();
const listeners = new Map<string, Set<Listener>>();

function enqueue(key: string, task: () => Promise<void>): void {
  const prev = writeQueues.get(key) ?? Promise.resolve();
  const next = prev.then(task).catch(() => { /* ignora errore transitorio di storage */ });
  writeQueues.set(key, next);
}

const storageShim = {
  get length(): number {
    return cache.size;
  },
  key(index: number): string | null {
    if (index < 0 || index >= cache.size) return null;
    const keys = Array.from(cache.keys());
    return keys[index] ?? null;
  },
  getItem(key: string): string | null {
    const val = cache.get(String(key));
    return val === undefined ? null : val;
  },
  setItem(key: string, value: string): void {
    const k = String(key);
    const v = String(value);
    cache.set(k, v);
    enqueue(k, () => AsyncStorage.setItem(k, v));
  },
  removeItem(key: string): void {
    const k = String(key);
    cache.delete(k);
    enqueue(k, () => AsyncStorage.removeItem(k));
  },
  clear(): void {
    const keys = Array.from(cache.keys());
    cache.clear();
    keys.forEach((k) => enqueue(k, () => AsyncStorage.removeItem(k)));
  },
};

function addListener(type: string, fn: Listener): void {
  if (typeof fn !== 'function') return;
  let set = listeners.get(type);
  if (!set) {
    set = new Set<Listener>();
    listeners.set(type, set);
  }
  set.add(fn);
}

function removeListener(type: string, fn: Listener): void {
  listeners.get(type)?.delete(fn);
}

function dispatch(ev: { type: string; detail?: unknown }): boolean {
  const set = listeners.get(ev.type);
  if (!set || set.size === 0) return true;
  Array.from(set).forEach((fn) => {
    try {
      fn(ev);
    } catch {
      /* non bloccare gli altri listener */
    }
  });
  return true;
}

class CustomEventShim<T = unknown> {
  type: string;
  detail: T | undefined;
  constructor(type: string, init?: { detail?: T }) {
    this.type = type;
    this.detail = init?.detail;
  }
}

let polyInstalled = false;

export function installGlobals(): void {
  if (polyInstalled) return;
  polyInstalled = true;
  const g = globalThis as Record<string, unknown>;

  if (!g.window) {
    g.window = globalThis;
  }
  g.localStorage = storageShim;
  g.CustomEvent = CustomEventShim;

  const eventTarget = {
    addEventListener: addListener,
    removeEventListener: removeListener,
    dispatchEvent: dispatch,
  };

  if (typeof (globalThis as { addEventListener?: unknown }).addEventListener !== 'function') {
    g.addEventListener = eventTarget.addEventListener;
    g.removeEventListener = eventTarget.removeEventListener;
    g.dispatchEvent = eventTarget.dispatchEvent;
  }
  if (!g.document) {
    g.document = {
      addEventListener: addListener,
      removeEventListener: removeListener,
      dispatchEvent: dispatch,
      documentElement: { scrollTop: 0 },
      activeElement: null,
    };
  }
  if (!g.navigator) {
    g.navigator = {};
  }
  const nav = g.navigator as Record<string, unknown>;
  if (typeof nav.vibrate !== 'function') {
    nav.vibrate = () => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      return true;
    };
  }
  if (!g.LMLog) {
    g.LMLog = {
      add: () => {},
      errore: (_cat: string, _testo: string) => {},
      evento: () => {},
    };
  }
}

export function subscribeEvent(type: string, fn: Listener): () => void {
  addListener(type, fn);
  return () => removeListener(type, fn);
}

let hydrated = false;

export async function hydrateStorage(): Promise<void> {
  if (hydrated) return;
  try {
    const keys = await AsyncStorage.getAllKeys();
    if (keys.length > 0) {
      const pairs = await AsyncStorage.multiGet(keys);
      for (const [k, v] of pairs) {
        if (v !== null && v !== undefined) {
          cache.set(k, v);
        }
      }
    }
  } catch {
    /* prima apertura o storage vuoto */
  }
  hydrated = true;
}

let corePromise: Promise<ApiLM> | null = null;
let loadedLM: ApiLM | null = null;

export function getLM(): ApiLM {
  if (!loadedLM) {
    throw new Error('Core LifeMax non ancora inizializzato');
  }
  return loadedLM;
}

export function initCore(): Promise<ApiLM> {
  if (corePromise) return corePromise;
  corePromise = (async () => {
    installGlobals();
    await hydrateStorage();
    // Caricamento ritardato intenzionale: `dati.ts` esegue `avviaOrologio()`,
    // `avviaAnnulla()`, `avviaStato()` e `sistemaSpazio()` al require, quando
    // AsyncStorage e' gia' completamente idratato in `cache`.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('./dati/dati') as { LM: ApiLM };
    loadedLM = mod.LM;
    return mod.LM;
  })();
  return corePromise;
}

export async function flushStorage(): Promise<void> {
  await Promise.all(Array.from(writeQueues.values()));
}
