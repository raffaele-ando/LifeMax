/* LE VOCI DELLA NAVIGAZIONE: la colonna sul computer, la barra sul telefono. */
import { Tasto } from '../componenti/Tasto';
import { LM } from '../dati/dati';
import { presa } from '../tipi/presa';
import { Segno } from '../componenti/componenti';
import { usaAccount } from '../componenti/Salvataggio';
import { Google, Marchio } from '../grafica/Marchi';
import { statoSync } from '../app/account';
import { PORTE, TAB_MOBILE, VISTE, gruppoDi, navTre, vaiAllaPorta, vistaById, vistaCorrente } from '../app/navigazione';
import type { Porta, Vista } from '../app/navigazione';
import { apriCattura } from '../app/nota-rapida';
import { schermo } from '../app/stato';
import { apriDiagnostica, apriMenuAltro, apriProfilo } from '../app/viste/impostazioni';

/* quante note aspettano, accanto ad «Attività» */
function Bollo({ id }: { id: string }) {
  const n = id === 'inbox' ? LM.load().inbox.length : 0;
  return n ? <span className="nav-badge">{n}</span> : null;
}
/* il Diario si apre dal Profilo e vive dentro Andamento: nella barra deve
   restare acceso il Profilo, da dove si è arrivati e dove si torna */
const inProfilo = (v: string) => v === 'profilo' || (v === 'plancia' && schermo.sezPlancia === 'diario');
const portaAccesa = (v: string): Porta => gruppoDi(inProfilo(v) ? 'profilo' : v);

function Voce({ v, livello, dim, acceso, id }: { v: { id: string; nome: string; icona: Vista['icona'] }; livello: string; dim: number; acceso: boolean; id: string }) {
  return <a className={'nav-item nav-' + livello + (acceso ? ' attivo' : '')} href={'#/' + v.id}><Segno nome={v.icona} dim={dim} acceso={acceso} /><span>{v.nome}</span><Bollo id={id} /></a>;
}
function Livello({ quale, qui }: { quale: Vista['livello']; qui: string }) {
  return <>{VISTE.filter((v) => v.livello === quale).map((v) => <Voce key={v.id} v={v} id={v.id} livello={quale} dim={quale === 'ancora' ? 18 : 15} acceso={v.id === qui} />)}</>;
}

/* in fondo alla colonna: chi sei, com'è andato il salvataggio, le impostazioni.
   Si aggiorna da sé quando cambia l'account o il cloud. */
function Fondo({ acceso }: { acceso: boolean }) {
  const a = usaAccount(), u = a.user, y = statoSync();
  return <>
    {u ? (
      <div className="fondo-account">
        {u.photo ? <img className="avatar" src={u.photo} alt="" referrerPolicy="no-referrer" />
          : <span className="avatar avatar-ph">{(u.name || u.email || '?').trim().charAt(0).toUpperCase()}</span>}
        <div className="fondo-account-testo"><b>{u.name || 'Il tuo account'}</b>
          {/* chi legge lo stato vuole sapere subito perché: la spiegazione sta
              dietro quella parola */}
          <button type="button" className={'sync-chip ' + y.cls} data-diag="1" title={y.title || 'Mostra stato del salvataggio'} onClick={apriDiagnostica}><Segno nome={y.ico} dim={13} /> {y.breve || y.testo}</button></div>
      </div>
    ) : a.available ? <Tasto tipo="accedi" misura="mini" id="fondo-accedi" onClick={() => { if (window.LMCloud && window.LMCloud.available) void window.LMCloud.signIn(); }}><Google /> Accedi con Google</Tasto>
      : <div className="fondo-locale"><Segno nome="soloQui" dim={13} /> Dati salvati su questo dispositivo</div>}
    <button className={'btn-strumento-largo' + (acceso ? ' attivo' : '')} id="fondo-impostazioni" aria-current={acceso ? 'page' : undefined} onClick={apriProfilo}><Segno nome="ingranaggio" /><span>Profilo e impostazioni</span></button>
  </>;
}

/* LA COLONNA. Niente etichette di gruppo: raggruppano già la distanza e il peso
   (principio di prossimità). */
export function Colonna() {
  const qui = vistaCorrente(), porta = portaAccesa(qui);
  return <>
    <div className="logo" id="logo-blocco"><Marchio /> LifeMax <span className="logo-tag">Beta</span></div>
    <button className="cattura-cta" id="side-cattura" title="Aggiungi una nota (tasto C)" onClick={apriCattura}>
      <span className="cattura-cta-testo"><Segno nome="nota" /> Aggiungi una nota</span><kbd>C</kbd>
    </button>
    <nav id="nav-lato" aria-label="Sezioni">
      {navTre() ? PORTE.map((g) => <Voce key={g.id} v={{ id: presa(g.viste[0]).id, nome: g.nome, icona: g.icona }} id={g.id} livello="ancora" dim={18} acceso={g.id === porta.id} />)
        : <><Livello quale="ancora" qui={qui} /><Livello quale="quotidiana" qui={qui} /><div className="nav-sep" /><Livello quale="extra" qui={qui} /></>}
    </nav>
    <div className="sidebar-fondo" id="sidebar-fondo"><Fondo acceso={inProfilo(qui)} /></div>
  </>;
}

/* LA BARRA IN BASSO. Con le tre porte ci sta solo quello che si tocca ogni giorno;
   senza, quattro pagine e «Altro». La cattura sta DENTRO la barra: un pulsante che
   galleggia copriva un comando in ventun punti diversi fra sei schermate. */
export function Barra() {
  const qui = vistaCorrente(), tre = navTre(), porta = portaAccesa(qui);
  const voci = tre ? PORTE.map((g) => ({ id: g.id, vai: presa(g.viste[0]).id, nome: g.nome, icona: g.icona, acceso: g.id === porta.id }))
    : TAB_MOBILE.map((id) => { const v = presa(vistaById(id)); return { id, vai: id, nome: v.nome, icona: v.icona, acceso: id === qui }; });
  return <>
    {voci.map((v) => <button key={v.id} data-vai={v.vai} className={v.acceso ? 'attivo' : ''} onClick={() => vaiAllaPorta(v.vai)}><span className="tab-ico"><Segno nome={v.icona} dim={18} acceso={v.acceso} /><Bollo id={v.id} /></span>{v.nome}</button>)}
    {tre ? null : <button data-menu="1" className={TAB_MOBILE.includes(qui) ? '' : 'attivo'} onClick={() => apriMenuAltro()}><span className="tab-ico"><Segno nome="altro" dim={18} /></span>Altro</button>}
    <button className="tab-catt" data-catt="1" aria-label="Aggiungi una nota" title="Aggiungi una nota (tasto C)" onClick={apriCattura}><Segno nome="plus" dim={18} /></button>
  </>;
}
