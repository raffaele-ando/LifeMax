/* I CAMPI DELLE RIFLESSIONI: tengono la bozza mentre scrivi e, dove serve,
   offrono di portare quella riga in Scoperte. */
import { Tasto } from '../../componenti/Tasto';
import { useState } from 'react';
import { LM } from '../../dati/dati';
import type { Verso } from '../../tipi/stato';
import { Segno } from '../../componenti/componenti';
import { bozza, tieniBozza } from '../../app/bozze';
import { toast } from '../../app/messaggi';
import { aggiornaNav } from '../../app/navigazione';

export interface PropCampo {
  id: string; chiave: string; eti: string; salvato: string; largo?: boolean; segnaposto?: string;
  /* dove si legge al momento di salvare */
  testi: Record<string, string>;
  /* «Salva in Scoperte»: in quale mucchio, e quanto è solida */
  scoperta?: { id: string; verso: Verso; forza: string };
}

export function Campo({ id, chiave, eti, salvato, largo, segnaposto, testi, scoperta }: PropCampo) {
  const [testo, metti] = useState(() => bozza(chiave, id) ?? salvato), [, rifai] = useState(0);
  testi[id] = testo;
  const cambia = (e: { currentTarget: { value: string } }) => { const v = e.currentTarget.value; testi[id] = v; metti(v); tieniBozza(chiave, id, v); };
  const pulito = testo.trim();
  /* QUI L'INSEGNAMENTO È FRESCO E GIÀ SCRITTO. Il campo resta com'è: la
     riflessione è il racconto di quel giorno, la scoperta è quello che ne hai
     imparato. Il tasto sparisce quando il campo è vuoto o quella riga c'è già. */
  const tieni = () => {
    if (!scoperta || !pulito) return;
    LM.aggiungiLezione(pulito, scoperta.verso, { forza: scoperta.forza });
    toast('Salvata in Scoperte, in «' + (scoperta.verso === 'si' ? 'Funziona' : 'Non funziona') + '».', 0, scoperta.verso === 'si' ? 'funziona' : 'nonFunziona');
    aggiornaNav(); rifai((n) => n + 1);
  };
  const gia = !!scoperta && LM.load().lezioni.some((l) => l.verso === scoperta.verso && l.testo.toLowerCase() === pulito.toLowerCase());
  return <>
    <label className="campo" htmlFor={id}>{eti}</label>
    {largo ? <textarea id={id} defaultValue={testo} onInput={cambia} />
      : <input type="text" id={id} defaultValue={testo} placeholder={segnaposto} onInput={cambia} />}
    {scoperta ? <Tasto misura="mini" id={scoperta.id} hidden={!pulito || gia} onClick={tieni}>
      <Segno nome={scoperta.verso === 'si' ? 'funziona' : 'nonFunziona'} /> Salva in Scoperte</Tasto> : null}
  </>;
}
