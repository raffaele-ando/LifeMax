/* FIREBASE. Il sito lo prende dalla rete; qui è nell'app, la stessa versione. Cambiano due cose sole:
   dove si ricorda l'accesso (la memoria del telefono) e la finestra di Google, che è quella di Android. */
import { memoria } from './memoria';
/* il client web del progetto Firebase: è pubblico, lo manda anche il sito */
const CLIENT = '168732828259-r62fu4bc9ppa5fdtljdmffj6qib16epa.apps.googleusercontent.com';
const ricordo = { getItem: async (k: string) => memoria.getItem('firebase:' + k), setItem: async (k: string, v: string) => { memoria.setItem('firebase:' + k, v); }, removeItem: async (k: string) => { memoria.removeItem('firebase:' + k); } };
const errore = (code: string, e?: any): any => Object.assign(new Error((e && e.message) || code), { code });
export async function moduli(u: string): Promise<any> {
  if (/firebase-app/.test(u)) return import('firebase/app');
  if (/firebase-firestore/.test(u)) { const f: any = await import('firebase/firestore'); return { ...f, initializeFirestore: (a: any, o: any) => f.initializeFirestore(a, { ...o, experimentalAutoDetectLongPolling: false, experimentalForceLongPolling: true }) }; }
  const a: any = await import('firebase/auth'); let qui: any = null;
  return { ...a, browserLocalPersistence: null, setPersistence: async () => { /* già detto sotto */ }, getRedirectResult: async () => null, signInWithRedirect: async () => { throw errore('auth/cancelled-popup-request'); },
    getAuth: (app: any) => qui || (qui = a.initializeAuth(app, a.getReactNativePersistence ? { persistence: a.getReactNativePersistence(ricordo) } : undefined)),
    signInWithPopup: async (auth: any) => {
      const { GoogleSignin, statusCodes } = await import('@react-native-google-signin/google-signin');
      try { GoogleSignin.configure({ webClientId: CLIENT }); await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true }); try { await GoogleSignin.signOut(); } catch { /* nessuno da far uscire */ } const r: any = await GoogleSignin.signIn(); if (r.type === 'cancelled') throw errore('auth/popup-closed-by-user'); const t = r.data?.idToken || (await GoogleSignin.getTokens()).idToken; return a.signInWithCredential(auth, a.GoogleAuthProvider.credential(t)); }
      catch (e: any) { if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) throw errore('auth/popup-closed-by-user', e); if (/NETWORK/i.test(String(e.code) + e.message)) throw errore('auth/network-request-failed', e); throw e; }
    } };
}
