/* LE FORME del postino: che cosa arriva dall'app e che cosa resta in KV. Solo
   tipi: qui non gira niente. */

/* il telefono, visto dal servizio push */
export interface Iscrizione { endpoint: string; keys: { p256dh: string; auth: string } }
export interface Vapid { pubblica: string; privata: string; soggetto: string }
/* `sale`, `rs` e `coppia` si danno solo nelle prove, per confrontare i byte */
export interface Opzioni { sale?: Uint8Array; rs?: number; coppia?: CryptoKeyPair; ttl?: number; urgenza?: string }

export interface Voce { id: string; ora: string; ripete: boolean; tipo?: string; giorni?: number[]; titolo: string; corpo?: string; vai?: string }
export interface Silenzio { on: boolean; da: string; a: string }
export interface Piano {
  iscrizione?: Iscrizione; fuso?: string; giorno?: string; silenzio?: Silenzio | null;
  numero?: number | null; voci?: Voce[]; inviate?: string[]; aggiornato?: number;
}
export interface OraLocale { giorno: string; minuti: number; settimana: number }
export interface Giro { dovute: Voce[]; segni: string[]; giornoLocale: string; locale: OraLocale }

export interface Env { PROMEMORIA: KVNamespace; VAPID_PUBBLICA: string; VAPID_PRIVATA: string; VAPID_SOGGETTO: string }
