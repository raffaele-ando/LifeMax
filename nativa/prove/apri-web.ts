/* apre la versione web dell'app e dice che cosa succede: errori, e una foto */
import { servi } from '../../prove/comune/servi.ts'; import lancia from '../../prove/comune/lancia.ts';
const s = await servi(0, process.argv[2]), b = await lancia(), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'it-IT', timezoneId: 'Europe/Rome', reducedMotion: 'reduce' }), p = await c.newPage();
const visti = new Set<string>(); p.on('pageerror', (e: any) => { const t = 'ERR ' + String(e.stack || e).slice(0, 700); if (!visti.has(t)) { visti.add(t); if (visti.size < 8) console.log(t); } }); p.on('console', (m: any) => { if (/error|warn/.test(m.type())) { const t = m.type() + ' ' + m.text().slice(0, 400); if (!visti.has(t)) { visti.add(t); if (visti.size < 14) console.log(t); } } });
await p.clock.install({ time: new Date('2026-08-18T10:30:00+02:00') }); await p.goto('http://localhost:' + (s.address() as any).port + '/index.html'); await p.waitForTimeout(3500);
if (process.argv[4]) { await p.evaluate(process.argv[4]); await p.waitForTimeout(1500); }
await p.screenshot({ path: process.argv[3] }); console.log(await p.evaluate(() => document.body.innerText.slice(0, 300))); await b.close(); s.close();
