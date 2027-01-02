/* QUANTO È LUNGA UNA LINEA. Nel sito le icone dicono «traccia il 63% di questa linea» con pathLength="1";
   react-native-svg quell'attributo non lo conosce e leggerebbe 0,63 pixel: la linea diventava a puntini.
   Qui si misura la linea, e i tratti si moltiplicano per la sua lunghezza vera. */
const RICORDA = new Map<string, number>();
export function lunga(d: string): number {
  let t = RICORDA.get(d); if (t !== undefined) return t; t = 0;
  const q = d.match(/[a-zA-Z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) || []; let i = 0, c = '', x = 0, y = 0, ix = 0, iy = 0, px = 0, py = 0, prima = '';
  const n = (): number => +q[i++]!, retta = (a: number, b: number): void => { t! += Math.hypot(a - x, b - y); x = a; y = b; };
  const curva = (a: number, b: number, e: number, f: number, g: number, h: number): void => { const X = x, Y = y; for (let k = 1; k <= 40; k++) { const s = k / 40, r = 1 - s; retta(r * r * r * X + 3 * r * r * s * a + 3 * r * s * s * e + s * s * s * g, r * r * r * Y + 3 * r * r * s * b + 3 * r * s * s * f + s * s * s * h); } px = e; py = f; };
  while (i < q.length) {
    if (/[a-z]/i.test(q[i]!)) c = q[i++]!; else if (!c) break; const C = c.toUpperCase(), rel = c !== C, ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'Z') { retta(ix, iy); prima = C; continue; }
    if (C === 'M') { x = ox + n(); y = oy + n(); ix = x; iy = y; c = rel ? 'l' : 'L'; } else if (C === 'L') { const a = ox + n(); retta(a, oy + n()); } else if (C === 'H') retta(ox + n(), y); else if (C === 'V') retta(x, oy + n());
    else if (C === 'C') { const v = [n(), n(), n(), n(), n(), n()]; curva(ox + v[0]!, oy + v[1]!, ox + v[2]!, oy + v[3]!, ox + v[4]!, oy + v[5]!); }
    else if (C === 'S') { const a = /[CS]/.test(prima) ? 2 * x - px : x, b = /[CS]/.test(prima) ? 2 * y - py : y, v = [n(), n(), n(), n()]; curva(a, b, ox + v[0]!, oy + v[1]!, ox + v[2]!, oy + v[3]!); }
    else if (C === 'Q' || C === 'T') { const a = C === 'Q' ? ox + n() : /[QT]/.test(prima) ? 2 * x - px : x, b = C === 'Q' ? oy + n() : /[QT]/.test(prima) ? 2 * y - py : y, e = ox + n(), f = oy + n(), X = x, Y = y; curva(X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, e + (a - e) * 2 / 3, f + (b - f) * 2 / 3, e, f); px = a; py = b; }
    else if (C === 'A') arco(n(), n(), n(), n(), n(), ox, oy); else break;
    prima = C;
  }
  function arco(rx: number, ry: number, g: number, largo: number, verso: number, ox: number, oy: number): void {
    const ex = ox + n(), ey = oy + n(), f = g * Math.PI / 180, co = Math.cos(f), se = Math.sin(f), dx = (x - ex) / 2, dy = (y - ey) / 2, a = co * dx + se * dy, b = co * dy - se * dx; rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry) { retta(ex, ey); return; }
    const l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
    const k = (largo === verso ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))), u = k * rx * b / ry, w = -k * ry * a / rx, da = Math.atan2((b - w) / ry, (a - u) / rx); let gira = Math.atan2((-b - w) / ry, (-a - u) / rx) - da;
    if (verso && gira < 0) gira += 2 * Math.PI; if (!verso && gira > 0) gira -= 2 * Math.PI; const mx = (x + ex) / 2, my = (y + ey) / 2;
    for (let j = 1; j <= 40; j++) { const h = da + gira * j / 40, p = rx * Math.cos(h) + u, r = ry * Math.sin(h) + w; retta(co * p - se * r + mx, se * p + co * r + my); }
  }
  RICORDA.set(d, t); return t;
}
