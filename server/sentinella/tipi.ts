/* LE FORME della sentinella: che cosa passa fra il Worker, il suo database e i
   calendari. Solo tipi: qui non gira niente. */

export type Provenienza = 'google' | 'microsoft';
/* `project` è il second brain: si collega con lo stesso percorso */
export type Collegabile = Provenienza | 'project';

/* quello che Cloudflare mette in mano al Worker: legami e segreti */
export interface Ambiente {
  SENTINELLA: DurableObjectNamespace;
  ASSETS: Fetcher;
  SECOND_BRAIN: { scambia(permesso: string, corpo: { situazione: unknown }): Promise<{ errore?: string } | null> };
  PONTE_PER: string;
  INDIRIZZO: string; FIREBASE_PROGETTO: string; CHIAVI_FIREBASE: string; CHIAVE_CALENDARI: string;
  ORIGINI: string; RITORNI: string;
  GOOGLE_CLIENT_ID: string; GOOGLE_CLIENT_SECRET: string;
  MICROSOFT_CLIENT_ID: string; MICROSOFT_CLIENT_SECRET: string;
  PROJECT_ID_CLIENT: string; PROJECT_ID_SEGRETO: string; PROJECT_ID_URL: string; SECOND_BRAIN_URL: string;
}
/* tutto può mancare: senza segreti il servizio dice «non configurato» */
export type Env = Partial<Ambiente>;

export interface Client { id: string; segreto: string }
export interface ClientProject extends Client { base: string; risorsa: string }
export interface Config {
  base: string; progetto: string; chiaviFirebase: string; chiave: string;
  origini: string[]; ritorni: string[];
  google: Client; microsoft: Client; project: ClientProject;
}

export type TipoErrore = 'token' | 'sparito' | 'rete' | 'permesso' | 'esiste' | 'revocato' | 'altro';

/* un permesso: quello breve, quando scade, e quello che lo rinnova */
export interface Permesso { at: string; scade: number; rt: string }
export interface Calendario { id: string; nome: string; lettura: boolean; principale: boolean }

/* L'EVENTO NEUTRO (vedi la testa di fornitori.ts) */
export interface Evento {
  id: string; t?: string; v?: string; via?: boolean; fuori?: boolean; org?: boolean; altri?: boolean;
  tg?: boolean; di?: string; df?: string; i?: number; f?: number;
  /* li aggiunge `cambi`: di che fornitore e di che calendario è */
  p?: string; c?: string;
}
export interface Tempo { tuttoIlGiorno: boolean; dataInizio: string; dataFine: string; inizio: number; fine: number }
export interface Scrittura { testo?: string; tempo?: Tempo; se?: string }
export interface Pagina { eventi: Evento[]; pagina: string; gettone: string }

export interface Fornitore {
  nome: string;
  autorizza(cfg: Client, stato: string, sfida: string, redirect: string): string;
  scambia(cfg: Client, codice: string, verificatore: string, redirect: string): Promise<Permesso>;
  rinnova(cfg: Client, rt: string): Promise<Permesso>;
  revoca(cfg: Client, rt: string): Promise<void>;
  email(at: string, elenco: Calendario[]): Promise<string>;
  calendari(at: string): Promise<Calendario[]>;
  pagina(at: string, cal: string, o: { da: number; a: number; gettone: string; pagina: string }): Promise<Pagina>;
  evento(at: string, cal: string, id: string): Promise<Evento | null>;
  aggiorna(at: string, cal: string, id: string, w: Scrittura): Promise<Evento>;
  togli(at: string, cal: string, id: string): Promise<void>;
  crea(at: string, cal: string, testo: string, tempo: Tempo | undefined, chiave: string): Promise<Evento>;
}

/* UNA MODIFICA da riportare nel calendario, e com'è andata */
export interface Operazione { k: string; p: Provenienza; tipo: string; c?: string; id?: string; w?: Scrittura; testo?: string; tempo?: Tempo; chiave?: string }
export interface Esito { ok: boolean; e?: Evento | null; tipo?: string; conflitto?: boolean; definitivo?: boolean }

/* quello che arriva dal Worker: scritto da chi chiama, quindi ogni campo può
   mancare o essere altro, e chi lo legge lo controlla */
export interface Corpo {
  p: Collegabile; stato?: string; codice?: string; errore?: string; legame?: string; biscotto?: string; ritorno?: string; h?: string;
  accesi?: Partial<Record<Provenienza, unknown[]>>; dopo?: number; c?: string; id?: string; ops?: Operazione[]; situazione?: unknown;
}

/* LE RIGHE DEL DATABASE, tabella per tabella */
export interface RigaConto { p: Collegabile; email: string; rt: string; at: string; at_scade: number; stato: string; dal: number }
export interface RigaCal { p: string; c: string; nome: string; lettura: number; principale: number; acceso: number; token: string | null; pieno: number }
export interface RigaEv { p: string; c: string; id: string; j: string; seq: number; agg: number }
export interface RigaCoda { k: string; p: string; j: string; stato: string; tent: number; prossimo: number; esito: string; ts: number }
export interface RigaAttesa { s: string; p: Collegabile; ver: string; ritorno: string; scade: number; legame: string; partito: number }
export interface RigaPendente { p: string; segreto: string; rt: string; at: string; at_scade: number; email: string; cal: string; scade: number }
