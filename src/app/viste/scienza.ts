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
    claim: 'Chi ha l’ADHD ha spesso molti pensieri e poca memoria di lavoro, cioè lo spazio mentale per tenerli a mente. Scriverli subito libera l’attenzione.',
    uso: 'Tocca + in qualsiasi schermata (o premi C) e scrivi. Decidi dopo cosa farne, in Attività → Da sistemare.',
    fonti: 'Knouse & Safren (2010), Clinical Psychology Review — la CBT per ADHD adulto prescrive sistemi esterni di cattura · Risko & Gilbert (2016), Trends in Cognitive Sciences — cognitive offloading.'
  },
  {
    titolo: 'Un’attività alla volta',
    evidenza: 'media',
    claim: 'Più scelte rendono più facile distrarsi o bloccarsi.',
    uso: 'Adesso mostra una sola attività. Con «Più tardi» passi alla successiva, senza perdere punti.',
    fonti: 'Barkley (1997), Psychological Bulletin — ADHD come deficit di inibizione/funzioni esecutive · Iyengar & Lepper (2000), JPSP — il sovraccarico di scelta riduce l’azione.'
  },
  {
    titolo: 'Piani «se, allora»',
    evidenza: 'alta',
    claim: 'Legare un’attività a un momento preciso aumenta la probabilità di farla. Per esempio: «se sono le 9 e sono alla scrivania, allora inizio».',
    uso: 'In Piano del giorno scrivi quando inizi. Lo ritrovi nella schermata Adesso.',
    fonti: 'Gollwitzer & Sheeran (2006), Advances in Experimental Social Psychology — meta-analisi, 94 studi, effetto medio-grande (d≈0.65) · Gawrilow & Gollwitzer (2008) — efficacia specifica in ADHD.'
  },
  {
    titolo: 'Vedere i progressi',
    evidenza: 'alta',
    claim: 'Registrare i progressi aiuta a raggiungere un obiettivo, soprattutto se poi li rivedi.',
    uso: 'Trovi i progressi nei check-in, in Costanza e nei grafici per area.',
    fonti: 'Harkin et al. (2016), Psychological Bulletin — meta-analisi di 138 RCT: monitorare il progresso migliora il goal attainment · Korotitsch & Nelson-Gray (1999) — reattività dell’auto-monitoraggio.'
  },
  {
    titolo: 'Punti subito',
    evidenza: 'media',
    claim: 'Con l’ADHD una ricompensa immediata motiva più di una lontana.',
    uso: 'Ottieni punti appena completi qualcosa: nota 1, check-in 3, attività 10, attività più importante 15.',
    fonti: 'Jackson & MacKillop (2016), J. of Attention Disorders — meta-analisi: maggiore delay discounting in ADHD · Sonuga-Barke (2003) — delay aversion · Hamari et al. (2014); Sailer & Homner (2020), Educational Psychology Review — la gamification funziona, ma dipende dal design.'
  },
  {
    titolo: 'Un giorno vuoto non azzera la serie',
    evidenza: 'media',
    claim: 'Perdere una serie lunga per un solo giorno scoraggia, soprattutto chi fatica a essere costante.',
    uso: 'La serie si interrompe dopo due giorni vuoti di fila. Al mattino il conteggio parte da ieri, finché non registri qualcosa.',
    fonti: 'Wohl, Pychyl & Bennett (2010), Personality and Individual Differences — perdonarsi riduce la procrastinazione futura · Breines & Chen (2012), Pers Soc Psychol Bull — self-compassion aumenta la motivazione al miglioramento.'
  },
  {
    titolo: 'Rituali brevi e regolari',
    evidenza: 'alta',
    claim: 'Le terapie senza farmaci che risultano efficaci per l’ADHD adulto usano routine brevi e ripetute.',
    uso: 'Mattina, sera e settimana hanno sempre gli stessi passaggi, nello stesso ordine.',
    fonti: 'Safren et al. (2005; 2010 JAMA) — RCT: CBT strutturata per adulti ADHD già in farmacoterapia · Solanto et al. (2010), Am J Psychiatry — RCT terapia meta-cognitiva centrata su pianificazione e gestione del tempo.'
  },
  {
    titolo: 'Poche attività al giorno',
    evidenza: 'media',
    claim: 'Pochi obiettivi precisi funzionano meglio di molti e vaghi. Un elenco troppo lungo costringe a rimandare.',
    uso: 'Piano del giorno ti avvisa quando le attività sono più di tre. La prima priorità è la più importante.',
    fonti: 'Locke & Latham (2002), American Psychologist — 35 anni di goal-setting: specificità e difficoltà calibrata · Masicampo & Baumeister (2011), JPSP — pianificare libera la mente dai task aperti (effetto Zeigarnik).'
  },
  {
    titolo: 'Esperimenti su di te',
    evidenza: 'alta',
    claim: 'Quello che funziona in media può non funzionare per te. Confrontare i tuoi dati prima e dopo una modifica è un metodo riconosciuto.',
    uso: 'In Andamento → Scoperte, gli esperimenti confrontano le due medie e indicano quanto è grande la differenza.',
    fonti: 'Lillie et al. (2011), Personalized Medicine — the n-of-1 clinical trial · Vohra et al. (2015), BMJ — CENT: standard di reporting per trial N-of-1.'
  },
  {
    titolo: 'Più modi di vedere la giornata',
    evidenza: 'euristica',
    claim: 'Con l’ADHD l’interesse motiva molto, e uno strumento che annoia si abbandona.',
    uso: 'Scegli tra giorno, settimana, mese e anno, e tra quattro timer. Puoi cambiare quando vuoi.',
    fonti: 'Coerente con la self-determination theory (Deci & Ryan 2000: autonomia e scelta sostengono la motivazione intrinseca); la prescrizione specifica «varietà di interfaccia» è pratica clinica, non ancora letteratura sperimentale.'
  },
  {
    titolo: 'Ogni giorno si ricomincia',
    evidenza: 'media',
    claim: 'Un nuovo inizio, come il lunedì o il primo del mese, aiuta a riprendere un obiettivo.',
    uso: 'Le attività non completate restano nel loro giorno e non si accumulano.',
    fonti: 'Dai, Milkman & Riis (2014), Management Science — the fresh start effect.'
  },
  {
    titolo: 'Pochi passaggi',
    evidenza: 'alta',
    claim: 'Un’abitudine si forma più facilmente se ripeterla costa poco.',
    uso: 'Una nota richiede un tocco, un check-in tre. Il timer registra i minuti da solo.',
    fonti: 'Lally et al. (2010), European J. of Social Psychology — curva di formazione delle abitudini (mediana 66 giorni, conta la ripetizione) · Wood & Neal (2016), Behavioral Science & Policy — friction e contesto guidano l’abitudine.'
  },
  {
    titolo: 'Un posto per ogni attività',
    evidenza: 'media',
    claim: 'Quello che resta da fare occupa la mente finché non lo scrivi in un posto affidabile.',
    uso: 'Le note restano in «Da sistemare» e le attività in «Da fare», divise per area.',
    fonti: 'Masicampo & Baumeister (2011), JPSP — fare un piano concreto attenua l’effetto Zeigarnik dei compiti aperti · Risko & Gilbert (2016), Trends in Cognitive Sciences — cognitive offloading.'
  },
  {
    titolo: 'Voti facili da confrontare',
    evidenza: 'media',
    claim: 'Una scala è più affidabile se ogni valore ha una descrizione.',
    uso: 'Il check-in descrive ogni valore e mostra la tua media recente.',
    fonti: 'Smith & Kendall (1963), J. of Applied Psychology — behaviorally anchored rating scales · Shiffman, Stone & Hufford (2008), Annual Review of Clinical Psychology — ecological momentary assessment.'
  },
  {
    titolo: 'Aree scelte da te',
    evidenza: 'media',
    claim: 'Usare categorie proprie aumenta il senso di controllo e la voglia di usare lo strumento.',
    uso: 'Puoi creare, rinominare e rimuovere le aree.',
    fonti: 'Deci & Ryan (2000), Psychological Inquiry — self-determination theory: l’autonomia sostiene la motivazione intrinseca · Patall, Cooper & Robinson (2008), Psychological Bulletin — la possibilità di scelta aumenta motivazione e impegno.'
  }
];
