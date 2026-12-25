/* «Dati di esempio», in cima, finché ci sono. */
import { useLayoutEffect } from 'react';
import { LM } from '../dati/dati';
import { perId } from '../app/nodi';
import { nascondiBanda, togliEsempio } from '../app/account';
import { Segno } from '../componenti/componenti';

export function BandaDemo() {
  const s = LM.load(), su = !!s.demo && !s.demoChiusa;
  /* l'altezza finisce in una variabile CSS: «Oggi» deve stare in una schermata */
  useLayoutEffect(() => { document.documentElement.style.setProperty('--banda-h', perId('banda-demo').offsetHeight + 'px'); }, [su]);
  return su ? <div className="banda-demo"><span><Segno nome="sparkles" dim={13} /> <b>Dati di esempio</b></span>
    <button className="sp-link banda-togli" id="banda-togli" onClick={togliEsempio}>Rimuovi</button>
    <button className="banda-x" id="banda-x" aria-label="Nascondi" onClick={nascondiBanda}><Segno nome="x" /></button></div> : null;
}
