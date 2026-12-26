/* Di che giorno (settimana, mese, anno) si sta guardando, e le frecce. */
import { Tasto } from '../../componenti/Tasto';
import { LM } from '../../dati/dati';
import type { Giorno } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { schermo } from '../../app/stato';
import type { Orizzonte } from '../../app/stato';
import { etichettaGiorno } from '../../app/tempo';
import { render } from '../../app/app';
import { spostaAncora } from '../../app/viste/giornata';

/* «17–23 ago», non «17 Ago – 23 Ago»: il mese una volta sola */
function intervallo(a: Giorno, b: Giorno): string {
  const fa = LM.fmtShort(a).split(' '), fb = LM.fmtShort(b).split(' ');
  return fa[1] === fb[1] ? fa[0] + '–' + fb[0] + ' ' + (fb[1] || '') : LM.fmtShort(a) + ' – ' + LM.fmtShort(b);
}

export function Navigatore({ orizz, da, a, testo }: { orizz: Orizzonte; da: Giorno; a?: Giorno; testo?: string }) {
  const giorno = orizz === 'giorno', oggi = LM.todayKey();
  const grezzo = testo || (a ? intervallo(da, a) : etichettaGiorno(da));
  /* QUANTO SIAMO LONTANI DA OGGI: senza, spostandosi di un giorno cambiava solo una
     scritta piccola e sembrava che le frecce non facessero niente */
  const dist = giorno ? LM.daysBetween(oggi, da) : 0, dentro = !!a && da <= oggi && oggi <= a;
  const lontano = giorno ? dist !== 0 : schermo.giornataAncora !== oggi && !dentro;
  const vai = (n: number) => () => { schermo.giornataAncora = n ? spostaAncora(schermo.giornataAncora, orizz, n) : LM.todayKey(); render(); };
  return (
    <div className={'orizz-barra' + (lontano ? ' via-da-oggi' : '')}>
      <button className="icona-btn" data-nav="prev" aria-label={giorno ? 'Giorno precedente' : 'Periodo precedente'} onClick={vai(-1)}><Segno nome="chevronGiu" /></button>
      <span className="orizz-eti">{/^\d/.test(grezzo) ? grezzo : grezzo.charAt(0).toUpperCase() + grezzo.slice(1)}
        {dist ? <span className={'orizz-dist' + (dist > 0 ? ' futuro' : ' passato')}>{dist === 1 ? 'domani' : dist === -1 ? 'ieri' : dist > 0 ? 'tra ' + dist + ' giorni' : -dist + ' giorni fa'}</span> : null}</span>
      <button className="icona-btn" data-nav="next" aria-label={giorno ? 'Giorno successivo' : 'Periodo successivo'} onClick={vai(1)}><Segno nome="chevronGiu" /></button>
      {/* «Oggi» compare solo se serve */}
      {lontano ? <Tasto tipo="pieno" misura="mini" data-nav="oggi" onClick={vai(0)}><Segno nome="target" dim={13} /> Oggi</Tasto> : null}
    </div>
  );
}
