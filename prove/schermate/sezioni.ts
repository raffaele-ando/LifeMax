/* Cambiare sezione non è ricaricare la pagina.
   Le tre sezioni di «Oggi» (Adesso, La giornata, Rituali) sono tre indirizzi
   diversi: ogni passaggio finiva in «cambio pagina» e si rialzava tutto a
   scaglioni, riga di linguette compresa — quella che hai appena toccato. Questa prova tiene ferme tre cose: che dentro la stessa
   porta si animi solo il corpo, che cambiando porta si animi tutto (perché lì
   è giusto), e che quello che sta FUORI dalla vista — la barra in basso, la
   colonna, la banda — non venga ricostruito né quando cambi sezione né quando
   spunti una cosa. In più controlla che le barre di sezione abbiano tutte la
   stessa forma: prima Oggi usava linguette sottolineate e le altre pastiglie.

   node prove/schermate/sezioni.ts        (CHROMIUM=/percorso/di/chrome se serve)  */
/* ALTRO DA SAPERE

   cambiare sezione non è ricaricare la pagina. Dentro la stessa porta si anima solo il
   corpo (titolo e riga di linguette restano immobili), cambiando porta si anima tutto,
   e quello che sta FUORI dalla vista — barra in basso, colonna, banda — non viene
   ricostruito né quando cambi sezione né quando spunti una cosa.

   Controlla anche che le barre di sezione abbiano tutte la stessa forma. Nasce da «se
   passo da una schermata all'altra deve ricaricare tutto». In coda guarda una cosa che
   col build può tornare rotta in silenzio: che il **Design lab non si scarichi finché
   non lo apri**.

   Sono centouno kilobyte fra codice e stile per una schermata in cui non entra quasi
   nessuno, e basta che qualcuno rimetta un `<script>` nel sorgente HTML per tornare a
   scaricarli a ogni avvio senza che se ne accorga nessuno. */
import { guai as fail, ok } from '../comune/conto.ts';
import { orologioFermo } from '../comune/orologio.ts';
import { servi } from '../comune/servi.ts';
import { ferma, pronta } from '../comune/ferma.ts';
import lancia from '../comune/lancia.ts';
(async()=>{const srv = await servi(8751);
const b=await lancia();
const p=await b.newPage({viewport:{width:390,height:900},hasTouch:true,isMobile:true});
const err=[];p.on('pageerror',e=>err.push(''+e));
const chiesti=[];p.on('request',q=>chiesti.push(q.url()));
await orologioFermo(p, '2026-08-18T10:30:00');
await p.goto('http://localhost:8751/index.html');await pronta(p);
await p.evaluate(()=>{localStorage.clear();LM.seedDemo();});await p.reload();await ferma(p);

const animazioni = () => p.evaluate(()=>{
  const q=s=>document.querySelector(s);
  /* `null` se quell'elemento non c'è: da quando il nome della schermata è
     scritto solo nella navigazione, la riga in cima esiste soltanto dove
     tiene un comando (Andamento, Esperimenti). Dove non c'è, non c'è niente
     da tenere fermo. */
  const attive=e=>e?e.getAnimations({subtree:false}).filter(a=>a.playState==='running').length:null;
  const v=document.getElementById('vista');
  const corpo=[...v.children].filter(e=>!e.classList.contains('topbar')&&!e.classList.contains('porta-nav'));
  return {classe:v.className, titolo:attive(q('#vista .topbar')), riga:attive(q('#vista .porta-nav')),
    corpo:corpo.reduce((n,e)=>n+attive(e),0)};
});

console.log('CAMBIO SEZIONE: l’intestazione e la riga stanno ferme');
await p.evaluate(()=>{location.hash='#/oggi';});await ferma(p);
await p.evaluate(()=>{[...document.querySelectorAll('.porta-nav > a')].find(x=>/La giornata/.test(x.textContent)).click()});
await p.waitForTimeout(70);
let a=await animazioni();
ok('la vista usa l’animazione di sezione', /sez-enter/.test(a.classe), a.classe);
ok('la testa non si muove (se c’è)', a.titolo===0 || a.titolo===null,
  a.titolo===null?'questa pagina non ha una testa':String(a.titolo)+' animazioni');
ok('la riga delle sezioni non si muove', a.riga===0, String(a.riga)+' animazioni');
ok('il corpo invece entra', a.corpo>0, String(a.corpo)+' animazioni');

console.log('\nCAMBIO PORTA: entra tutto, come prima');
await p.evaluate(()=>{location.hash='#/oggi';});await ferma(p);
await p.evaluate(()=>{document.querySelector('.tabbar [data-vai="plancia"]').click()});
await p.waitForTimeout(70);
a=await animazioni();
ok('la vista usa l’animazione di pagina', /vista-enter/.test(a.classe), a.classe);
/* La testa in cima ce l'hanno solo le due pagine che si LEGGONO («Perché
   funziona», «Design lab»), perché hanno un sottotitolo: le altre hanno il
   nome nella navigazione e in cima non tengono più niente — da quando la
   porta delle impostazioni è nella barra in basso, nemmeno «Andamento». Per
   controllare che la testa entri bisogna quindi andare su una di quelle. */
await p.evaluate(()=>{location.hash='#/oggi';});await ferma(p);
await p.evaluate(()=>{location.hash='#/scienza';});await p.waitForTimeout(70);
const aTesta=await animazioni();
ok('entra anche la testa, dove una testa c’è', aTesta.titolo>0, String(aTesta.titolo)+' animazioni');

console.log('\nQUELLO CHE STA FUORI DALLA VISTA NON SI RIFÀ');
const marca = () => p.evaluate(()=>{window.__mk=new WeakSet();
  ['.tabbar','#nav-lato','#sidebar-fondo','#banda-demo'].forEach(s=>{const r=document.querySelector(s);if(r)r.querySelectorAll('*').forEach(e=>window.__mk.add(e));});});
const sopravvissuti = () => p.evaluate(()=>{const o={};
  ['.tabbar','#nav-lato','#sidebar-fondo','#banda-demo'].forEach(s=>{const r=document.querySelector(s);
    const t=r?[...r.querySelectorAll('*')]:[];o[s]=t.length?t.filter(e=>window.__mk.has(e)).length+'/'+t.length:'—';});
  return o;});
await p.evaluate(()=>{location.hash='#/oggi';});await ferma(p);
await marca();
await p.evaluate(()=>{[...document.querySelectorAll('.porta-nav > a')].find(x=>/Rituali/.test(x.textContent)).click()});
await ferma(p);
let z=await sopravvissuti();
ok('cambiando sezione la barra in basso resta la stessa', z['.tabbar'].split('/')[0]===z['.tabbar'].split('/')[1], JSON.stringify(z));
await p.evaluate(()=>{location.hash='#/oggi';});await ferma(p);
await marca();
await p.evaluate(()=>{const b=document.getElementById('btn-fatto');if(b)b.click();});
await ferma(p);
z=await sopravvissuti();
ok('spuntando una cosa non si rifà niente fuori', Object.values(z).every((v: any)=>v==='—'||v.split('/')[0]===v.split('/')[1]), JSON.stringify(z));

console.log('\nLA RIGA DELLE SEZIONI NON SPARISCE MAI');
/* aprendo «le altre» si ridisegnava tutta la vista senza rimettere la riga:
   restava senza fino al ridisegno successivo */
await p.evaluate(()=>{localStorage.clear();LM.seedDemo();
  ['Rispondere alla mail del prof','Prep pasti per domani'].forEach(t=>LM.aggiungiAzione(t,'altro',{}));});
await p.evaluate(()=>{location.hash='#/oggi';});await p.reload();await ferma(p);
const rigaCe = () => p.evaluate(()=>{const r=document.querySelector('#vista .porta-nav');
  return !!r && r.getBoundingClientRect().height>1 && r.querySelectorAll('a').length;});
ok('c’è prima di aprire le altre', (await rigaCe())===3, String(await rigaCe()));
await p.evaluate(()=>{const b=document.getElementById('btn-altre');if(b)b.click();});await ferma(p);
ok('c’è ancora dopo averle aperte', (await rigaCe())===3, String(await rigaCe()));
await p.evaluate(()=>{const b=document.getElementById('btn-altre');if(b)b.click();});await ferma(p);
ok('e dopo averle richiuse', (await rigaCe())===3, String(await rigaCe()));

console.log('\nUNA SOLA FORMA PER LE BARRE DI SEZIONE');
const forme = {};
for (const v of ['oggi','giornata','inbox','plancia']) {
  await p.evaluate(x=>{location.hash='#/'+x;},v);await ferma(p);
  forme[v]=await p.evaluate(()=>[...document.querySelectorAll('#vista .segmenti')].map(e=>{
    const r=e.getBoundingClientRect();
    return (e.classList.contains('mini-seg')?'compatta':'sezioni')+':'+Math.round(r.height);}));
}
console.log('  '+JSON.stringify(forme));
const altezze=new Set(Object.values(forme).flat().filter((x: any)=>x.startsWith('sezioni')));
ok('le barre di sezione hanno tutte la stessa altezza', altezze.size===1, [...altezze].join(' '));

console.log('\nOGNI VOCE DELLE BARRE PORTA IL SUO SEGNO');
/* Un segno si trova prima di una parola. È già capitato di togliere le icone
   al gradino compatto per distinguerlo da quello sopra: la differenza si fa
   con la cornice, non levando l'unica cosa che si legge a colpo d'occhio. */
const nude = [];
for (const v of ['oggi','giornata','inbox','rituali','plancia','esperimenti']) {
  await p.evaluate(x=>{location.hash='#/'+x;},v);await ferma(p);
  (await p.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
    const out=[];
    document.querySelectorAll('#vista .porta-nav, #vista .att-tabs, #vista .sotto-seg, #vista .sez-nav').forEach(riga=>{
      if(!vis(riga))return;
      [...riga.children].filter(vis).forEach(c=>{
        if(!c.querySelector('svg.ico')) out.push(c.textContent.replace(/\s+/g,' ').trim().slice(0,20));
      });
    });
    return [...new Set(out)];
  })).forEach(x=>nude.push(v+': «'+x+'»'));
}
ok('nessuna voce senza icona', nude.length===0, nude.join(' | ')||'nessuna');

console.log('\nIL DESIGN LAB SI CARICA SOLO QUANDO LO APRI');
/* Centouno kilobyte fra codice e stile, per una schermata in cui non entra
   quasi nessuno: prima venivano scaricati e analizzati a ogni avvio, su ogni
   telefono, per niente. Basta che qualcuno metta un `import` in cima al file
   invece dell'`import()` dentro a `caricaLab`, e Vite lo rimette nel pezzo
   principale senza lamentarsi.
   IL NOME DEI DUE FILE È CAMBIATO ALFABETO: esbuild scriveva `lab.<esa>.js`,
   Vite scrive `lab-<base64url>.js`. La cosa che conta è la stessa. */
const eLab = (u) => /\/(?:lab|Vetrina)[.-][^/]*\.(js|css)$/.test(u);
const primaDelLab = chiesti.filter(eLab).length;
ok('finché non ci vai, non si scarica', primaDelLab===0, primaDelLab+' file');
await p.evaluate(()=>{location.hash='#/lab';});await p.waitForTimeout(1500);
const dopoIlLab = chiesti.filter(eLab).map(u=>u.split('/').pop());
ok('e appena ci vai arrivano tutti e due', dopoIlLab.length===2, dopoIlLab.join(', ')||'niente');
const montato = await p.evaluate(()=>{const r=document.getElementById('lab-radice');return r?r.children.length:-1;});
ok('e il laboratorio si monta davvero', montato>0,
  montato===0?'la schermata è rimasta vuota':(montato<0?'manca il contenitore':montato+' blocchi'));
await p.evaluate(()=>{location.hash='#/oggi';});await ferma(p);

ok('nessun errore JS', err.length===0, [...new Set(err)].join(' | '));
console.log(fail?'\n>>> '+fail+' PROBLEMI':'\n>>> TUTTO A POSTO');
await b.close();srv.close();process.exit(fail?1:0);})();
