# LifeMax

App personale per organizzare la giornata, un'attività alla volta: attività,
abitudini, rituali, timer, diario e andamento. In italiano, funziona anche
senza account e senza rete.

- **App:** https://lifemax.theproject.world
- **Che cos'è:** https://lifemax.theproject.world/info

## Avvio

```bash
npm install
npm run dev            # sviluppo, ricarica da solo
npm run build:nuovo    # controlla i tipi e costruisce il sito nella radice
npm run prove          # tutte le prove; `node prove/tutte.js timer` per una
```

Il sito costruito (`index.html`, `pacco/`…) **si committa**: un push sul ramo di
lavoro pubblica subito.

## Dove leggere

| Se vuoi | Leggi |
|---|---|
| capire dove sta cosa | `docs/architettura.md` |
| cambiare qualcosa che si vede o si legge | `docs/design.md` |
| usare i pezzi dell'interfaccia | `docs/componenti.md` |
| lanciare o scrivere una prova | `prove/LEGGIMI.md` |
| collegare i calendari | `src/calendari/LEGGIMI.md` |
| i promemoria | `server/postino/LEGGIMI.md` |
| aggiungere un'icona | `strumenti/segni/LEGGIMI.md` |
| le verifiche passate | `docs/revisioni/LEGGIMI.md` |
