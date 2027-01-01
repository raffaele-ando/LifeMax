/* I BACKUP NEL CLOUD

   Una copia è lo stato intero di com'era il cloud, in fette sotto
   `users/{uid}/copie/{id}/parti/`, con un documento piccolo che la descrive
   (quando, quanti elementi, il nome nel profilo). Elencarle vuol dire
   leggere solo i documenti piccoli: prima, per aprire «Backup», si
   scaricavano tutte intere — cinque megabyte dopo dieci riaperture.
   Si fanno al massimo una volta al giorno (più quelle prima di un
   ripristino), e ne restano le ultime trenta del giorno e dieci delle
   altre (vedi `COPIE_PRIMA_DI`). */
import { log, messaggio, parseJson } from './attrezzi';
import { affetta } from './documenti';
import { FSM, SCHEMA, currentUser, db, sincronizza } from './nuvola';
import type { CopiaNelCloud } from './nuvola';

/* quante copie di sicurezza tenere nel cloud, e ogni quanto farne una.
   LE COPIE DEL GIORNO HANNO I LORO POSTI (verifica 4, V4-06): prima le
   trenta erano di qualunque tipo, e trenta ritocchi alla visione (una copia
   «prima di cambiare il profilo» ciascuno) buttavano fuori tutte le copie
   dei giorni prima — proprio quelle da cui ripartire. Adesso le copie del
   giorno sono trenta per conto loro, e tutte le altre («prima di…») dieci
   a parte. */
const COPIE_DA_TENERE = 30;
const COPIE_PRIMA_DI = 10;

export async function scriviCopia(uid: string, stato: Record<string, unknown>, motivo: string): Promise<void> {
  if (!FSM || !db) return;
  const fs = FSM, base = db;
  try {
    const testo = JSON.stringify(stato);
    const parti = affetta(testo);
    const id = String(Date.now()) + '-' + Math.random().toString(36).slice(2, 6);
    const prof = (stato['profilo'] && typeof stato['profilo'] === 'object') ? stato['profilo'] as Record<string, unknown> : {};
    const b = fs.writeBatch(base);
    parti.forEach(function (t, i) { b.set(fs.doc(base, 'users', uid, 'copie', id, 'parti', String(i)), { data: t }); });
    b.set(fs.doc(base, 'users', uid, 'copie', id), {
      ts: Number(stato['updatedAt']) || Date.now(), salvato: Date.now(), motivo: motivo,
      ricchezza: window.LM.ricchezza(stato), n: parti.length,
      nome: String(prof['nome'] || ''), visione: String(prof['visione'] || '').slice(0, 120), schema: SCHEMA
    });
    await b.commit();
    log('info', 'copia di sicurezza nel cloud', motivo + ' · ' + Math.round(testo.length / 1024) + ' KB');
  } catch (e) { log('avviso', 'copia di sicurezza nel cloud non riuscita', messaggio(e)); }
}

export async function potaCopie(uid: string): Promise<void> {
  if (!FSM || !db) return;
  const fs = FSM, base = db;
  try {
    const q = await fs.getDocs(fs.collection(base, 'users', uid, 'copie'));
    const tutte: { id: string; salvato: number; n: number; delGiorno: boolean }[] = [];
    q.forEach(function (d) { const v = d.data() || {}; tutte.push({ id: d.id, salvato: Number(v.salvato) || 0, n: Number(v.n) || 0, delGiorno: v.motivo === 'copia-del-giorno' }); });
    tutte.sort(function (a, b) { return b.salvato - a.salvato; });
    const via = tutte.filter(function (c) { return c.delGiorno; }).slice(COPIE_DA_TENERE)
      .concat(tutte.filter(function (c) { return !c.delGiorno; }).slice(COPIE_PRIMA_DI))
      /* UNA AL MESE RESTA PER SEMPRE: la più recente di ogni mese. Le altre
         sono doppioni, questa è la strada per tornare a due anni fa */
      .filter(function (c) {
        const mese = new Date(c.salvato).toISOString().slice(0, 7);
        return !c.salvato || tutte.some(function (x) { return x !== c && x.salvato > c.salvato && new Date(x.salvato).toISOString().slice(0, 7) === mese; });
      });
    if (!via.length) return;
    const b = fs.writeBatch(base);
    via.forEach(function (c) {
      for (let i = 0; i < c.n; i++) b.delete(fs.doc(base, 'users', uid, 'copie', c.id, 'parti', String(i)));
      b.delete(fs.doc(base, 'users', uid, 'copie', c.id));
    });
    await b.commit();
    log('info', 'copie di sicurezza nel cloud sfoltite', via.length + ' tolte, ne restano ' + (tutte.length - via.length));
  } catch (e) { log('avviso', 'non riesco a sfoltire le copie nel cloud', messaggio(e)); }
}

export async function elencaCopie(): Promise<CopiaNelCloud[]> {
  if (!currentUser || !FSM || !db) return [];
  try {
    const q = await FSM.getDocs(FSM.collection(db, 'users', currentUser.uid, 'copie'));
    const out: CopiaNelCloud[] = [];
    q.forEach(function (d) {
      const v = d.data() || {};
      out.push({ id: d.id, ts: Number(v.ts) || 0, salvato: Number(v.salvato) || 0, ricchezza: Number(v.ricchezza) || 0,
        nome: String(v.nome || ''), visione: String(v.visione || ''), motivo: String(v.motivo || '') });
    });
    return out.sort(function (a, b) { return (b.salvato || b.ts) - (a.salvato || a.ts); });
  } catch (e) {
    log('errore', 'non riesco a leggere le copie nel cloud', messaggio(e));
    return [];
  }
}

/* LE COPIE DELLA VERSIONE DI PRIMA (users/{uid}/backups): intere, una per
   documento. Sono lì da mesi e possono essere tante e pesanti, quindi si
   leggono solo a richiesta. È qui che sta il profilo di prima, per chi se
   l'è visto azzerare da un dispositivo nuovo. */
export async function elencaCopieVecchie(): Promise<CopiaNelCloud[]> {
  if (!currentUser || !FSM || !db) return [];
  try {
    const q = await FSM.getDocs(FSM.collection(db, 'users', currentUser.uid, 'backups'));
    const out: CopiaNelCloud[] = [];
    q.forEach(function (d) {
      const v = d.data() || {};
      const s = parseJson(String(v.data || ''));
      const prof = (s && s['profilo'] && typeof s['profilo'] === 'object') ? s['profilo'] as Record<string, unknown> : {};
      out.push({ id: d.id, ts: Number(v.updatedAt) || +d.id || 0, salvato: Number(v.salvato) || 0, ricchezza: s ? window.LM.ricchezza(s) : 0,
        nome: String(prof['nome'] || ''), visione: String(prof['visione'] || '').slice(0, 120), vecchia: true });
    });
    return out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  } catch (e) {
    log('errore', 'non riesco a leggere le copie vecchie nel cloud', messaggio(e));
    return [];
  }
}

/* si leggono e basta: niente si unisce e niente si scrive */
export async function statiDelleCopie(): Promise<Record<string, unknown>[]> {
  if (!currentUser) return [];
  const uid = currentUser.uid, out: Record<string, unknown>[] = [];
  const righe = (await elencaCopie()).concat(await elencaCopieVecchie());
  for (const c of righe) {
    try { const s = await leggiCopia(uid, String(c.id), !!c.vecchia); if (s) out.push(s); }
    catch (e) { log('errore', 'una copia non si legge cercando le sessioni', messaggio(e)); }
  }
  return out;
}

async function leggiCopia(uid: string, id: string, vecchia: boolean): Promise<Record<string, unknown> | null> {
  if (!FSM || !db) return null;
  if (vecchia) {
    const d = await FSM.getDoc(FSM.doc(db, 'users', uid, 'backups', id));
    const v = d.exists() ? d.data() : undefined;
    return v && typeof v.data === 'string' ? parseJson(v.data) : null;
  }
  const d = await FSM.getDoc(FSM.doc(db, 'users', uid, 'copie', id));
  const v = d.exists() ? d.data() : undefined;
  if (!v) return null;
  let t = '';
  for (let i = 0; i < (Number(v.n) || 0); i++) {
    const p = await FSM.getDoc(FSM.doc(db, 'users', uid, 'copie', id, 'parti', String(i)));
    const x = p.exists() ? p.data() : undefined;
    if (!x || typeof x.data !== 'string') return null;
    t += x.data;
  }
  return parseJson(t);
}

/* una copia dal cloud: unita, messa al posto di tutto, o solo il profilo */
export async function daCopia(id: string, modo: 'riprendi' | 'sostituisci' | 'profilo', vecchia: boolean): Promise<boolean> {
  if (!currentUser) return false;
  try {
    const obj = await leggiCopia(currentUser.uid, String(id), vecchia);
    if (!obj) return false;
    if (modo === 'profilo') {
      if (!window.LM.riprendiProfilo(obj['profilo'])) return false;
    } else {
      /* senza la copia di com'è adesso non si tocca niente (verifica 4, V4-02) */
      if (!window.LM.copiaPrima(modo === 'sostituisci' ? 'prima-di-sostituire-con-una-copia-dal-cloud' : 'prima-di-riprendere-una-copia-dal-cloud')) return false;
      if (window.LM.scordaPunti) window.LM.scordaPunti();
      if (modo === 'sostituisci') window.LM.ripristinaStato(obj); else window.LM.riprendiCopia(obj);
    }
    /* e prima di toccare il cloud, una copia di com'era */
    await sincronizza('copia ripresa', { motivoCopia: 'prima-di-' + (modo === 'profilo' ? 'riprendere-il-profilo' : modo === 'sostituisci' ? 'sostituire-con-una-copia' : 'riprendere-una-copia') });
    return true;
  } catch (e) {
    log('errore', 'non riesco a usare la copia dal cloud', messaggio(e));
    return false;
  }
}
