/* quello che arriva con una notifica: lo scrive server/postino/worker.ts.
   Sta in un file a parte apposta: `sw.ts` importa solo tipi, che spariscono, e così
   resta uno script semplice, come lo vogliono i telefoni di qualche anno fa. */
export interface Spinta { titolo?: string | undefined; corpo?: string | undefined; vai?: string; tag?: string; tipo?: string; numero?: number | null; azioni?: unknown[] }
