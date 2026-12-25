/* I MINUTI DI ADESSO, dalla mezzanotte. Chi disegna una linea sull'ora si
   ridisegna da sé quando il minuto cambia, e quando si torna sull'app. */
import { useEffect, useState } from 'react';

const minuti = (): number => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export function usaAdesso(): number {
  const [m, metti] = useState(minuti);
  useEffect(() => {
    const f = () => { if (!document.hidden) metti(minuti()); };
    f();
    const t = setInterval(f, 15000);
    document.addEventListener('visibilitychange', f);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); };
  }, []);
  return m;
}
