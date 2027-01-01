/* IL SITO COSTRUITO, SERVITO A UNA PROVA. Era scritto uguale in quarantacinque file.
   `radice` serve a chi confronta con un'altra cartella; senza, è `sito/`. */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { SERVITO } from './dove.ts';

export const TIPI = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

/* con la porta 0 la sceglie il sistema: si legge da `srv.address().port` */
export function servi(porta: number, radice?: string): Promise<any> {
  return new Promise((ok) => {
    const srv = http.createServer((q, r) => {
      let p = decodeURIComponent((q.url || '/').split('?')[0]);
      if (p === '/') p = '/index.html';
      fs.readFile(path.join(radice || process.env.LIFEMAX_SITO || SERVITO, p), (e, d) => {
        if (e) { r.statusCode = 404; r.end('x'); return; }
        r.setHeader('Content-Type', TIPI[path.extname(p)] || 'application/octet-stream'); r.end(d);
      });
    });
    srv.listen(porta, () => ok(srv));
  });
}
