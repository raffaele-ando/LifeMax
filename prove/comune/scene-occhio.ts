/* LE SCENE DEL GIRO 6: ogni schermata, ogni pannello e gli stati che di
   solito non si fotografano. `prova` è un selettore che deve esserci e
   vedersi: se manca, la foto non è quella che dice il nome e lo script lo
   scrive. I passi con `async` si aspettano. */
const J = JSON.stringify;
const clic = (sel, txt?: any) => `(()=>{const b=[...document.querySelectorAll(${J(sel)})].find(x=>x.offsetParent!==null&&(!${J(txt || '')}||x.textContent.includes(${J(txt || '')})));if(!b)throw new Error('manca '+${J(sel + ' ' + (txt || ''))});b.click();})()`;
const id = (i) => `(()=>{const b=document.getElementById(${J(i)});if(!b)throw new Error('manca #'+${J(i)});b.click();})()`;
const imp = (i?: any) => [id('imp-tutte')].concat(i ? [id(i)] : []);
const rit = (q) => `(()=>{const s=document.querySelector('#vista .rit-blocco[data-rit=${J(q)}]');if(!s)throw new Error('manca rituale '+${J(q)});if(!s.classList.contains('aperto'))s.querySelector('.rit-riga').click();s.scrollIntoView({block:'start'});window.scrollBy(0,-90);})()`;
const tab = (n) => `(()=>{const b=document.querySelectorAll('#att-tabs button, #att-tabs a')[${n}];if(!b)throw new Error('manca linguetta');b.click();})()`;
const scrivi = (sel, t) => `(()=>{const e=document.querySelector(${J(sel)});if(!e)throw new Error('manca '+${J(sel)});e.scrollIntoView({block:'center'});e.focus();const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(e,${J(t)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`;
const LUNGO = 'Preparare la documentazione completa per la richiesta di finanziamento europeo con tutti gli allegati firmati e protocollati, poi spedirla a Massimiliano';
const VUOTA = `(()=>{LM.reset();const s=LM.load();s.onboarded=true;s.demo=false;s.profilo.nome='Anna';LM.save();})()`;
const PIENA = `(()=>{const l=${J(LUNGO)};for(let i=0;i<14;i++){LM.aggiungiAzione(i%3?('Cosa numero '+(i+1)):l,['studio','salute','lavoro'][i%3]);LM.aggiungiBacklog(i%3?('Attività in lista '+(i+1)):l,['studio','salute','lavoro'][i%3],true);}LM.cattura&&LM.cattura(l);const s=LM.load();s.profilo.nome='Massimiliano Bartolomeo';s.aree[0].nome='Sviluppo professionale e carriera universitaria';s.abitudini[0].testo=l;LM.save();})()`;
const CAL = `(()=>{const s=LM.load();s.profilo.calendari={idGoogle:'x.apps.googleusercontent.com',google:{collegato:true,email:'io@esempio.it',calendari:{'io@esempio.it':{nome:'io@esempio.it',on:false,areaId:'lavoro'},'lavoro@gruppo':{nome:'Lavoro',on:true,areaId:'lavoro'},'feste@gruppo':{nome:'Festività italiane',on:false,areaId:'altro',lettura:true}}},esito:{ts:Date.now()-3600000,ok:true,testo:'2 attività nuove, 1 aggiornata.'}};LM.save();})()`;
const FINITA = `(()=>{const s=LM.load(),t=LM.todayKey();s.azioni.forEach(a=>{if(a.data===t){a.done=true;a.doneAt=Date.now();}});s.abitudini.forEach(h=>{h.fatti[t]=true;});LM.save();})()`;
const B = '#sheet-corpo > *';
/* la spunta è una sola: cerchio da 24, bersaglio da 44, a sinistra del nome;
   e i nomi di uno stesso elenco cominciano tutti alla stessa altezza */
const SPUNTE = `(()=>{const l=[...document.querySelectorAll('.lista-azione.spunta,.ab-spunta,.spunta-tonda')].filter(e=>e.offsetParent);if(!l.length)return 'nessuna spunta';for(const e of l){const c=getComputedStyle(e,'::before');if(e.offsetWidth!==44||parseFloat(c.width)!==24)return 'spunta da '+c.width+' in '+e.offsetWidth;const r=e.parentElement.getBoundingClientRect();if(e.getBoundingClientRect().left-r.left>24)return 'la spunta non è a sinistra';}const x=[...document.querySelectorAll('.att-riga .lista-corpo')].map(e=>Math.round(e.getBoundingClientRect().left));return x.length&&Math.max(...x)-Math.min(...x)>1?'i nomi partono da '+[...new Set(x)].join(' e '):'';})()`;
/* un vuoto: un disegno, un titolo, al massimo un tasto pieno, e il disegno si ferma da solo */
const VUOTO = `(()=>{const v=[...(document.querySelector('#sheet-overlay:not([hidden])')||document).querySelectorAll('.vuoto')].filter(e=>e.offsetParent);if(v.length!==1)return v.length+' vuoti';const e=v[0];if(!e.querySelector('svg.illo'))return 'manca il disegno';if(e.querySelectorAll('b').length!==1)return 'il titolo non è uno';if(e.querySelectorAll('.btn-primario').length>1)return 'più di un tasto pieno';const m=e.querySelector('svg.illo');if(m.querySelector('animate')||getComputedStyle(m).animationIterationCount==='infinite')return 'il disegno non si ferma';return '';})()`;
export default [
  // ------------------------------------------------ le schermate
  { n: 'oggi', guarda: SPUNTE, h: 'oggi', prova: '.focus-scena', scorri: 1 },
  { n: 'oggi-ritardo', h: 'oggi', ora: '2026-08-18T21:40:00', prova: '.focus-scena' },
  { n: 'oggi-finita', guarda: VUOTO, h: 'oggi', prima: FINITA, prova: '.vuoto' },
  { n: 'oggi-vuota', guarda: `(()=>{const a=document.querySelector('.casa-rito b'),b=document.querySelector('.focus-azioni-riga .btn-primario');return a&&b&&a.textContent.trim()===b.textContent.trim()?'«'+a.textContent+'» due volte':'';})()`, h: 'oggi', prima: VUOTA, prova: '.vuoto' },
  { n: 'oggi-piena', h: 'oggi', prima: PIENA, prova: '.focus-scena', scorri: 1 },
  { n: 'oggi-banda-esempio', h: 'oggi', banda: 1, prova: '#banda-x' },
  { n: 'giornata-giorno', h: 'giornata', prova: '#vista .card', scorri: 1 },
  { n: 'giornata-giorno-piena', h: 'giornata', prima: PIENA, prova: '#vista .card', scorri: 1 },
  { n: 'giornata-giorno-vuota', h: 'giornata', prima: VUOTA, prova: '#vista .card', scorri: 1 },
  { n: 'giornata-settimana', guarda: `(()=>{const h=document.querySelector('.wk-rail-h'),g=document.querySelector('.wk-col .tl-grid');if(!h||!g)return '';const r=h.getBoundingClientRect(),d=(r.top+r.height/2)-g.getBoundingClientRect().top;return Math.abs(d)>2?'le ore sono spostate di '+Math.round(d)+'px dalla loro riga':'';})()`, h: 'giornata', passi: [clic('#orizz-nav [data-orizz="settimana"]')], prova: '#orizz-corpo > *', scorri: 1 },
  { n: 'giornata-mese', h: 'giornata', passi: [clic('#orizz-nav [data-orizz="mese"]')], prova: '.me-griglia', scorri: 1 },
  { n: 'giornata-mese-sposta', h: 'giornata', passi: [clic('#orizz-nav [data-orizz="mese"]'), clic('[data-me-sposta]')], prova: '.me-modo' },
  { n: 'giornata-anno', h: 'giornata', passi: [clic('#orizz-nav [data-orizz="anno"]')], prova: '#orizz-corpo > *', scorri: 1 },
  { n: 'giornata-sonno', h: 'giornata', passi: [id('gio-sonno-toggle'), `(()=>{const e=document.getElementById('gio-sonno-toggle');e.scrollIntoView({block:'start'});window.scrollBy(0,-90);})()`], prova: '#gio-sonno-toggle' },
  { n: 'giornata-blocco', h: 'giornata', passi: [clic('[data-blk-az]')], prova: B },
  { n: 'giornata-blocco-abitudine', h: 'giornata', passi: [clic('[data-blk-ab]')], prova: B },
  { n: 'attivita-sistemare', h: 'inbox', passi: [tab(0)], prova: '#att-tabs', scorri: 1 },
  { n: 'attivita-dafare', guarda: SPUNTE, h: 'inbox', passi: [tab(1)], prova: '#att-tabs', scorri: 1 },
  { n: 'attivita-abitudini-fatte', h: 'inbox', prima: FINITA, passi: [tab(2)], prova: '.ab-carta.fatta' },
  { n: 'attivita-abitudini', guarda: SPUNTE, h: 'inbox', passi: [tab(2)], prova: '#att-tabs', scorri: 1 },
  { n: 'attivita-piena', h: 'inbox', prima: PIENA, passi: [tab(1)], prova: '#att-tabs', scorri: 1 },
  { n: 'attivita-ricerca', guarda: VUOTO, h: 'inbox', prima: PIENA, passi: [tab(1),  scrivi('#att-q', 'cosa che non esiste')], prova: '#att-tabs' },
  { n: 'attivita-sistemare-vuota', guarda: VUOTO, h: 'inbox', prima: VUOTA, passi: [tab(0)], prova: '#att-tabs' },
  { n: 'attivita-dafare-vuota', guarda: VUOTO, h: 'inbox', prima: VUOTA, passi: [tab(1)], prova: '#att-tabs' },
  { n: 'attivita-abitudini-vuota', guarda: VUOTO, h: 'inbox', prima: VUOTA, passi: [tab(1)], prova: '#agg-ab' },
  { n: 'attivita-scrivi', h: 'inbox', passi: [tab(1), scrivi('#agg-bk .agg-testo', 'Comprare il pane')], prova: '#agg-bk' },
  { n: 'attivita-scrivi-abitudine', h: 'inbox', passi: [tab(2), scrivi('#agg-ab .agg-testo', 'Meditare')], prova: '#agg-ab' },
  { n: 'rituali', h: 'rituali', prova: '.rit-riga', scorri: 1 },
  { n: 'rituale-piano', h: 'rituali', passi: [`(()=>{const q=document.querySelector('#vista .rit-blocco');if(!q.classList.contains('aperto'))q.querySelector('.rit-riga').click();})()`], prova: '.rit-blocco.aperto', scorri: 1 },
  { n: 'rituale-registro', h: 'rituali', passi: [rit('registro')], prova: '#blocco-notte', scorri: 1 },
  { n: 'rituale-checkin', h: 'rituali', passi: [rit('checkin')], prova: '.rit-blocco[data-rit="checkin"].aperto', scorri: 1 },
  { n: 'rituale-sera', guarda: `(()=>{const l=[...document.querySelectorAll('#voti-aree .stelline button')].map(b=>b.offsetWidth);return Math.min(...l)<32?'i voti sono larghi '+Math.min(...l)+'px':'';})()`, h: 'rituali', ora: '2026-08-18T21:40:00', passi: [rit('sera')], prova: '.rit-blocco[data-rit="sera"].aperto', scorri: 1 },
  { n: 'rituale-settimana', h: 'rituali', ora: '2026-08-23T19:00:00', passi: [rit('settimana')], prova: '.rit-blocco[data-rit="settimana"].aperto', scorri: 1 },
  { n: 'andamento', guarda: `(()=>{const h=document.querySelector('.lm-heatmap'),c=h.closest('.card'),g=getComputedStyle(c),u=c.clientWidth-parseFloat(g.paddingLeft)-parseFloat(g.paddingRight),l=[...h.children].reduce((m,x)=>Math.max(m,x.getBoundingClientRect().right),0)-h.getBoundingClientRect().left;return l<u*.95?'la costanza riempie '+Math.round(l/u*100)+'% della scheda':'';})()`, h: 'plancia', prova: '#sez-corpo', scorri: 1 },
  { n: 'andamento-aree', h: 'plancia', passi: [id('riep-aree')], prova: '#vista .card, #sheet-corpo > *', scorri: 1 },
  { n: 'andamento-grafici', h: 'plancia', passi: [id('riep-grafici')], prova: '#vista .card, #sheet-corpo > *', scorri: 1 },
  { n: 'andamento-vuoto', guarda: VUOTO, h: 'plancia', prima: VUOTA, prova: '#vista > *', scorri: 1 },
  { n: 'scoperte', h: 'esperimenti', prova: '#vista > *', scorri: 1 },
  { n: 'scoperte-vuote', guarda: VUOTO, h: 'esperimenti', prima: VUOTA, prova: '#vista > *' },
  { n: 'scoperte-esperimenti', h: 'esperimenti', passi: [clic('#sez-scoperte [data-scop="esperimenti"]')], prova: '.exp-card, #lista-exp', scorri: 1 },
  { n: 'profilo', h: 'profilo', prova: '#imp-tutte', scorri: 1 },
  { n: 'profilo-con-account', h: 'profilo', conto: 1, prova: '#imp-tutte' },
  { n: 'diario', h: 'profilo', passi: [id('imp-diario')], prova: '.diario-evento', scorri: 1 },
  { n: 'diario-tutto', h: 'profilo', prima: `(()=>{const g=n=>LM.addDays(LM.todayKey(),-n);const s=LM.load();s.sessioni.push({id:'ses-3',giorno:g(1),areaId:'studio',azioneId:null,testo:'Ripasso capitolo 4',tipo:'blocco',inizio:Date.now()-864e5,minuti:25,creata:1,aggiornata:1});s.reviewSera[g(420)]={vittoria:'Primo giorno di LifeMax',blocco:'',shutdown:true,ts:Date.now()-420*864e5};LM.save();const b=LM.aggiungiBacklog('Sito del portfolio','lavoro');LM.aggiungiPasso(b.id,'Bozza');LM.aggiungiPasso(b.id,'Pubblicare');LM.load().backlog.find(x=>x.id===b.id).steps.map(x=>x.id).forEach(x=>LM.togglePasso(b.id,x));const h=LM.aggiungiAbitudine('Correre','salute',[1,3,5],{});for(let i=0;i<40;i++)LM.load().abitudini.find(x=>x.id===h.id).fatti[g(i*2+1)]=true;LM.save();LM.rimuoviAbitudine(h.id);LM.salvaReviewSera({vittoria:'Prima versione',blocco:'',shutdown:true});LM.salvaReviewSera({vittoria:'Versione corretta',blocco:'',shutdown:true});})()`, passi: [id('imp-diario'), "[...document.querySelectorAll('#diario-filtro button')][1].click()"], prova: '[data-rimetti]', scorri: 1 },
  { n: 'diario-primo', h: 'profilo', prima: `(()=>{const g=n=>LM.addDays(LM.todayKey(),-n);const s=LM.load();s.sessioni.push({id:'ses-3',giorno:g(1),areaId:'studio',azioneId:null,testo:'Ripasso capitolo 4',tipo:'blocco',inizio:Date.now()-864e5,minuti:25,creata:1,aggiornata:1});s.reviewSera[g(420)]={vittoria:'Primo giorno di LifeMax',blocco:'',shutdown:true,ts:Date.now()-420*864e5};LM.save();const b=LM.aggiungiBacklog('Sito del portfolio','lavoro');LM.aggiungiPasso(b.id,'Bozza');LM.aggiungiPasso(b.id,'Pubblicare');LM.load().backlog.find(x=>x.id===b.id).steps.map(x=>x.id).forEach(x=>LM.togglePasso(b.id,x));const h=LM.aggiungiAbitudine('Correre','salute',[1,3,5],{});for(let i=0;i<40;i++)LM.load().abitudini.find(x=>x.id===h.id).fatti[g(i*2+1)]=true;LM.save();LM.rimuoviAbitudine(h.id);LM.salvaReviewSera({vittoria:'Prima versione',blocco:'',shutdown:true});LM.salvaReviewSera({vittoria:'Versione corretta',blocco:'',shutdown:true});})()`, passi: [id('imp-diario'), id('diario-primo')], prova: '.diario-fine' },
  { n: 'attivita-completate', h: 'inbox', prima: `(()=>{const g=n=>LM.addDays(LM.todayKey(),-n);const s=LM.load();s.sessioni.push({id:'ses-3',giorno:g(1),areaId:'studio',azioneId:null,testo:'Ripasso capitolo 4',tipo:'blocco',inizio:Date.now()-864e5,minuti:25,creata:1,aggiornata:1});s.reviewSera[g(420)]={vittoria:'Primo giorno di LifeMax',blocco:'',shutdown:true,ts:Date.now()-420*864e5};LM.save();const b=LM.aggiungiBacklog('Sito del portfolio','lavoro');LM.aggiungiPasso(b.id,'Bozza');LM.aggiungiPasso(b.id,'Pubblicare');LM.load().backlog.find(x=>x.id===b.id).steps.map(x=>x.id).forEach(x=>LM.togglePasso(b.id,x));const h=LM.aggiungiAbitudine('Correre','salute',[1,3,5],{});for(let i=0;i<40;i++)LM.load().abitudini.find(x=>x.id===h.id).fatti[g(i*2+1)]=true;LM.save();LM.rimuoviAbitudine(h.id);LM.salvaReviewSera({vittoria:'Prima versione',blocco:'',shutdown:true});LM.salvaReviewSera({vittoria:'Versione corretta',blocco:'',shutdown:true});})()`, passi: [tab(1), "document.querySelector('[data-completate]').click();document.querySelector('[data-completate]').scrollIntoView({block:'center'})"], prova: '[data-riapri]' },
  { n: 'andamento-indietro', h: 'plancia', prima: `(()=>{const g=n=>LM.addDays(LM.todayKey(),-n);const s=LM.load();s.sessioni.push({id:'ses-3',giorno:g(1),areaId:'studio',azioneId:null,testo:'Ripasso capitolo 4',tipo:'blocco',inizio:Date.now()-864e5,minuti:25,creata:1,aggiornata:1});s.reviewSera[g(420)]={vittoria:'Primo giorno di LifeMax',blocco:'',shutdown:true,ts:Date.now()-420*864e5};LM.save();const b=LM.aggiungiBacklog('Sito del portfolio','lavoro');LM.aggiungiPasso(b.id,'Bozza');LM.aggiungiPasso(b.id,'Pubblicare');LM.load().backlog.find(x=>x.id===b.id).steps.map(x=>x.id).forEach(x=>LM.togglePasso(b.id,x));const h=LM.aggiungiAbitudine('Correre','salute',[1,3,5],{});for(let i=0;i<40;i++)LM.load().abitudini.find(x=>x.id===h.id).fatti[g(i*2+1)]=true;LM.save();LM.rimuoviAbitudine(h.id);LM.salvaReviewSera({vittoria:'Prima versione',blocco:'',shutdown:true});LM.salvaReviewSera({vittoria:'Versione corretta',blocco:'',shutdown:true});})()`, passi: ["document.querySelector('#costanza-nav [data-t=\"1\"]').click()"], prova: '#costanza-nav [data-t="-1"]:not([disabled])' },
  { n: 'giornata-ieri', h: 'giornata', passi: ["document.querySelector('[data-nav=prev]').click()"], prova: '[data-nel-diario]' },
  { n: 'scienza', h: 'scienza', prova: '#vista > *', scorri: 1 },
  // ------------------------------------------------ i pannelli
  { n: 'p-impostazioni', h: 'profilo', passi: imp(), prova: '#imp-aspetto', scorri: 1 },
  { n: 'p-aspetto', h: 'profilo', passi: imp('imp-aspetto'), prova: B, scorri: 1 },
  { n: 'p-timer', h: 'profilo', passi: imp('imp-timer'), prova: B, scorri: 1 },
  { n: 'p-musica', h: 'profilo', passi: imp('imp-musica'), prova: B },
  { n: 'p-calendari', h: 'profilo', passi: imp('imp-calendari'), prova: B, scorri: 1 },
  { n: 'p-calendari-collegato', h: 'profilo', prima: CAL, passi: imp('imp-calendari'), prova: B, scorri: 1 },
  { n: 'p-second-brain', h: 'profilo', conto: 1, prima: `(()=>{const s=LM.load();s.profilo.ponte={collegato:true,accolte:{}};LM.save();localStorage.setItem('lifemax.ponte',JSON.stringify({uid:'utente-prova',per:'utente-prova',ultimo:Date.now()-240000,inviata:'',progetti:[{slug:'tesi',nome:'Tesi'}],proposte:[],errore:'',ricollega:false}));})()`, passi: imp('imp-second-brain'), prova: '#sb-stato' },
  { n: 'attivita-second-brain', h: 'inbox', conto: 1, prima: `(()=>{const s=LM.load();s.profilo.ponte={collegato:true,accolte:{}};LM.save();localStorage.setItem('lifemax.ponte',JSON.stringify({uid:'utente-prova',per:'utente-prova',ultimo:Date.now()-240000,inviata:'',progetti:[{slug:'tesi',titolo:'Tesi'}],proposte:[{id:'pr1',testo:'Rileggere il capitolo 2',progetto:'tesi'},{id:'pr2',testo:'Scrivere al relatore',progetto:'tesi'}],errore:'',ricollega:false}));})()`, passi: ["LM.load().profilo.ponte={collegato:true,accolte:{}};LM.aggiungiBacklog('Trovare lavoro per agosto','lavoro');LM.save();document.querySelector('[data-att=dafare]').click()"], prova: '#dal-second-brain' },
  { n: 'p-aree', h: 'profilo', passi: imp('imp-aree'), prova: '.aree-lista', scorri: 1 },
  { n: 'p-ritmo', h: 'profilo', passi: imp('imp-ritmo'), prova: '#ritmo-sonno', scorri: 1 },
  { n: 'p-promemoria', h: 'profilo', passi: imp('imp-prom-come'), prova: '.prom-riga', scorri: 1 },
  { n: 'p-backup', h: 'profilo', prima: `LM.backup('prima-import')`, passi: imp('imp-backup'), prova: B, scorri: 1 },
  { n: 'p-esempio', h: 'profilo', passi: imp('imp-togli-esempio'), prova: '.es-gruppo', scorri: 1 },
  { n: 'p-registro', guarda: `(()=>{const m=document.getElementById('sheet-maniglia');if(getComputedStyle(m).display==='none')return '';return m.offsetHeight<44?'la maniglia è alta '+m.offsetHeight+'px':'';})()`, h: 'profilo', passi: imp('imp-diag'), prova: '.diag-stato', scorri: 1 },
  { n: 'p-guida', h: 'profilo', passi: imp('imp-guida'), prova: B, scorri: 1 },
  { n: 'p-filtri', h: 'inbox', passi: [tab(1), clic('.att-filtro')], prova: B },
  { n: 'p-menu', h: 'oggi', prima: `(()=>{const s=LM.load();s.profilo.nav='tutte';LM.save();})()`, passi: [clic('.tabbar [data-menu], [data-menu]')], solo: 'tel', prova: B },
  { n: 'p-scheda-passi', h: 'inbox', passi: [tab(1), `(()=>{const s=LM.load().backlog.find(b=>b.steps&&b.steps.length);document.querySelector('[data-bkapri="'+s.id+'"]').click();})()`], prova: '.sc', scorri: 1 },
  { n: 'p-scheda-semplice', h: 'inbox', passi: [tab(1), `(()=>{const s=LM.load().backlog.find(b=>!(b.steps&&b.steps.length));document.querySelector('[data-bkapri="'+s.id+'"]').click();})()`], prova: '.sc', scorri: 1 },
  { n: 'p-scheda-lunga', guarda: `(()=>{const a=document.querySelector('.sheet-testa').getBoundingClientRect(),x=document.getElementById('sheet-chiudi').getBoundingClientRect();const t=document.querySelector('.sheet-titolo-inp');return x.top-a.top>24?'la × è '+Math.round(x.top-a.top)+'px sotto la cima del titolo':t&&t.scrollHeight>t.clientHeight+3&&getComputedStyle(t).overflowY==='hidden'?'il titolo è tagliato':'';})()`, h: 'inbox', prima: PIENA, passi: [tab(1), `(()=>{const s=LM.load().backlog.find(b=>/finanziamento/.test(b.testo));document.querySelector('[data-bkapri="'+s.id+'"]').click();})()`], prova: '.sc' },
  { n: 'p-quando-passo', h: 'inbox', passi: [tab(1), `(()=>{const s=LM.load().backlog.find(b=>b.steps&&b.steps.some(x=>!x.done));document.querySelector('[data-bkapri="'+s.id+'"]').click();})()`, clic('[data-stepquando]')], prova: B },
  { n: 'p-da-abitudine', h: 'inbox', passi: [tab(1), clic('[data-bkapri]'), id('sc-abitudine')], prova: B },
  { n: 'p-mancata', h: 'inbox', passi: [tab(1), clic('[data-bkapri]'), id('sc-mancata')], prova: B },
  { n: 'p-abitudine', h: 'inbox', passi: [tab(2), clic('[data-abdett]')], prova: '.abd-testa', scorri: 1 },
  { n: 'p-lezione', h: 'esperimenti', passi: [clic('[data-lezapri]')], prova: B },
  { n: 'p-sessioni', h: 'plancia', prima: `(()=>{const s=LM.load(),g=n=>LM.addDays(LM.todayKey(),-n),r=(n,t,a,m,q)=>Object.assign({id:'ses-'+n,giorno:g(n),areaId:a,azioneId:null,testo:t,tipo:'blocco',inizio:Date.now()-n*864e5-36e5,minuti:m,creata:1,aggiornata:1},q);s.sessioni=[r(0,'Ripasso flashcard','studio',25),r(1,'Confrontare piani telefonici con tutte le offerte','finanze',50),r(2,'Leggere','salute',0,{tipo:'libero',daConfermare:true})];for(let i=3;i<20;i++)s.sessioni.push(r(i,'Studio','studio',25));s.minuti={[g(1)]:{studio:47}};LM.save();})()`, passi: [id('riep-tempo')], prova: '.ses-riga', scorri: 1 },
  { n: 'p-review-vuoto', guarda: VUOTO, h: 'plancia', prima: VUOTA, passi: [id('riep-review')], prova: B },
  { n: 'p-sessioni-vuoto', guarda: VUOTO, h: 'plancia', prima: VUOTA, passi: [id('riep-tempo')], prova: B },
  { n: 'esperimenti-vuoto', guarda: VUOTO, h: 'esperimenti', prima: VUOTA, passi: ["[...document.querySelectorAll('.segmenti button,[role=tab]')].find(b=>/Esperimenti/.test(b.textContent)).click()"], prova: '#lista-exp' },
  { n: 'p-review', guarda: `(()=>{const m=document.getElementById('sheet-maniglia');if(getComputedStyle(m).display==='none')return '';return m.offsetHeight<44?'la maniglia è alta '+m.offsetHeight+'px':'';})()`, h: 'plancia', passi: [id('riep-review')], prova: B },
  // ------------------------------------------------ quello che passa
  { n: 'cattura', h: 'oggi', passi: [clic('[data-catt], .tab-catt, #side-cattura')], prova: '#input-cattura' },
  { n: 'timer-scelta', h: 'oggi', passi: [id('btn-timer')], prova: '.timer-scelta' },
  { n: 'timer-in-corso', guarda: `(()=>{const g=getComputedStyle(document.querySelector('.conc-anello')).backgroundImage;const t=document.querySelector('.conc-tipo').getBoundingClientRect();return /from (-90|270)deg/.test(g)?'l’anello parte da ore 9':t.top<0?'il titolo è fuori dallo schermo':'';})()`, h: 'oggi', passi: [id('btn-timer'), clic('[data-timer-tipo="blocco"]')], prova: '.conc-anello' },
  { n: 'timer-finito', guarda: `(()=>{const t=document.querySelector('.toast');if(!t)return 'manca il messaggio';const s=t.querySelector('span'),r=s.getBoundingClientRect().height/parseFloat(getComputedStyle(s).fontSize);return r>4?'il messaggio va a capo '+Math.round(r/1.4)+' volte':'';})()`, h: 'oggi', passi: [id('btn-timer'), clic('[data-timer-tipo="blocco"]')], avanti: 1503, prova: 'body' },
  { n: 'timer-meta', tasti: '.concentra', h: 'oggi', passi: [id('btn-timer'), clic('[data-timer-tipo="blocco"]')], avanti: 400, prova: '.conc-anello' },
  { n: 'timer-dietro', h: 'oggi', passi: [id('btn-timer'), clic('[data-timer-tipo="blocco"]'), id('conc-esci'), `location.hash='#/inbox'`], prova: 'body' },
  { n: 'avviso-azzera', h: 'profilo', passi: imp('imp-azzera'), prova: '.avviso' },
  { n: 'messaggio-annulla', guarda: `(()=>{const t=document.querySelector('.toast').getBoundingClientRect();if(innerWidth>860)return '';const l=document.querySelector('#att-tabs').getBoundingClientRect(),b=document.querySelector('.tabbar').getBoundingClientRect();return t.top<l.bottom?'il messaggio copre le linguette':t.bottom>b.top?'il messaggio copre la barra':'';})()`, h: 'inbox', passi: [tab(0), clic('[data-fai="scarta"]')], attesa: 250, prova: '.toast' },
  { n: 'messaggio-fatto', h: 'oggi', passi: [clic('#btn-fatto')], attesa: 250, prova: '.toast' },
  { n: 'domanda-notte', h: 'oggi', ora: '2026-08-18T08:20:00', prima: `(()=>{const s=LM.load();delete s.ritmoGiorno[LM.todayKey()];LM.save();})()`, apertura: 1, prova: '#blocco-notte' },
  { n: 'domanda-giorno', h: 'oggi', ora: '2026-08-18T21:40:00', prima: `(()=>{const s=LM.load();delete s.ritmoGiorno[LM.todayKey()];LM.save();})()`, apertura: 1, prova: '#blocco-recupero' },
  { n: 'domanda-checkin', h: 'oggi', ora: '2026-08-18T14:30:00', prima: `(()=>{const s=LM.load(),t=LM.todayKey();s.checkins=s.checkins.filter(c=>c.data!==t);LM.save();})()`, apertura: 1, prova: '.ck' },
  { n: 'spia-cloud', guarda: `(()=>{const r=document.getElementById('lm-spia-cloud').getBoundingClientRect();if(r.width<44||r.height<44)return 'la spia è '+r.width+'×'+r.height;const s=[...document.querySelectorAll('button,a[href]')].find(e=>{if(e.id==='lm-spia-cloud'||!e.offsetParent)return false;const q=e.getBoundingClientRect();return q.width&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top&&getComputedStyle(e).position!=='static'&&e.closest('.tabbar,.testa-porta');});return s?'la spia copre '+(s.getAttribute('aria-label')||s.textContent):'';})()`, h: 'oggi', conto: 1, spia: 1, prova: '#lm-spia-cloud' },
  { n: 'spia-cloud-aperta', h: 'profilo', conto: 1, spia: 1, passi: [id('lm-spia-cloud')], prova: '#lm-spia-cloud span:not([hidden])' },
  { n: 'senza-rete', h: 'oggi', conto: 1, senzaRete: 1, prova: '.focus-scena' },
  { n: 'trascina', h: 'giornata', trascina: 1, prova: '.tl-grid' },
  // ------------------------------------------------ il primo avvio
  { n: 'avvio-porta', nuovo: 1, prova: '.bv-porta', scorri: 1 },
  { n: 'avvio-nome', nuovo: 1, passi: [clic('[data-bv="inizia"]')], prova: '#bv-nome' },
  { n: 'avvio-aree', nuovo: 1, passi: [clic('[data-bv="inizia"]'), scrivi('#bv-nome', 'Anna'), clic('[data-bv="avanti"]'), clic('[data-area]')], prova: '.bv-griglia' },
  { n: 'avvio-difficolta', nuovo: 1, passi: [clic('[data-bv="inizia"]'), clic('[data-bv="avanti"]'), clic('[data-area]'), clic('[data-bv="avanti"]')], prova: '.bv-scelte' },
  { n: 'avvio-obiettivo', nuovo: 1, passi: [clic('[data-bv="inizia"]'), clic('[data-bv="avanti"]'), clic('[data-area]'), clic('[data-bv="avanti"]'), clic('[data-diff]')], prova: '#bv-obiettivo' },
  { n: 'avvio-pronto', nuovo: 1, passi: [clic('[data-bv="inizia"]'), clic('[data-bv="avanti"]'), clic('[data-area]'), clic('[data-bv="avanti"]'), clic('[data-diff]'), clic('[data-bv="avanti"]')], attesa: 2500, prova: '.bv-riepilogo' },
  // ------------------------------------------------ le pagine a parte
  { n: 'pagina-info', url: 'info.html', prova: 'h1', scorri: 1 },
  { n: 'pagina-privacy', url: 'privacy.html', prova: 'h1', scorri: 1 }
];
