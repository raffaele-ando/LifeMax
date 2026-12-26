/* LE BASI SCIENTIFICHE: i testi e le fonti. */

/* ============================================================
   VISTA: SCIENZA
   ============================================================ */

/* UN PRINCIPIO su cui è costruita l'app: cosa dice, quanto è solido, dove
   si vede nell'app, e da dove viene. `evidenza` sono tre gradi e non un
   testo libero: la schermata li colora. */
export interface Principio {
  titolo: string;
  /* tre gradi, e la parola è quella che si legge in pagina: `alta` è
     meta-analisi o studi clinici controllati, `media` studi solidi ma non
     conclusivi, `euristica` pratica clinica ragionevole e non dimostrata.
     Non è `bassa`: «bassa evidenza» suona come «probabilmente falso», e
     una pratica sensata non ancora misurata è un'altra cosa. */
  evidenza: 'alta' | 'media' | 'euristica';
  claim: string;
  uso: string;
  fonti: string;
}
export const PRINCIPI: Principio[] = [
  {
    titolo: 'Note rapide',
    evidenza: 'alta',
    claim: 'Chi ha l’ADHD (disturbo da deficit di attenzione e iperattività) ha spesso molti pensieri e poca memoria di lavoro, cioè lo spazio mentale per tenerli a mente. Scriverli subito libera l’attenzione.',
    uso: 'Tocca + in qualsiasi schermata (o premi C) e scrivi. Decidi dopo cosa farne, in «Da sistemare».',
    fonti: 'Knouse e Safren (2010), Clinical Psychology Review: la terapia cognitivo-comportamentale per adulti con ADHD consiglia di scrivere le cose fuori dalla mente · Risko e Gilbert (2016), Trends in Cognitive Sciences: affidare la memoria a uno strumento.'
  },
  {
    titolo: 'Un’attività alla volta',
    evidenza: 'media',
    claim: 'Più scelte rendono più facile distrarsi o bloccarsi.',
    uso: 'Adesso mostra una sola attività. Con «Più tardi» passi alla successiva, senza perdere punti.',
    fonti: 'Barkley (1997), Psychological Bulletin: con l’ADHD è più difficile frenarsi e organizzarsi · Iyengar e Lepper (2000), Journal of Personality and Social Psychology: troppe scelte portano a non scegliere.'
  },
  {
    titolo: 'Piani «se, allora»',
    evidenza: 'alta',
    claim: 'Legare un’attività a un momento preciso aumenta la probabilità di farla. Per esempio: «se sono le 9 e sono alla scrivania, allora inizio».',
    uso: 'In Piano del giorno scrivi quando inizi. Lo ritrovi nella schermata Adesso.',
    fonti: 'Gollwitzer e Sheeran (2006), Advances in Experimental Social Psychology: analisi di 94 studi, effetto medio-grande (d ≈ 0,65) · Gawrilow e Gollwitzer (2008): funziona anche con l’ADHD.'
  },
  {
    titolo: 'Vedere i progressi',
    evidenza: 'alta',
    claim: 'Registrare i progressi aiuta a raggiungere un obiettivo, soprattutto se poi li rivedi.',
    uso: 'Trovi i progressi nei check-in, in Costanza e nei grafici per area.',
    fonti: 'Harkin e altri (2016), Psychological Bulletin: analisi di 138 studi controllati, seguire i progressi aiuta a raggiungere l’obiettivo · Korotitsch e Nelson-Gray (1999): osservarsi cambia il comportamento.'
  },
  {
    titolo: 'Punti subito',
    evidenza: 'media',
    claim: 'Con l’ADHD una ricompensa immediata motiva più di una lontana.',
    uso: 'Ottieni punti appena completi qualcosa: nota 1, check-in 3, attività 10, attività più importante 15.',
    fonti: 'Jackson e MacKillop (2016), Journal of Attention Disorders: analisi di più studi, con l’ADHD una ricompensa lontana vale meno · Sonuga-Barke (2003): l’attesa pesa di più · Hamari e altri (2014); Sailer e Homner (2020), Educational Psychology Review: punti e premi funzionano, ma dipende da come sono fatti.'
  },
  {
    titolo: 'Un giorno vuoto non azzera la serie',
    evidenza: 'media',
    claim: 'Perdere una serie lunga per un solo giorno scoraggia, soprattutto chi fatica a essere costante.',
    uso: 'La serie si interrompe dopo due giorni vuoti di fila. Al mattino il conteggio parte da ieri, finché non registri qualcosa.',
    fonti: 'Wohl, Pychyl e Bennett (2010), Personality and Individual Differences: perdonarsi aiuta a rimandare meno · Breines e Chen (2012), Personality and Social Psychology Bulletin: essere gentili con sé aumenta la voglia di migliorare.'
  },
  {
    titolo: 'Rituali brevi e regolari',
    evidenza: 'alta',
    claim: 'Le terapie senza farmaci che risultano efficaci per l’ADHD adulto usano routine brevi e ripetute.',
    uso: 'Mattina, sera e settimana hanno sempre gli stessi passaggi, nello stesso ordine.',
    fonti: 'Safren e altri (2005; 2010, JAMA): studio controllato, terapia cognitivo-comportamentale per adulti con ADHD che prendono già farmaci · Solanto e altri (2010), American Journal of Psychiatry: studio controllato, terapia basata su pianificazione e gestione del tempo.'
  },
  {
    titolo: 'Poche attività al giorno',
    evidenza: 'media',
    claim: 'Pochi obiettivi precisi funzionano meglio di molti e vaghi. Un elenco troppo lungo costringe a rimandare.',
    uso: 'Piano del giorno ti avvisa quando le attività sono più di tre. La prima priorità è la più importante.',
    fonti: 'Locke e Latham (2002), American Psychologist: in 35 anni di studi funzionano obiettivi precisi e difficili al punto giusto · Masicampo e Baumeister (2011), Journal of Personality and Social Psychology: un piano libera la mente dalle attività in sospeso.'
  },
  {
    titolo: 'Esperimenti su di te',
    evidenza: 'alta',
    claim: 'Quello che funziona in media può non funzionare per te. Confrontare i tuoi dati prima e dopo una modifica è un metodo riconosciuto.',
    uso: 'In Scoperte, gli esperimenti confrontano le due medie e indicano quanto è grande la differenza.',
    fonti: 'Lillie e altri (2011), Personalized Medicine: gli studi su una sola persona · Vohra e altri (2015), BMJ: le regole per descriverli.'
  },
  {
    titolo: 'Più modi di vedere la giornata',
    evidenza: 'euristica',
    claim: 'Con l’ADHD l’interesse motiva molto, e uno strumento che annoia si abbandona.',
    uso: 'Scegli tra giorno, settimana, mese e anno, e tra quattro timer. Puoi cambiare quando vuoi.',
    fonti: 'Deci e Ryan (2000): poter scegliere sostiene la motivazione. Cambiare spesso vista è un consiglio degli esperti, non ancora dimostrato.'
  },
  {
    titolo: 'Ogni giorno si ricomincia',
    evidenza: 'media',
    claim: 'Un nuovo inizio, come il lunedì o il primo del mese, aiuta a riprendere un obiettivo.',
    uso: 'Le attività non completate restano nel loro giorno e non si accumulano.',
    fonti: 'Dai, Milkman e Riis (2014), Management Science: l’effetto «nuovo inizio».'
  },
  {
    titolo: 'Pochi passaggi',
    evidenza: 'alta',
    claim: 'Un’abitudine si forma più facilmente se ripeterla costa poco.',
    uso: 'Una nota richiede un tocco, un check-in tre. Il timer registra i minuti da solo.',
    fonti: 'Lally e altri (2010), European Journal of Social Psychology: un’abitudine si forma in 66 giorni (valore mediano), e conta ripeterla · Wood e Neal (2016), Behavioral Science & Policy: la guidano il contesto e quanto è facile farla.'
  },
  {
    titolo: 'Un posto per ogni attività',
    evidenza: 'media',
    claim: 'Quello che resta da fare occupa la mente finché non lo scrivi in un posto affidabile.',
    uso: 'Le note restano in «Da sistemare» e le attività in «Da fare», divise per area.',
    fonti: 'Masicampo e Baumeister (2011), Journal of Personality and Social Psychology: un piano concreto fa pensare meno alle attività in sospeso · Risko e Gilbert (2016), Trends in Cognitive Sciences: affidare la memoria a uno strumento.'
  },
  {
    titolo: 'Voti facili da confrontare',
    evidenza: 'media',
    claim: 'Una scala è più affidabile se ogni valore ha una descrizione.',
    uso: 'Il check-in descrive ogni valore e mostra la tua media recente.',
    fonti: 'Smith e Kendall (1963), Journal of Applied Psychology: scale in cui ogni valore è descritto · Shiffman, Stone e Hufford (2008), Annual Review of Clinical Psychology: misurarsi nel momento, nella vita di tutti i giorni.'
  },
  {
    titolo: 'Aree scelte da te',
    evidenza: 'media',
    claim: 'Usare categorie proprie aumenta il senso di controllo e la voglia di usare lo strumento.',
    uso: 'Puoi creare, rinominare e rimuovere le aree.',
    fonti: 'Deci e Ryan (2000), Psychological Inquiry: l’autonomia sostiene la motivazione · Patall, Cooper e Robinson (2008), Psychological Bulletin: poter scegliere aumenta motivazione e impegno.'
  }
];
