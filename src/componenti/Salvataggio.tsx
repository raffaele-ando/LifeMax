/* COM'È ANDATO IL SALVATAGGIO, da toccare per saperne di più. Si aggiorna da sé
   quando cambia lo stato del cloud o chi è entrato. */
import { useEffect, useState } from 'react';
import { statoSync } from '../app/account';
import { apriDiagnostica } from '../app/viste/impostazioni';
import { Segno } from './componenti';

export function usaAccount() {
  const [, rifai] = useState(0);
  useEffect(() => {
    const f = () => rifai((n) => n + 1);
    window.addEventListener('lm:auth', f); window.addEventListener('lm:sync', f);
    return () => { window.removeEventListener('lm:auth', f); window.removeEventListener('lm:sync', f); };
  }, []);
  return window.LM_AUTH || { available: false, user: null };
}

export function Salvataggio() {
  usaAccount();
  const y = statoSync();
  return <button type="button" className={'sync-chip sync-chip-largo ' + y.cls} data-diag="1" title={y.title || 'Mostra stato del salvataggio'} onClick={apriDiagnostica}>
    <Segno nome={y.ico} dim={13} /> {y.testo}<Segno nome="arrowRight" dim={13} /></button>;
}
