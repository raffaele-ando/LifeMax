/* FIREBASE. Il sito lo prende dalla rete; qui è nell'app, la stessa versione. Cambiano due cose sole:
   dove si ricorda l'accesso (la memoria del telefono) e la finestra di Google, che è quella di Android. */
import { memoria } from './memoria';
/* il client web del progetto Firebase: è pubblico, lo manda anche il sito */
const CLIENT = '168732828259-r62fu4bc9ppa5fdtljdmffj6qib16epa.apps.googleusercontent.com';
const ricordo = { getItem: async (k: string) => memoria.getItem('firebase:' + k), setItem: async (k: string, v: string) => { memoria.setItem('firebase:' + k, v); }, removeItem: async (k: string) => { memoria.removeItem('firebase:' + k); } };
const errore = (code: string, e?: any): any => Object.assign(new Error((e && e.message) || code), { code });
/* nelle prove: il Firebase in piccolo di prove/comune/emulatore.ts, raggiunto con `adb reverse`, e un
   Google finto. Nell'app che si pubblica EXPO_PUBLIC_PROVE non c'è, e questo ramo resta fuori. */
async function finto(u: string, f: { auth: number; firestore: number; progetto: string }): Promise<any> {
  if (/firebase-app/.test(u)) { const a: any = await import('firebase/app'); return { ...a, initializeApp: (c: any) => a.initializeApp({ ...c, projectId: f.progetto, apiKey: 'fake-api-key', authDomain: '127.0.0.1' }) }; }
  if (/firebase-firestore/.test(u)) { const s: any = await import('firebase/firestore'); return { ...s, initializeFirestore: (a: any) => { const db = s.initializeFirestore(a, { experimentalForceLongPolling: true }); s.connectFirestoreEmulator(db, '127.0.0.1', f.firestore); return db; } }; }
  const a: any = await import('firebase/auth'); let qui: any;
  return { ...a, browserLocalPersistence: null, setPersistence: async () => { /* niente */ }, getRedirectResult: async () => null, getAuth: (app: any) => { if (!qui) { qui = a.initializeAuth(app, { persistence: a.getReactNativePersistence(ricordo) }); a.connectAuthEmulator(qui, 'http://127.0.0.1:' + f.auth, { disableWarnings: true }); } return qui; },
    signInWithPopup: (x: any) => { const c = (globalThis as any).__pagina.__chi; return a.signInWithCredential(x, a.GoogleAuthProvider.credential(JSON.stringify({ sub: c.sub, email: c.email, email_verified: true, name: c.email }))); } };
}
/* …oppure, per i calendari, un utente già dentro e un cloud che risponde e basta: il gettone lo firma la prova */
function utenteFinto(): any {
  const W = (globalThis as any).__pagina, no = { exists: () => false, data: () => undefined, id: 'x' }, lotto: any = { set: () => lotto, delete: () => lotto, commit: async () => { /* fatto */ } }, chi = { uid: memoria.getItem('prova.utente'), email: 'prova@esempio.it', displayName: 'Prova', photoURL: null, getIdToken: async () => W.__gettone || memoria.getItem('prova.gettone') };
  return { initializeApp: () => ({}), getAuth: () => ({}), onAuthStateChanged: (_a: any, f: any) => { setTimeout(() => f(chi), 0); return () => { /* niente */ }; }, GoogleAuthProvider: class { setCustomParameters(): void { /* niente */ } }, setPersistence: async () => { /* niente */ }, getRedirectResult: async () => null, signOut: async () => { /* niente */ },
    getFirestore: () => ({}), initializeFirestore: () => ({}), doc: () => ({}), collection: () => ({}), query: () => ({}), where: () => ({}), orderBy: () => ({}), limit: () => ({}), getDoc: async () => no, getDocs: async () => ({ forEach() { /* nessuno */ }, docs: [], empty: true }), getDocFromServer: async () => no, getDocsFromServer: async () => ({ forEach() { /* nessuno */ }, docs: [] }), setDoc: async () => { /* fatto */ }, deleteDoc: async () => { /* fatto */ }, onSnapshot: () => () => { /* niente */ }, serverTimestamp: () => ({}), writeBatch: () => lotto, runTransaction: (_d: any, f: any) => f({ get: async () => no, set() { /* fatto */ }, delete() { /* fatto */ } }) };
}
export async function moduli(u: string): Promise<any> {
  if (process.env.EXPO_PUBLIC_PROVE) { if (memoria.getItem('prova.utente')) return utenteFinto(); const f = memoria.getItem('prova.cloud'); if (f) return finto(u, JSON.parse(f)); }
  if (/firebase-app/.test(u)) return import('firebase/app');
  if (/firebase-firestore/.test(u)) { const f: any = await import('firebase/firestore'); return { ...f, initializeFirestore: (a: any, o: any) => f.initializeFirestore(a, { ...o, experimentalAutoDetectLongPolling: false, experimentalForceLongPolling: true }) }; }
  const a: any = await import('firebase/auth'); let qui: any = null;
  return { ...a, browserLocalPersistence: null, setPersistence: async () => { /* già detto sotto */ }, getRedirectResult: async () => null, signInWithRedirect: async () => { throw errore('auth/cancelled-popup-request'); },
    getAuth: (app: any) => qui || (qui = a.initializeAuth(app, a.getReactNativePersistence ? { persistence: a.getReactNativePersistence(ricordo) } : undefined)),
    signInWithPopup: async (auth: any) => {
      const { GoogleSignin, statusCodes } = await import('@react-native-google-signin/google-signin');
      try { GoogleSignin.configure({ webClientId: CLIENT }); await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true }); try { await GoogleSignin.signOut(); } catch { /* nessuno da far uscire */ } const r: any = await GoogleSignin.signIn(); if (r.type === 'cancelled') throw errore('auth/popup-closed-by-user'); const t = r.data?.idToken || (await GoogleSignin.getTokens()).idToken; return a.signInWithCredential(auth, a.GoogleAuthProvider.credential(t)); }
      catch (e: any) { if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) throw errore('auth/popup-closed-by-user', e); if (/NETWORK/i.test(String(e.code) + e.message)) throw errore('auth/network-request-failed', e);
        /* l'app non è (ancora) nel progetto Firebase con la sua firma: per Google è un indirizzo che non conosce. Le parole in parole-app.js */
        if (String(e.code) === '10' || /DEVELOPER_ERROR/.test(String(e.code) + e.message)) throw errore('auth/unauthorized-domain', e); if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw errore('auth/operation-not-allowed', e); throw e; }
    } };
}
