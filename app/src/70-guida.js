/* 70-guida: testi delle nuvolette (pulsanti i) e della Guida. */
const INFO = {
  seguiti: { t: 'Qui ci sono i rami che segui. I sotto-filoni che nascono dentro un ramo seguito arrivano da soli.', g: 3 },
  esplora: { t: 'Tutto quello che arriva dalle fonti, già in ordine. Segui un ramo per vederlo in Oggi.', g: 2 },
  preferiti: { t: 'La stella tiene a portata di mano filoni e storie, anche di rami che non segui.', g: 3 },
  linea: { titolo: "Come leggere l'albero degli eventi", legenda: true, g: 3 },
  parole: { t: 'Le storie poco sicure che contengono una di queste parole restano qui. nodo le ricava dai nomi nei titoli.', g: 4 },
  storia: { t: 'Notizie di fonti diverse sullo stesso fatto, raggruppate in automatico. Il titolo è sempre quello di una fonte.', g: 2 },
  aggiornamento: { t: "Le fonti si leggono a ogni giro su GitHub, più volte al giorno. Ad app chiusa, Android aggiorna quando può; iPhone all'apertura.", g: 5 },
  ora: { t: "È l'ora dell'ultimo giro su GitHub, che legge le fonti e sistema storie e filoni. L'app prende l'ultimo giro all'apertura e ogni tanto; tocca l'ora per controllare subito.", g: 5 },
  lingue: { t: 'Le lingue in originale restano come sono; le altre si traducono in automatico, sempre segnalate.', g: 5 },
  fonti: { t: 'Servizi pubblici e agenzie di stampa, con feed pubblici. Il giudizio di AllSides o Media Bias/Fact Check informa, non filtra.', g: 5 },
  togli: { t: 'Togli da qui toglie la storia solo da questo filone. nodo impara: le storie molto simili non entreranno più qui.', g: 4 }
};

const PAROLE = [
  { ico: 'colonnato', p: 'Categoria', t: 'Il grande tema: Politica, Mondo, Economia, Giustizia, Cronaca e altri ambiti seri, per tutti i paesi.' },
  { ico: 'ramo', p: 'Filone', t: 'Un\'area della categoria o un paese: Italia, Unione europea, Spagna, Guerra in Ucraina.' },
  { ico: '', p: 'Sotto-filone', t: 'Una vicenda precisa, come una singola inchiesta. Può contenerne altri.' },
  { ico: 'storia', p: 'Storia', t: 'Un episodio: le notizie di più fonti sullo stesso fatto.' },
  { ico: 'notizia', p: 'Notizia', t: 'Il titolo di una fonte, con il link al suo articolo.' },
  { ico: 'fonte', p: 'Fonte', t: 'Una testata, letta attraverso i suoi feed pubblici.' }
];

const CAPITOLI = [
  null,
  { n: '02', t: 'Come nodo mette in ordine le notizie', p: [
    ['A cosa serve', 'Seguire nel tempo le notizie serie senza ordinarle a mano: nodo raggruppa, assegna e dà un nome alle vicende da sola.'],
    ['Come funziona', 'Ogni 15 minuti un programma legge i feed delle fonti. Le notizie di fonti diverse sullo stesso fatto diventano una storia; la storia va nel sotto-filone più vicino, dentro una categoria e un filone. Quando due storie senza casa si somigliano, o una storia è raccontata da almeno 3 fonti, nasce un sotto-filone nuovo. Ogni domenica i sotto-filoni grandi si dividono in figli, se le storie formano gruppi chiari.'],
    ['Opzioni', 'Puoi seguire o smettere di seguire qualsiasi ramo da Esplora o dal menu del nodo. I nomi si possono cambiare con Rinomina.'],
    ['Esempio', 'Tre testate raccontano il rinvio di un\'udienza: diventa una storia con 3 fonti, che entra nel sotto-filone Processo della vicenda Porto di Levante.'],
    ['Attenzione', 'I titoli sono sempre quelli veri di una fonte: nodo non scrive riassunti. Il raggruppamento può sbagliare; il contorno tratteggiato segnala le storie messe in automatico con poca sicurezza.']
  ] },
  { n: '03', t: 'Seguiti, preferiti e letti', p: [
    ['A cosa serve', 'Tenere vicino ciò che ti interessa e sapere a colpo d\'occhio cosa è arrivato da quando hai guardato l\'ultima volta.'],
    ['Come funziona', 'Seguiti sono i rami che segui; Oggi mostra solo loro. Un sotto-filone è nuovo finché non lo apri; il numero accanto conta le storie arrivate dopo l\'ultima volta che l\'hai visto. A destra di ogni riga c\'è il giorno dell\'ultima storia. La stella tiene vicini filoni e storie, anche di rami che non segui. L\'albero degli eventi mostra la categoria nel tempo: ogni corsia è un filone, ogni ramo un sotto-filone.'],
    ['Opzioni', 'Segna come letti con la selezione, Tutto letto in cima ai Seguiti o l\'azione sulla riga della categoria. Sul computer selezioni più righe con Ctrl o Cmd e Maiuscole, poi le sposti trascinandole o con Sposta in.'],
    ['Esempio', 'Apri Mondo: nell\'albero vedi nascere il ramo Attacco in Kuwait dalla corsia Medio Oriente e lo segui fino a oggi.'],
    ['Attenzione', 'Letti, spostamenti e unioni restano su questo dispositivo: tieni una copia di sicurezza.']
  ] },
  { n: '04', t: 'Correggere una storia', p: [
    ['A cosa serve', 'Rimettere a posto una storia finita nel filone sbagliato, con gesti piccoli.'],
    ['Come funziona', 'Sulla storia incerta, Giusto la rende sicura per te. Sposta la porta in un altro nodo; sul computer puoi trascinarla sull\'esploratore. Togli da qui la toglie solo da quel filone. nodo impara sul dispositivo: una storia nuova molto simile a una che hai spostato va anche lei nel posto nuovo.'],
    ['Opzioni', 'Nel menu del nodo: Rinomina, Unisci con, Sposta in, Segna come letto, Segui o Non seguire, Nascondi, Esporta in Markdown. Le parole del filone si possono modificare.'],
    ['Esempio', 'Sposti in Processo una storia sul patteggiamento: la prossima storia simile andrà da sola in Processo.'],
    ['Attenzione', 'Le correzioni restano su questo dispositivo. Per non perderle, esporta una copia di sicurezza ogni tanto.']
  ] },
  { n: '05', t: 'Lingue, fonti e aggiornamento', p: [
    ['A cosa serve', 'Leggere le stesse notizie da testate diverse, anche in altre lingue, sempre aggiornate.'],
    ['Come funziona', 'Italiano, inglese e spagnolo restano in originale; le altre lingue si traducono in italiano in automatico, con l\'etichetta "tradotto" e il titolo originale a un tocco. Le fonti sono servizi pubblici e agenzie di stampa; dove manca un feed ufficiale si usa Google News limitato al sito della testata. L\'app scarica solo ciò che manca, all\'apertura e ogni tanto.'],
    ['Opzioni', 'Cerca nuove storie: ogni 15 o 30 minuti, 1, 3 o 6 ore, oppure a mano; puoi anche scegliere se aggiornare all\'apertura. Lingue: scegli quali restano in originale e se le altre si traducono, restano in originale o si nascondono. Fonti: accendi o spegni ogni testata.'],
    ['Esempio', 'Una notizia di Deutsche Welle compare in italiano con "DE tradotto"; Mostra il titolo originale fa vedere il tedesco.'],
    ['Attenzione', 'Se una fonte non risponde lo vedi in Fonti, in rosso, con l\'ora dell\'ultimo errore. Su iPhone l\'archivio può essere svuotato dal sistema: tieni una copia di sicurezza.']
  ] }
];

const PASSI_FEED = [
  'Apri il repository dell\'app su GitHub e il file raccoglitore/fonti.json.',
  'Tocca la matita (Modifica) in alto a destra.',
  'Copia un blocco di una fonte esistente e cambia id, nome, lingue e indirizzo del feed.',
  'In fondo tocca Commit changes: dal giro successivo la fonte compare qui, spenta o accesa come hai scritto in predefinita.'
];
