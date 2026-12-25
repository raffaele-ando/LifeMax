/* GENERATO da src/sw/sw.ts */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const nomi = await caches.keys();
  await Promise.all(nomi.filter((n) => n.indexOf("lifemax-") === 0 && n !== CASSA).map((n) => caches.delete(n)));
  await self.clients.claim();
  try {
    const r = await fetch(new URL(PAGINA, radice()), { cache: "no-cache", credentials: "same-origin" });
    if (r.ok && r.type === "basic") await riempi(r);
  } catch (x) {
  }
})()));
const CASSA = "lifemax-app-1";
const PAGINA = "index.html";
const ATTESA_PAGINA = 3500;
function radice() {
  return new URL("./", self.registration.scope);
}
function relativo(u) {
  const r = radice().href;
  return u.indexOf(r) === 0 ? u.slice(r.length) : null;
}
function nominati(testo, base) {
  const out = /* @__PURE__ */ new Set();
  const re = base ? /["'`(]\.\/([\w.-]+\.(?:js|css))/g : /(pacco\/[\w.-]+\.(?:js|css))/g;
  let m;
  while (m = re.exec(testo)) out.add(base ? base + m[1] : m[1]);
  return out;
}
async function riempi(risposta) {
  try {
    const cassa = await caches.open(CASSA);
    const testo = await risposta.clone().text();
    const vecchia = await cassa.match(PAGINA);
    const tieni = nominati(testo);
    if (vecchia) nominati(await vecchia.text()).forEach((x) => tieni.add(x));
    const daGuardare = Array.from(nominati(testo));
    const visti = /* @__PURE__ */ new Set();
    while (daGuardare.length) {
      const f = daGuardare.shift();
      if (visti.has(f)) continue;
      visti.add(f);
      let r = await cassa.match(f);
      if (!r) {
        r = await fetch(new URL(f, radice()), { credentials: "same-origin" }).catch(() => null);
        if (!r || !r.ok) continue;
        await cassa.put(f, r.clone());
      }
      tieni.add(f);
      if (/\.js$/.test(f)) nominati(await r.text(), "pacco/").forEach((x) => {
        tieni.add(x);
        if (!visti.has(x)) daGuardare.push(x);
      });
    }
    await cassa.put(PAGINA, risposta);
    for (const q of await cassa.keys()) {
      const k = relativo(q.url);
      if (k && /^pacco\//.test(k) && !tieni.has(k)) await cassa.delete(q);
    }
  } catch (x) {
  }
}
self.addEventListener("fetch", (e) => {
  const q = e.request;
  if (q.method !== "GET") return;
  const k = relativo(q.url.split("#")[0].split("?")[0]);
  if (k === null || /^(api|__)\//.test(k)) return;
  if (q.mode === "navigate" && (k === "" || k === PAGINA)) {
    const dallaRete = fetch(q).then((r) => {
      if (r.ok && r.type === "basic") e.waitUntil(riempi(r.clone()));
      return r;
    });
    e.waitUntil(dallaRete.catch(() => null));
    e.respondWith((async () => {
      const inCassa = await caches.match(PAGINA, { cacheName: CASSA });
      if (!inCassa) return dallaRete;
      let timer = null;
      const tempo = new Promise((ok) => {
        timer = setTimeout(() => ok(null), ATTESA_PAGINA);
      });
      try {
        const r = await Promise.race([dallaRete, tempo]);
        if (r) return r;
        return inCassa;
      } catch (x) {
        return inCassa;
      } finally {
        if (timer) clearTimeout(timer);
      }
    })());
    return;
  }
  if (/^pacco\//.test(k)) {
    e.respondWith((async () => {
      const c = await caches.match(k, { cacheName: CASSA }) || await caches.match(q, { cacheName: CASSA });
      if (c) return c;
      const r = await fetch(q);
      if (r.ok && r.type === "basic") {
        const cassa = await caches.open(CASSA);
        e.waitUntil(cassa.put(k, r.clone()).catch(() => {
        }));
      }
      return r;
    })());
  }
});
async function segnaNumero(n) {
  try {
    if (typeof n !== "number" || n < 0) return;
    if (n === 0) {
      if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
    } else if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
  } catch (x) {
  }
}
self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (x) {
    d = { corpo: e.data && e.data.text() };
  }
  e.waitUntil((async () => {
    await segnaNumero(d.numero);
    const fissa = d.tipo === "stato";
    await self.registration.showNotification(d.titolo || "LifeMax", {
      body: d.corpo || "",
      icon: "icone/icona-192.png",
      /* `badge` è il segno piccolo che Android mette nella barra di stato,
         accanto all'ora, e là viene reso in monocromatico: l'icona a colori
         dell'app ci diventa un quadrato pieno, cioè una macchia. Questa è la
         sola forma, bianca su niente, e a 18px si legge ancora. */
      badge: "icone/badge-96.png",
      lang: "it",
      /* `tag` fa sostituire la precedente dello stesso tipo invece di
         accumularne dieci: chi ha l'ADHD non ha bisogno di una pila di avvisi
         che dicono la stessa cosa */
      tag: fissa ? "lifemax-stato" : d.tag || "lifemax",
      /* la nota fissa si riscrive in silenzio: se ogni aggiornamento
         suonasse, in un pomeriggio la spegneresti */
      renotify: !fissa,
      silent: fissa,
      /* sul desktop una notifica sparisce da sé dopo una ventina di secondi:
         questa no. Su Android l'opzione non conta, perché là restano già
         nella tendina finché non le scarti. */
      requireInteraction: fissa,
      data: { vai: d.vai || "#/oggi", tipo: d.tipo || "promemoria" },
      /* una notifica che si può usare senza aprire l'app */
      actions: d.azioni || []
      /* `renotify` e `actions` esistono, ma i tipi del browser non li hanno */
    });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const vai = e.notification.data && e.notification.data.vai || "#/oggi";
  e.waitUntil((async () => {
    const aperte = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (aperte.length) {
      const c = aperte[0];
      try {
        await c.focus();
      } catch (x) {
      }
      c.postMessage({ lm: "vai", vai });
      return;
    }
    await self.clients.openWindow("./index.html" + vai);
  })());
});
