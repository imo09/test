# nodo - istruzioni per la versione 0.3 (bozza, 11 dic 2026)

Raccolta delle richieste di Simo dell'11 dic 2026 sull'interfaccia, riordinate per la prossima versione. Non è ancora realizzata: prima si sceglie l'identità visiva (sezione G) sui mock del canvas "nodo - mock 0.3 albero in apertura". Quando la 0.3 sarà fatta, le parti decise entrano in `docs/scia-istruzioni.md`, che resta il riferimento.

Legenda: **[deciso]** scelto da Simo. **[proposto]** proposta da confermare. **[aperto]** da decidere.

## A. Problemi della 0.2 (provati con i dati veri dell'11 dic)

1. **Albero tardivo**: compare solo aprendo una categoria e ne mostra una alla volta; la prima schermata è un elenco.
2. **Doppioni**: la colonna di sinistra ripete categorie, filoni e sotto-filoni dell'albero.
3. **Dettaglio che non segue**: cliccando un punto di un altro sotto-filone, al centro resta il sotto-filone di prima.
4. **Scelta persa**: l'albero non scorre fino al ramo scelto e tutto il resto diventa grigio.
5. **Barra a capo**: con il pannello di destra aperto i comandi dell'albero vanno su due righe.
6. **Stelle nascoste**: per mettere un preferito bisogna aprire il filone o la storia.
7. **Telefono**: l'albero si apre su oggi e i nomi delle righe restano fuori.

## B. Computer: l'albero come prima schermata

8. **Apertura sull'albero** [deciso]: tutte le categorie seguite, con filoni e sotto-filoni, sulla stessa linea del tempo. Restano le linee di collegamento della 0.2 (tronco, corsie dei filoni, rami che nascono dal filone o dal sotto-filone genitore): deve sembrare un albero, non una serie di linee del tempo affiancate.
9. **Riquadri liberi** [deciso]: albero, dettaglio e storia hanno maniglie per cambiare le misure trascinando. Portata all'estremo, una maniglia chiude il riquadro (resta una striscia per riaprirlo). I riquadri si possono disporre a piacere: albero in alto, storia a tutta altezza a destra, albero a tutta altezza a sinistra e così via. Disposizione e misure restano salvate.
10. **Comandi dell'albero** [deciso]: filtro Seguiti, Tutti, Preferiti; scala del tempo; Oggi; Riduci o Espandi; Seleziona; Novità.
11. **Via la colonna di sinistra** [deciso]: Seguiti, Preferiti ed Esplora diventano i filtri del punto 10.
12. **Selezione e correzioni sulle righe** [deciso, 26a]: selezione multipla, Sposta in, Unisci, trascinamento e Segna come letti stanno sui nomi dell'albero, con un menu a tre puntini per riga.
13. **Novità** [deciso, 27a]: se nulla è scelto, sotto l'albero c'è l'elenco delle novità; un pulsante Novità ci riporta in ogni momento.

## C. Il clic resta fissato

14. **Nell'albero** [deciso]: la riga cliccata resta colorata e il punto della storia cerchiato; l'albero scorre fino a mostrarli; le altre righe restano leggibili.
15. **Dettaglio sotto** [deciso]: compare il dettaglio di ciò che è stato cliccato (filone: i suoi sotto-filoni e le storie; sotto-filone o storia: il sotto-filone con le sue storie). Frecce sinistra e destra passano al nodo precedente o successivo nell'ordine dell'albero.
16. **Storia a destra** [deciso]: la storia con le notizie delle fonti (fonte, lingua, ora, titolo tradotto se serve).
17. **Indirizzo** [proposto]: l'indirizzo della pagina tiene insieme nodo e storia, così Indietro e i link riportano allo stesso punto.

## D. Stelle e filtri

18. **Stelle ovunque** [deciso]: su ogni filone e sotto-filone dell'albero e su ogni storia del dettaglio, senza aprirli.
19. **Filtro che riduce** [deciso]: il filtro (Seguiti, Tutti, Preferiti) toglie dall'albero tutto ciò che non passa, lasciando solo i genitori necessari.

## E. Telefono

20. **Elenco prima del grafico** [deciso]: pulsanti a tutta larghezza per le categorie; toccandoli si aprono e mostrano filoni e sotto-filoni. Il grafico si apre con un pulsante e ruotando il telefono.
21. **Dettaglio a foglio** [deciso]: toccando un nodo o una storia sale un foglio dal basso; si abbassa o si chiude trascinandolo, per continuare a navigare l'elenco.
22. **Barra in basso** [deciso, 28a]: Albero, Preferiti, Cerca. Novità è il primo pulsante dell'elenco.

## F. Nome

23. **Per ora nodo** [deciso]: il nome resta nodo.
24. **Nomi messi da parte** [deciso]: node e knot, per un cambio di nome o per la versione inglese. In inglese "node" tiene il senso dell'albero (il punto da cui partono i rami), "knot" quello del gomitolo; "node" è molto usato nel software (Node.js) ed è difficile da cercare. Marchi registrati non verificati.

## G. Identità visiva [aperto]

25. **Richiesta**: la grafica della 0.2 è anonima; servono un'identità riconoscibile e coerente (linee, riquadri, pulsanti, icone, palette, caratteri) e piccoli ritocchi al segno, che resta nella forma attuale.
26. **Cinque alternative nel canvas**, ognuna con tessera dello stile, schermata del computer e del telefono:
    - (a) **Carta**: giornale stampato; carta calda, inchiostro, rosso vermiglio; titoli Fraunces, testo Instrument Sans; filetti sottili, angoli quasi vivi, punti quadrati.
    - (b) **Bosco**: l'albero preso alla lettera; verdi, corteccia, crema; titoli Lora, testo Nunito Sans; riquadri morbidi, pulsanti a pillola, punti a foglia, rami spessi.
    - (c) **Notte**: redazione di notte, tema scuro per primo; blu notte, verde acqua acceso, ambra; Space Grotesk e JetBrains Mono; linee sottili luminose.
    - (d) **Gomitolo**: il filo che si dipana; corallo, senape, verde petrolio su panna; DM Serif Display e DM Sans; linee spesse e arrotondate, pulsanti a pillola.
    - (e) **Atlante**: carta geografica svizzera; bianco, nero, blu; Inter Tight e Inter; griglia, angoli vivi, rami a gomito, punti a rombo.
27. **Scelta** [deciso]: Bosco, Notte e Gomitolo. Si scelgono in Impostazioni, Aspetto; ognuno cambia anche i colori e lo spessore dei tratti del segno. Notte è scuro, Bosco e Gomitolo sono chiari. Carta e Atlante sono scartati.
28. **Tasti** [deciso]: il testo sta sempre dentro il tasto, su una riga, con margini interni; dove c'è spazio icona e parola, dove manca (telefono, colonne strette) solo l'icona con l'etichetta per gli screen reader. Quando lo spazio non basta, i comandi meno usati si tolgono invece di andare a capo (per esempio la scala del tempo con l'albero a tutta altezza a sinistra).
29. **Grafico sul telefono** [deciso]: ruotando il telefono compare l'albero con i rami, a tutto schermo.

## H. Mock

30. **Canvas** "nodo - mock 0.3 albero in apertura": le tre tessere dello stile; sei schermate del computer in combinazioni diverse (albero in alto, storia a tutta altezza, albero a sinistra, impostazioni aperte, selezione multipla con storia chiusa, filtro Preferiti), divise fra i tre aspetti; tre telefoni e il telefono girato con il grafico. Titoli veri dell'11 dic 2026.
31. **Disegno dei rami** [proposto]: tronco, corsie e rami si disegnano con elementi HTML (linee e gomiti con l'angolo arrotondato), come nei mock; vale anche per la 0.3, così l'albero resta leggibile e cliccabile.
