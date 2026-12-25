/* I NOMI CHE NON SI CAMBIANO MAI.

   Cartelle e file si riordinano; questi no. Li conoscono i dati già scritti
   nei browser, i backup, il database, l'app installata sul telefono, Google e
   Microsoft: cambiarne uno non rompe niente di visibile, e il giorno dopo
   qualcuno apre l'app e la trova vuota.

   Si guarda il sito COSTRUITO e la configurazione, non i sorgenti. Un nome
   nuovo si aggiunge; toglierne uno vuol dire aver scritto prima come si
   leggono i dati che ce l'hanno.

   node prove/progetto/nomi-fissi.ts */
import fs from 'fs';
import path from 'path';
import { RAMO, SERVITO as SITO } from '../comune/dove.ts';
let guai = 0;
const ok = (n, c, d?: any) => { if (!c) guai++; console.log('  ' + (c ? 'ok  ' : 'KO  ') + n + (d ? '  → ' + d : '')); };
const leggi = (f) => fs.readFileSync(path.join(RAMO, f), 'utf8');
const pacco = fs.readdirSync(path.join(SITO, 'pacco')).filter((f) => f.endsWith('.js')).map((f) => leggi('sito/pacco/' + f)).join('\n');
const ci = (testo, n) => ["'" + n + "'", '"' + n + '"', '`' + n + '`'].some((x) => testo.includes(x));

const CHIAVI = ('lifemax.v2 lifemax.backups.v1 lifemax.generazione lifemax.annulla.v1 lifemax.annulla.p. lifemax.archivio. lifemax.diario. lifemax.daparte. lifemax.recupero. ' +
  'lifemax.bozze lifemax.log.v1 lifemax.ponte lifemax.ponte.dove lifemax.calendari.google lifemax.calendari.microsoft lifemax.calendari.microsoft.attesa lifemax.calendari.qui ' +
  'lifemax.calendari.ritorno lifemax.calendari.servizio lifemax.calendari.specchio lifemax.promemoria.cfg lifemax.promemoria.chiaveIscritta lifemax.promemoria.fissa lifemax.promemoria.id ' +
  'lifemax.promemoria.ultimo lm-account-unito lm-dispositivo lm-sospeso lm-uscita-in-attesa lm-ultima-sincronia lm-ultimo-istante lm-scarto-orologio lm-copie-riesaminate lm-esempio-lasciato ' +
  'lm-traslocato lm-checkin-chiesto').split(' ');
const TRASLOCO = 'lifemax-trasloco-attendi lifemax-trasloco-dati lifemax-trasloco-errore lifemax-trasloco-pronto lifemax-trasloco-ricevuti lifemax-trasloco-rifiutato'.split(' ');
const FIRESTORE = ['users', 'pezzi', 'copie', 'parti', 'dispositivi', 'backups', 'registro'];
const manca = (l, t) => l.filter((n) => !ci(t, n));
const dice = (nome, l) => ok(nome, !l.length, l.length ? 'mancano: ' + l.join(', ') : '');

dice('le chiavi della memoria del browser', manca(CHIAVI, pacco));
dice('i messaggi fra il vecchio indirizzo e il nuovo', manca(TRASLOCO, pacco));
dice('i nomi nel database', manca(FIRESTORE, pacco));
ok('il progetto Firebase', pacco.includes('lifemax-9dc63'));
{ const r = leggi('firestore.rules'); ok('le regole del database: ognuno legge solo il suo', /match \/users\/\{uid\}/.test(r) && /match \/\{document=\*\*\}/.test(r) && (r.match(/request\.auth\.uid == uid/g) || []).length === 2); }

const w = leggi('wrangler.jsonc');
ok('il Worker e il deposito dei calendari', /"name": "lifemax"/.test(w) && /"name": "SENTINELLA", "class_name": "Sentinella"/.test(w) && /"tag": "v1", "new_sqlite_classes": \["Sentinella"\]/.test(w));
const main = (/"main": "([^"]+)"/.exec(w) || [])[1] || '';
ok('il codice del Worker è dove dice la configurazione, e porta la classe', fs.existsSync(path.join(RAMO, main)) && /export\s*\{[^}]*\bSentinella\b|export class Sentinella/.test(leggi(main)), main);
const server = fs.readdirSync(path.join(RAMO, path.dirname(main))).map((f) => leggi(path.dirname(main) + '/' + f)).join('\n');
dice('le strade del server', ['/api/calendari/stato', '/__/auth/', '/__/firebase/'].filter((x) => !(server + pacco).includes(x)));
dice('dove tornano Google e Microsoft', ['google', 'microsoft'].filter((p) => !new RegExp('/ritorno').test(server)));

const man = JSON.parse(leggi('sito/manifest.webmanifest'));
ok('l’app installata parte da dove partiva', man.start_url === './index.html#/oggi' && man.scope === './', man.start_url);
dice('gli indirizzi pubblici', ['index.html', 'info.html', 'privacy.html', 'sw.js', 'promemoria/chiavi.html', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-180.png', 'icone/badge-96.png'].filter((f) => !fs.existsSync(path.join(SITO, f))));
ok('le viste hanno gli stessi indirizzi', ['oggi', 'giornata', 'inbox', 'rituali', 'plancia', 'esperimenti', 'scienza', 'profilo'].every((v) => ci(pacco, v)));
console.log(guai ? '\n>>> ' + guai + ' PROBLEMI' : '\n>>> TUTTO A POSTO');
process.exit(guai ? 1 : 0);
