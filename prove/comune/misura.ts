/* LE MISURE IN PAGINA, scritte da zero: non si appoggiano alle prove
   dell'app, che controllano regole scelte dall'app stessa. */
export default function () {
  const nome = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  const out = { largo: null, piccoli: [], senzaNome: [], tagliati: [], fuori: [], contrasto: [], minuti: [], coperti: [], campi: [], quadrati: [], rigaTesto: [], attaccati: [] };
  const W = document.documentElement.clientWidth, H = innerHeight;
  if (document.documentElement.scrollWidth > W + 1) out.largo = document.documentElement.scrollWidth + ' su ' + W;
  /* lo strato in cima: se c'è un pannello o un avviso, si guarda quello */
  const strato = document.querySelector('.avviso-ovl') || [...document.querySelectorAll('#overlay-cattura, #sheet-overlay, .concentra, #onboarding-root')].find((e) => !e.hidden && e.innerHTML && e.getBoundingClientRect().height > 50) || document.body;
  const siVede = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; return e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : true; };
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const sopra = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const fondo = (e) => { const s = []; for (let x = e; x; x = x.parentElement) { const g = getComputedStyle(x); if (g.backgroundImage !== 'none') return null; const c = rgba(g.backgroundColor); if (c[3] > 0) { s.push(c); if (c[3] > .995) break; } } let b = rgba(getComputedStyle(document.body).backgroundColor); if (b[3] < 1) b = [255, 255, 255, 1]; for (let i = s.length - 1; i >= 0; i--) b = sopra(s[i], b); return b; };
  const TOCCO = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=radio], [role=tab], [role=switch], summary, [tabindex="0"]';
  const bersaglio = (e) => { let r = e.getBoundingClientRect(); const l = e.closest('label'); if (l && e.matches('input')) r = l.getBoundingClientRect(); let w = r.width, h = r.height; for (const ps of ['::before', '::after']) { const g = getComputedStyle(e, ps); if (g.content !== 'none' && g.position === 'absolute') { w = Math.max(w, parseFloat(g.width) || 0); h = Math.max(h, parseFloat(g.height) || 0); } } return [Math.round(w), Math.round(h)]; };
  strato.querySelectorAll(TOCCO).forEach((e) => {
    if (!siVede(e) || e.closest('[inert]')) return;
    const [w, h] = bersaglio(e);
    if (w < 24 || h < 24) out.piccoli.push(nome(e) + ' ' + w + '×' + h + ' «' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24) + '»');
    const campo = e.matches('input, select, textarea');
    const n = (e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') || '').split(' ').map((i) => (document.getElementById(i) || {}).textContent || '').join('') || (campo ? [...(e.labels || [])].map((l) => l.textContent).join('') : e.innerText) || e.title || '').trim();
    if (!n) out.senzaNome.push(nome(e) + (campo ? ' ph:' + (e.placeholder || '') : ''));
    if (campo && parseFloat(getComputedStyle(e).fontSize) < 16 && !e.matches('[type=checkbox],[type=radio],[type=range],[type=file],[type=color]')) out.campi.push(nome(e) + ' ' + getComputedStyle(e).fontSize);
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x > 0 && y > 0 && x < W && y < H) { const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e) && !(e.labels && [...e.labels].some((l) => l.contains(t)))) out.coperti.push(nome(e) + ' «' + n.slice(0, 20) + '» coperto da ' + nome(t)); }
  });
  const giro = document.createTreeWalker(strato, NodeFilter.SHOW_TEXT);
  const visti = new Set();
  while (giro.nextNode()) {
    const t = giro.currentNode; if (!t.nodeValue.trim()) continue;
    const e = t.parentElement; if (!e || visti.has(e) || e.closest('script,style,noscript,[inert],.solo-lettori') || !siVede(e)) continue; visti.add(e);
    const g = getComputedStyle(e), px = parseFloat(g.fontSize), s = t.nodeValue.trim().slice(0, 40);
    const q = document.createRange(); q.selectNodeContents(t); const r = q.getBoundingClientRect(); if (r.width < 2) continue;
    if (px < 11) out.minuti.push(nome(e) + ' ' + px + 'px «' + s + '»');
    if ((r.left < -1 || r.right > W + 1)) { let sc = false; for (let x = e; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX)) { sc = true; break; } if (!sc) out.fuori.push(nome(e) + ' «' + s + '» ' + Math.round(r.left) + '→' + Math.round(r.right)); }
    for (let x = e, i = 0; x && i < 4; x = x.parentElement, i++) { const c = getComputedStyle(x), b = x.getBoundingClientRect(); if (/hidden|clip/.test(c.overflowY + c.overflowX) && (r.bottom > b.bottom + 1.5 || r.top < b.top - 1.5 || (r.right > b.right + 1.5 && c.textOverflow !== 'ellipsis'))) { out.tagliati.push(nome(e) + ' «' + s + '» in ' + nome(x)); break; } if (c.textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1) { out.tagliati.push('… ' + nome(e) + ' «' + s + '»'); break; } }
    if (e.closest('[disabled],[aria-disabled=true]') || e.closest('[aria-hidden=true]')) continue;
    const b = fondo(e); if (!b) continue; let op = 1; for (let x = e; x; x = x.parentElement) op *= +getComputedStyle(x).opacity;
    let c = rgba(g.color); c = sopra([c[0], c[1], c[2], c[3] * op], b); const L = [lum(c), lum(b)].sort((a, z) => z - a), k = (L[0] + .05) / (L[1] + .05), serve = px >= 24 || (px >= 18.66 && +g.fontWeight >= 700) ? 3 : 4.5;
    if (k < serve - .03) out.contrasto.push(k.toFixed(2) + ' (serve ' + serve + ') ' + nome(e) + ' «' + s + '»');
  }
  /* cerchi dichiarati (lati uguali, raggio da metà in su) che il browser
     disegna quadrati per `corner-shape: squircle` */
  document.querySelectorAll('*').forEach((e) => { for (const ps of [null, '::before', '::after']) { const g: any = getComputedStyle(e, ps); if (ps && (g.content === 'none' || g.content === 'normal')) continue; if (g.cornerShape === undefined && !g.getPropertyValue('corner-top-left-shape')) continue; const w = ps ? parseFloat(g.width) : e.offsetWidth, h = ps ? parseFloat(g.height) : e.offsetHeight; if (!w || Math.abs(w - h) > 1) continue; const r = g.borderTopLeftRadius, px = /%/.test(r) ? parseFloat(r) / 100 * w : parseFloat(r); if (px < w / 2 - .5) continue; const f = g.getPropertyValue('corner-top-left-shape') || g.cornerShape; if (!/round|superellipse\(1\)/.test(f)) out.quadrati.push(nome(e) + (ps || '') + ' ' + w + 'px r' + r); } });
  /* testo che tocca il bordo della sua riga */
  strato.querySelectorAll('.lista-riga, .gr-riga, .sc-riga, .lista > *').forEach((e) => { if (!siVede(e)) return; const b = e.getBoundingClientRect(); let su = 1e9, giu = 1e9; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (!w.currentNode.nodeValue.trim() || w.currentNode.parentElement.closest('.solo-lettori')) continue; const q = document.createRange(); q.selectNodeContents(w.currentNode); const r = q.getBoundingClientRect(); if (r.height < 2) continue; su = Math.min(su, r.top - b.top); giu = Math.min(giu, b.bottom - r.bottom); } if (su < 4 || giu < 4) out.attaccati.push(nome(e) + ' sopra ' + Math.round(su) + ' sotto ' + Math.round(giu)); });
  for (const k in out) if (Array.isArray(out[k])) out[k] = [...new Set(out[k])];
  return out;
};
