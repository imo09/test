# scia - istruzioni della versione 0.2

Stato al 27 nov 2026. Progetto della 0.2 nato dalle richieste di Simo dopo una giornata d'uso della 0.1 e dall'analisi della sua copia di sicurezza. La specifica `docs/scia-istruzioni.md` v0.5 resta valida dove questo file non dice altro; a fine 0.2 chi realizza riporta le modifiche della sezione E nella specifica, che diventa v0.6.

Lettori: chi realizza (tutto il documento) e Simo (sezioni A, B, J, L).

Legenda: **[deciso]** chiesto da Simo. **[proposto]** scelta di questo documento: si realizza così finché Simo non la cambia. **[da verificare]** da controllare con una prova o sulla fonte ufficiale prima di fissarlo nel codice. **[aperto]** aspetta una risposta di Simo (sezione L).

Materiali:
- `docs/scia-0.2-analisi-copia.md`: numeri, esempi e cause, citati qui come "analisi, punto N";
- `docs/mock-0.2/scia-0.2-mock.html`: mock cliccabile, computer e telefono, con le storie vere di Esteri dalla copia (anche come artifact: https://claude.ai/artifact/Wz6s4neV5svW8operUyd5F);
- `docs/mock-0.2/scia-marchio-varianti.html`: cinque varianti di nome e segno (artifact: https://claude.ai/artifact/3qwoEaezyGYa48azqBwrci);
- la copia `scia-copia-2026-11-27.json`, da cui nasce l'insieme di prova (punto 96).

## A. Richieste di Simo e dove sono trattate

1. **Linee del tempo come nel mock** [deciso]: nella 0.1 le corsie compaiono solo nei sotto-filoni con figli, che con i dati veri quasi non esistono. Diventano l'albero degli eventi, sempre visibile (punti 52-60).
2. **Nome e marchio** [deciso]: cinque varianti in un file a parte; la scelta è il punto aperto 120.
3. **Tradurre anche il francese** [deciso]: punto 79.
4. **Nomi dei filoni senza senso e doppioni dello stesso fatto** [deciso]: nuovi nomi (punti 37-41) e raggruppamento per eventi anche fra filoni diversi (punti 26-36).
5. **Togliere gli stati** [deciso]: niente In corso, Fermo, Concluso (punti 42-44 e 64).
6. **Pannelli laterali ridimensionabili** [deciso]: punto 65.
7. **Linea del tempo fissa per categoria, ogni ramo un filone** [deciso]: è l'albero degli eventi (punti 52-60).
8. **Correggere la finestra delle parole del filone** [deciso]: punto 77.
9. **Spostare filoni trascinandoli o selezionandone più di uno; segna come letto e segna tutti come letti** [deciso]: punti 66-74.
10. **Percorso ripetuto due volte in alto** [deciso]: punto 75.
11. **Africa con dentro l'Albania, incoerenze nella copia** [deciso]: analisi completa nel file dedicato; rimedi ai punti 14-25.

## B. Cosa cambia, in breve

12. **Raccoglitore**: entra solo ciò che è notizia (niente sport, programmi, titoli di servizio); ogni storia sa in che paese avviene; la politica estera va in Esteri; storie e sotto-filoni si formano con coseno più nomi propri in comune; i sotto-filoni nascono da gruppi, non da coppie, e si fondono anche fra categorie; i nomi seguono regole fisse (tema e luogo); niente più chiusura automatica.
13. **App**: albero degli eventi fisso in cima al centro; niente stati; pannelli ridimensionabili; selezione multipla, trascinamento e "segna come letto" nel navigatore; percorso una volta sola; nuova finestra delle parole; francese tradotto; nuovo marchio dopo la scelta.

## C. Raccoglitore

### C1. Ingresso pulito (analisi, punti 20-23)

14. **Esclusioni sul titolo** [proposto]: nuovo file `raccoglitore/esclusioni.json` con elenchi per lingua (IT, EN, FR, ES, DE), letti dopo la normalizzazione e prima dei vettori:
    - (a) `sport`: nomi di discipline, competizioni e squadre (calcio, Serie A, Champions, Europa League, Liga, Nations League, Eurocopa, tennis, Davis, Atp, basket, baloncesto, pallamano, balonmano, waterpolo, Formula 1, MotoGP, Real Madrid, Barça, Juventus e simili);
    - (b) `programmi`: schemi di programmi e servizi ("en directo", "dal vivo", "Ver ahora", "Visualizza ora", "Episodio", "Temporada", "(3./5)", "Telecanarias", "RNE", "Radio 5", "L'informatiu", "Notiziario", "Radiogiornale", "#AccadeOggi", "bollettino", "News compatto", "El tiempo", "Meteo", "BonoLoto", "Lotería");
    - (c) `seri`: parole che salvano una notizia sportiva perché è cronaca o esteri (scontri, violenza, arresti, morto, morti, ambasciata, governo, razzismo, saluto nazista);
    - (d) una notizia è scartata se il titolo contiene una voce di (a) e nessuna di (c), oppure una voce di (b), oppure ha meno di `scarti.parole_min` parole (5).
15. **Prefissi e suffissi** [proposto]: si tolgono prima di tutto "EXCLUSIVE:", "ESCLUSIVO:", "FACTBOX", "ANALYSIS", "Watch:", "Video:", ">ANSA-BOX/", "ANSA Newsroom |" e le emoji; i suffissi della testata stanno per fonte in `fonti.json` (`suffissi`: per EFE " - EFE", " - Agencia EFE"), perché il taglio automatico della 0.1 lascia " - EFE" in 74 titoli su 79. "Watch:" e "Video:" segnano un video: la notizia si scarta (`programmi`).
16. **Google News** [da verificare in P1]: per RTVE ed EFE la ricerca si limita alle sezioni di notizie con il percorso nella query (`site:rtve.es/noticias`, e per EFE l'esclusione delle sezioni sportive se la query lo permette); per RSI si cerca prima un feed ufficiale delle notizie. Se la query con percorso non funziona, restano i filtri del punto 14.
17. **Registro** [proposto]: `giro.json` conta gli scarti per motivo (`sport`, `programmi`, `corti`, `percorso`, `fuori_tema`) e ne tiene 10 esempi per motivo, per tarare gli elenchi.

### C2. Luoghi (analisi, punti 24-26)

18. **Elenco completo dei paesi** [proposto]: nuovo file `raccoglitore/luoghi.json` che sostituisce la chiave `aree` di `albero-base.json`. Per ogni paese: codice (ISO a due lettere), area (europa, americhe, medio-oriente, africa, asia), nome italiano con la preposizione ("in Spagna", "negli Stati Uniti", "nel Regno Unito", "a Cuba"), nomi in EN FR ES DE, aggettivi e abitanti (albanese, albanesi, albanais, albanés), capitale e città principali, eventuale `ambiguo`.
19. **Fonte dell'elenco** [da verificare]: si genera una volta dai dati CLDR di Unicode (nomi dei territori nelle 5 lingue) più le regioni ONU per le aree; il file generato si mette nel repository, non si scarica durante il giro. Controllare licenza e formato prima di usarli; preposizioni e aggettivi italiani si completano a mano.
20. **Parole ambigue** [proposto]: le voci con `ambiguo: true` (Mali, Turkey, Georgia, Jordan, Chad, Niger come parola inglese, Leone) valgono solo con l'iniziale maiuscola e non a inizio titolo; tutte le altre si cercano come parola intera.
21. **Italia e Unione europea** [proposto]: nello stesso file, un gruppo `italia` (regioni, capoluoghi, Palazzo Chigi, Quirinale, Viminale, Montecitorio, Palazzo Madama, nomi dei partiti italiani) e un gruppo `ue` (Commissione europea, Parlamento europeo, Consiglio Ue, Bce, Bruxelles, Strasburgo, eurodeputati).
22. **Dove avviene una storia** [proposto]: campo `dove` = luogo più citato fra titoli ed estratti, originali e tradotti, di tutte le notizie della storia; a parità vince quello del titolo. Valori: un codice paese, `it`, `ue` oppure vuoto.

### C3. Categoria e filone (analisi, punti 27-30)

23. **Regola del paese** [proposto]: Politica, Cronaca e Giustizia raccontano l'Italia. Se il prototipo indica una di queste tre ma `dove` è un paese estero, la storia va in Esteri, nel filone dell'area del paese (Difesa e conflitti se fra i filoni di Esteri il più vicino è Difesa). Se `dove` è `ue` e la categoria è Politica, va in Politica › Unione europea. Economia, Ambiente e clima, Salute, Scienza e tecnologia, Società e diritti restano per tema, ovunque avvenga.
24. **Sezioni dei feed con il paese** [proposto]: in `fonti.json` ogni feed può avere `paese`; la sezione politics della BBC ha `paese: gb`, quindi indica Esteri e non Politica. Le fonti estere senza paese contano come paese della fonte.
25. **Soglie minime** [da verificare in P2]: `scarti.fuori_tema_min` sale da 0,30 a 0,36; nuovo `assegna.filone_min_storia` (0,40): sotto, la storia resta nella categoria come storia sciolta del filone più vicino, senza passare dal vivaio e senza far nascere sotto-filoni. Ogni storia salva il punteggio del filone (`cf`), anche nel vivaio, così la prossima copia permette di tarare. Prototipi più forti: in `albero-base.json` ogni filone riceve `esempi`, 5-10 titoli tipici scritti a mano, che entrano nella media del prototipo.

### C4. Storie (analisi, punti 6-9)

26. **Punteggio combinato** [proposto]: somiglianza fra una notizia e una storia = coseno + `nomi.bonus` (0,12) per ogni nome raro in comune, al massimo 2, meno `nomi.malus` (0,10) se non ce n'è nessuno. Soglia e finestra restano 0,75 e 36 ore, applicate al punteggio combinato.
27. **Nomi rari** [proposto]: si estraggono da titoli ed estratti, originali e tradotti: parole maiuscole non a inizio frase, sigle, numeri con la loro unità ("7,5 miliardi", "33 arresti"), luoghi di `luoghi.json` ricondotti al codice (Spain, España e Spagna sono lo stesso nome). Raro vuol dire presente in meno del 3% delle storie degli ultimi 7 giorni (`nomi.quota_rari`). Un elenco `nomi.comuni` (Ue, Italia, Usa, governo, Europa, Papa) non dà mai bonus.
28. **Quale vettore** [da verificare in P2]: sull'insieme di prova (punto 96) si confrontano tre varianti e si tiene la migliore: (a) vettore di "titolo. estratto" in originale, come ora; (b) vettore della traduzione italiana; (c) un modello multilingue più grande, scelto dopo aver verificato nome, peso e tempi su Actions.

### C5. Sotto-filoni: nascita, ingresso, fusioni (analisi, punti 10-17)

29. **Nascita da gruppi** [proposto]: a ogni giro si raggruppano insieme tutte le storie del vivaio degli ultimi 7 giorni, con collegamento medio sul punteggio combinato e soglia `vivaio.gruppo` (0,62); nasce un sotto-filone per ogni gruppo di almeno 2 storie in cui un nome raro è condiviso da almeno metà delle storie, oppure per una storia sola con almeno 3 fonti. Sparisce l'accoppiamento con la prima storia sopra soglia.
30. **Prima prova i sotto-filoni esistenti** [proposto]: prima della nascita, ogni storia del vivaio prova i sotto-filoni attivi con lo stesso punteggio combinato, scegliendo il migliore.
31. **Genitore** [proposto]: il filone più frequente fra le storie del gruppo; a parità quello con il punteggio di filone più alto.
32. **Ingresso di una storia** [proposto]: punteggio = coseno con il centro + bonus e malus del punto 26 calcolati sui nomi del sotto-filone; soglie invariate (sicura 0,70, incerta 0,62).
33. **Fiducia onesta** [proposto]: la fiducia salvata in `s[].c` si calcola sul centro senza la storia stessa; con 2 storie non vale più 0,90 per costruzione (analisi, punto 11).
34. **Fusioni ovunque** [proposto]: due sotto-filoni attivi negli ultimi 14 giorni si fondono se il punteggio combinato fra i centri è almeno `fusioni.soglia` (da 0,82 a 0,70) e hanno almeno 2 nomi rari in comune fra i loro 10 più frequenti, anche se stanno in filoni o categorie diverse. Resta il sotto-filone con più storie; l'altro diventa alias, come ora. Il genitore del risultato è quello del sotto-filone che resta.
35. **Traccia della fusione** [proposto]: il nodo che resta riceve `fuso_da: [{id, nome, n}]`; l'app mostra "Unito in automatico da" con i vecchi nomi e il pulsante Separa (punto 62).
36. **Più filoni e figli** [proposto]: regole invariate (fino a 3 sotto-filoni per storia, figli la domenica), con il punteggio combinato al posto del coseno.

### C6. Nomi e parole del filone (analisi, punti 18-19)

37. **Temi** [proposto]: nuovo file `raccoglitore/temi.json`, circa 120 temi con la forma italiana usata nei nomi e le parole che li indicano nelle 5 lingue: elezioni (voto, election, élection, elecciones, Wahl), attacco (attentato, raid, attack, attaque, ataque, Angriff, drone strike), bilancio (budget, presupuesto, Haushalt), naufragio, tempesta, maltempo, terremoto, incendio, processo, inchiesta, sciopero, sbarchi, vertice, nomina, dazi, manovra, riforma, omicidio, femminicidio e simili.
38. **Regole del nome** [proposto], nell'ordine, sulla forma italiana dei titoli:
    - (a) tema e luogo, se un tema e un luogo compaiono ciascuno in almeno metà delle storie: "Elezioni in Spagna", "Attacco in Kuwait", "Naufragio a Ibiza", "Tempesta negli Stati Uniti";
    - (b) tema e sigla o persona ricorrente: "Bilancio Ue", "Inchiesta De Gennaro";
    - (c) nome proprio presente in almeno metà delle storie, da solo o con un secondo nome: "Emanuela Orlandi", "Bce, de Cos", "Gaza";
    - (d) inizio del titolo più vicino al centro, fino alla prima virgola, ai due punti o alle virgolette, se ha da 2 a 7 parole: "Studente morto alla Sapienza", "Ex Ilva";
    - (e) altrimenti il titolo più vicino al centro tagliato a 7 parole.
39. **Cosa non entra mai in un nome** [proposto]: verbi (si usano solo temi e nomi propri, tranne nelle regole d ed e, che sono pezzi di un titolo vero), articoli e preposizioni attaccati con l'apostrofo ("dell'iran" diventa "Iran"), parole di `esclusioni.json`. La forma di un nome proprio è la più frequente con l'iniziale maiuscola. Lunghezza massima `nomi.max_caratteri` (40).
40. **Quando si fissa** [proposto]: il nome si fissa dopo 3 storie come ora, ma si ricalcola dopo una fusione; la rinomina dell'utente vince sempre.
41. **Parole del filone** [proposto]: i nomi rari ricorrenti e i temi trovati, al massimo 6, mai verbi. Per Kuwait: Kuwait, Iran, Tajani, attacco, italiani.

### C7. Stati (analisi, punti 31-32)

42. **Niente chiusura automatica** [proposto, punto aperto 122]: si tolgono `_chiusura`, la riapertura, `parole-chiusura.json`, il parametro `chiusura.min_fonti` e i relativi test. Le parole di chiusura sbagliano facilmente: "hanno condannato l'attacco" ha chiuso l'attacco in Kuwait il giorno stesso.
43. **Archiviazione** [proposto]: resta (nodi senza storie da 365 giorni); `stato` vale solo `attivo` o `archiviato`.
44. **Formati** [proposto]: spariscono `chiuso_il`, `riaperto_il`, `ch` (nodo e storia) e i valori `in_corso`, `fermo`, `concluso`.

### C8. Traduzione

45. **Francese** [da verificare in P4]: oggi `opus-tatoeba-fr-it`, allenato su frasi brevi. Si confronta con il passaggio francese, inglese, italiano (`opus-mt-fr-en` più `opus-mt-en-it`) su 100 titoli; resta il migliore per voto medio. Stesso confronto, se possibile, per DE ed ES.
46. **Errori da raccogliere** [proposto]: il foglio P4 aggiunge una colonna "errore grave" (senso rovesciato o inventato, come "drone strike" tradotto "sciopero dei droni").

### C9. Formati e parametri

47. **Storia** [proposto]: `{id, t, tl, n, nf, p, u, v, s:[{id, c, m}], cf, dove}`; `ch` sparisce.
48. **Nodo** [proposto]: `{id, tipo, nome, gen, nato, alias, parole, ns, ultima, stato, fuso_da}`; spariscono `chiuso_il`, `riaperto_il`, `ch`.
49. **Indice** [proposto]: `v` passa a 2. L'app 0.2 legge anche i dati della 0.1 (ignora i campi tolti); l'app 0.1 non serve più a nessuno, quindi non si mantiene la compatibilità all'indietro.
50. **Parametri nuovi** in `raccoglitore/parametri.json` (valori di partenza, da tarare in P2):

| Chiave | Valore | Uso |
|---|---|---|
| scarti.parole_min | 5 | titoli più corti scartati |
| scarti.fuori_tema_min | 0,36 | era 0,30 |
| assegna.filone_min_storia | 0,40 | sotto: storia sciolta |
| nomi.bonus | 0,12 | per nome raro in comune, al massimo 2 |
| nomi.bonus_max | 2 | |
| nomi.malus | 0,10 | nessun nome in comune |
| nomi.quota_rari | 0,03 | raro sotto il 3% delle storie di 7 giorni |
| nomi.comuni | elenco | nomi che non danno bonus |
| nomi.max_caratteri | 40 | lunghezza massima del nome |
| vivaio.gruppo | 0,62 | soglia del raggruppamento del vivaio |
| fusioni.soglia | 0,70 | era 0,82 |
| fusioni.nomi_min | 2 | nomi rari in comune per fondere |
| fusioni.giorni | 14 | attività recente richiesta |
| app.larghezze | nav 220-480 (290), det 280-640 (360) | pannelli, punto 65 |
| app.albero_scale | adatta, giorni 4, settimane 28, mesi 182, anni 730 | giorni coperti da ogni scala |

51. **Parametri tolti**: `chiusura.min_fonti`, `vivaio.coppia` (sostituito da `vivaio.gruppo`), `app.fermo_*` (punto 64).

## D. App

### D1. Albero degli eventi (richieste 1 e 7)

52. **Dove sta** [deciso]: sul computer in cima alla colonna centrale, fisso mentre scorre ciò che c'è sotto; una sola categoria alla volta, quella della pagina aperta. Resta fermo, con la sua posizione nel tempo, finché ci si muove dentro la stessa categoria; cambia quando si apre un filone di un'altra categoria. Altezza massima il 40% della finestra, con scorrimento interno; "Riduci" chiude tutti i filoni a una riga ciascuno.
53. **Com'è fatto** [proposto]: a sinistra una colonna di etichette (categoria, filoni con freccia per aprire e chiudere, sotto-filoni con il numero di storie); a destra il disegno. Il tronco in alto ha il colore della categoria; da una linea verticale partono le corsie dei filoni (acciaio chiaro); ogni sotto-filone è un ramo che si stacca dalla corsia del suo filone nel giorno della prima storia e prosegue fino all'ultima; i figli si staccano dal ramo del genitore. Pallini verderame per le storie, più grandi con più fonti; le storie sciolte stanno sulla corsia del filone. Linea tratteggiata ottone per oggi. Sotto, l'asse con l'anno sempre scritto e le tacche della scala.
54. **Scelta e selezione** [proposto]: il sotto-filone aperto ha il ramo spesso nel colore della categoria, gli altri si attenuano; la storia scelta ha un anello. Clic su un ramo o su un'etichetta apre il sotto-filone; clic su un pallino apre la storia nel dettaglio; passando sopra un pallino compaiono data, ora, fonti e titolo.
55. **Scala e movimento** [proposto]: Adatta (predefinita: dalla prima storia della categoria a oggi), Giorni, Settimane, Mesi, Anni; frecce avanti e indietro di mezza finestra; Oggi riporta la fine a oggi; si trascina il disegno per spostarsi nel tempo; con il disegno a fuoco, frecce sinistra e destra spostano, più e meno cambiano scala. La scala scelta resta salvata (impostazione esistente `scala`).
56. **Molte storie** [proposto]: si disegnano solo i pallini nella finestra visibile; se in una corsia due pallini distano meno di 6 px si uniscono in un pallino con il numero (`app.albero_unisci_px`).
57. **Accessibilità** [proposto]: il disegno è un SVG con i pallini raggiungibili da tastiera ed etichetta "26 nov 2026, 17:52: titolo, 2 fonti"; le etichette dei filoni sono pulsanti con `aria-expanded`; colori dai gettoni del tema, con contrasto di almeno 3:1 per linee e pallini.
58. **Cosa c'è sotto l'albero** [proposto]: per una categoria, l'elenco dei filoni con i loro sotto-filoni e l'ultimo titolo; per un filone, i sotto-filoni e le storie sciolte; per un sotto-filone, la sua scheda (punti 61-63). Le corsie dei sotto-filoni con figli della 0.1 spariscono: le sostituisce l'albero.
59. **Telefono** [proposto]: nella schermata della categoria l'albero sta in una scheda che scorre di lato e si apre già su oggi, con le etichette sopra le corsie; sotto, i sotto-filoni dal più recente. Nella schermata del sotto-filone, una linea del tempo del solo sotto-filone (e dei suoi figli), larga quanto lo schermo, prima delle storie.
60. **Legenda** [proposto]: il pulsante i dell'albero spiega pallino (una storia, più grande con più fonti), pallino vuoto (sta anche in altri filoni), contorno tratteggiato (messa qui in automatico, poco sicura), ramo (un sotto-filone che nasce dal suo filone). Spariscono pausa e spunta.

### D2. Scheda del sotto-filone

61. **Testa** [proposto]: nome, stella, Seguito, menu; sotto, solo numeri veri (storie, fonti, dal giorno della prima, ultima storia con giorno e ora). Sparisce la frase "In corso da...".
62. **Unito in automatico** [proposto, punto aperto 123]: se il nodo ha `fuso_da`, una riga grigia elenca i vecchi nomi e offre Separa. Separa è una scelta locale (`scelte.separati`): l'app rimette le storie dei vecchi nodi in sotto-filoni propri, con i loro nomi, e non riapplica più quella fusione.
63. **Corpo** [proposto]: "Aggiungi una nota" chiusa finché non serve; storie raggruppate per giorno, con ora, titolo, nomi delle fonti ed etichetta di traduzione; Elenco completo come ora; parole del filone in fondo.

### D3. Stati tolti (richiesta 5)

64. **Cosa sparisce** [deciso]: pillole In corso, Fermo, Concluso; pallini di stato nel navigatore, nei Seguiti e nelle righe; filtri In corso, Fermi, Conclusi (restano Tutti, Nuovi e stella); eventi "Concluso" e "Riaperto" in Oggi con il loro Annulla; "Annulla la chiusura" nel nodo; pulsante i "Quando diventa fermo"; impostazione "Quando è fermo"; "Aspetta fino al" nel menu; voci della legenda e capitolo 03 della Guida (diventa "Seguiti, preferiti e letti"). A destra delle righe resta la data dell'ultima storia (oggi, ieri, "25 nov"). In `30-motore.js` si tolgono fermo e stati dei genitori.

### D4. Pannelli ridimensionabili (richiesta 6)

65. **Divisori** [deciso]: fra navigatore e centro e fra centro e dettaglio, una linea sottile con un'area di presa di 8 px, che diventa ottone al passaggio. Trascinando cambia la larghezza; con il divisore a fuoco, frecce di 16 px (64 con Maiuscole), Inizio e Fine per minimo e massimo; doppio clic torna alla larghezza iniziale. Limiti da `app.larghezze`; il centro non scende sotto 480 px. Ruolo `separator` con `aria-valuenow`, `aria-valuemin`, `aria-valuemax`. Le larghezze restano nelle impostazioni (`larghezze: {nav, det}`) ed entrano nella copia. Sotto 1024 px il dettaglio resta un foglio laterale, ridimensionabile dal suo bordo sinistro.

### D5. Navigatore: selezione, trascinamento, letti (richiesta 9)

66. **Selezione** [deciso]: sul computer Ctrl o Cmd e clic aggiunge o toglie una riga, Maiuscole e clic seleziona un intervallo, il pulsante Seleziona mostra le caselle; sul telefono si tiene premuta una riga, poi si toccano le altre. Si selezionano filoni e sotto-filoni, non le categorie.
67. **Barra delle azioni** [proposto]: con almeno una riga scelta compare in fondo al navigatore (sul telefono al posto della barra delle sezioni): "N selezionati", Segna come letti, Sposta in, Unisci (solo sotto-filoni, almeno 2), Non seguire, chiudi.
68. **Trascinamento** [deciso]: si trascina una riga o tutta la selezione. Regole: un sotto-filone va su un filone (diventa suo) o su un altro sotto-filone (diventa figlio); un filone va su una categoria. Durante il trascinamento le righe che accettano hanno un bordo tratteggiato ottone, quella sotto il puntatore il fondo ottone; le altre non accettano. Dopo, un avviso "Spostato in Esteri › Europa" con Annulla. Sul telefono il trascinamento non c'è: si usa Sposta in.
69. **Dove finisce lo spostamento** [proposto]: nelle scelte esistenti (`spostaNodo` per gli spostamenti, `unioni` per Unisci). Le storie nuove del raccoglitore seguono il nodo spostato, perché il nodo resta lo stesso.
70. **Sposta in** [proposto]: finestra con l'elenco delle mete valide raggruppate per categoria; le non valide sono disattivate.
71. **Nuovo e letto** [deciso]: nuova scelta `visti: {id: data}`. Un sotto-filone è "nuovo" se è nato dopo il suo `visti` (o dopo il primo avvio) e mostra il numero di storie arrivate dopo il suo `visti`. Aprirlo lo segna letto; "Segna come letti" lo fa per la selezione e i discendenti; "Tutto letto" in testa ai Seguiti e l'azione sulla riga della categoria lo fanno per tutto. Le righe non lette sono in grassetto.
72. **Primo avvio** [proposto]: tutto ciò che c'è al primo avvio vale come già visto, così non compaiono decine di "nuovo" come nella 0.1.
73. **Oggi** [proposto]: mostra solo i sotto-filoni seguiti con storie non viste; in cima "Segna tutto come letto". Il numero accanto a Oggi conta i sotto-filoni non letti.
74. **Copia** [proposto]: `visti` entra nella copia; con Unisci vince la data più recente.

### D6. Altre correzioni

75. **Percorso una volta sola** [deciso]: sul computer resta nella testata, cliccabile, con il quadratino della categoria; sopra il titolo non si ripete. Sul telefono la testata ha Indietro, quindi il percorso resta sopra il titolo. Nel dettaglio della storia i filoni compaiono solo come chip di appartenenza.
76. **Ricerca** [proposto]: cerca anche nei luoghi (`dove`): "Kuwait" trova l'attacco anche se il nome cambia.
77. **Parole del filone** [deciso]: la finestra della 0.1 ha campo e pulsanti attaccati, perché il gap del foglio vale solo per i figli diretti e campo e pulsanti stanno dentro un `form`. Nuova finestra: titolo, una riga che spiega ("Le storie poco sicure che contengono una di queste parole restano qui", cioè ciò che fa davvero `30-motore.js`), parole come etichette con la x, campo "Aggiungi una parola" con Invio e pulsante Aggiungi, suggerimenti presi dai nomi rari del sotto-filone, piede separato da una linea con "Ripristina quelle automatiche", Annulla e Salva. Al massimo 8 parole (`app.parole_max`). Sul telefono è un foglio dal basso. In generale, ogni `form` dentro un foglio diventa colonna con gap di 16 px.
78. **Pulsante i delle parole** [proposto]: lo stesso testo della riga del punto 77, al posto di "Modificarle aiuta a riconoscere le storie giuste".
79. **Francese tradotto** [deciso]: le lingue in originale predefinite diventano IT, EN, ES; FR passa fra le tradotte, come DE. Chi ha ancora il predefinito della 0.1 (IT, EN, FR, ES) viene spostato una sola volta al nuovo; chi ha cambiato la scelta la tiene.
80. **Marchio** [aperto, punto 120]: dopo la scelta si aggiornano nome in testata, `<title>`, manifest, apertura animata, Guida e testo "by nautargo"; `app/marchio/segno.py` genera il nuovo segno e le icone; i tracciati vanno in `50-icone.js`. L'indirizzo diventa nome.nautargo.com; il repository può restare `scia` [aperto, punto 124].

## E. Modifiche da riportare nella specifica (v0.6)

81. **Sezione A**: punto 2 con il marchio scelto.
82. **Sezione C**: punto 25 tolto (stati); punto 26 aggiornato ("nuovo" e "letto"); nuovo termine "Albero degli eventi".
83. **Sezione E**: punto 36 con esclusioni sul titolo e Google News per sezione; nuovo passo "Luoghi" dopo la normalizzazione; punto 39 con il punteggio combinato; punto 40 con la regola del paese e le soglie minime; punti 41-43 con nascita da gruppi; punto 45 con fusioni ovunque; punto 46 con le regole del nome; punto 48 tolto; punto 52 con i parametri della sezione C9.
84. **Sezione F**: punti 57 e 58 con i formati dei punti 47-48; indice v2.
85. **Sezione G**: punto 63 con `visti`, `separati` e `larghezze`; punto 65 e 66 tolti; punto 67 senza "Aspetta fino al" e con selezione e trascinamento nel navigatore; punto 69 senza eventi di chiusura.
86. **Sezione H**: punti 75, 78, 79 e 84 con albero degli eventi, scheda del sotto-filone senza stato, percorso unico, pannelli ridimensionabili.
87. **Sezioni I e J**: punto 86 (d), (e), (f) aggiornati; punto 87 (c) "Seguiti, preferiti e letti"; punto 89 con IT, EN, ES in originale; punto 91 tolto.
88. **Sezioni L e M**: punto 98 con FR tradotto; punto 104 senza pausa e spunta.

## F. Mock

89. **Computer** (`scia-0.2-mock.html`, scheda Computer): testata con percorso unico; navigatore senza stati, con Seleziona, Tutto letto, barra delle azioni e trascinamento funzionanti; divisori funzionanti (anche da tastiera, larghezza salvata nel browser); albero degli eventi di Esteri con le storie vere della copia, scala, frecce, Oggi, Riduci, trascinamento nel tempo; scheda di "Attacco in Kuwait" con la riga "Unito in automatico da"; dettaglio con FR e DE tradotti; finestra delle parole funzionante.
90. **Telefono** (scheda Telefono): categoria con albero che scorre, sotto-filone con linea del tempo propria, Seguiti in selezione con barra delle azioni, foglio delle parole.
91. **Nomi e gruppi** (scheda omonima): le quattro regole del nome e la tabella "nella 0.1, nella 0.2" con i nomi presi dalle schermate di Simo.
92. **Differenze ammesse**: nel mock i nomi e i gruppi di Esteri sono quelli che le regole dovrebbero produrre, scritti a mano a partire dalla prova del punto 17 dell'analisi; il raccoglitore vero può dare risultati diversi e la prova del punto 96 dice quanto. Politica, Economia, Giustizia e Cronaca hanno pallini di esempio senza titoli. Il marchio in testata è un segnaposto.
93. **Varianti del marchio** (`scia-marchio-varianti.html`): (a) trama, (b) nodo, (c) delta, (d) portolano, (e) orma, ognuna con segno in chiaro e scuro, scritta, icona, 32 e 16 px, testata, idea, pro e contro, e un confronto finale.

## G. Prove e test

94. **Raccoglitore, test nuovi** [proposto]: esclusioni (i titoli citati nell'analisi ai punti 21-22 scartati, "Marsiglia, violenza allo stadio diventa caso diplomatico" tenuto); suffissi ("- EFE" tolto anche nella traduzione); luoghi ambigui ("i mali della scuola" non è il Mali, "Thanksgiving turkeys" non è la Turchia); regola del paese (elezioni spagnole in Esteri › Europa, albanesi in Europa, Haiti in Americhe); punteggio combinato; nascita da gruppi (San Siro e Colombia non nascono insieme); fusioni fra categorie (i 5 pezzi dell'attacco in Kuwait in un solo sotto-filone); nomi ("Elezioni in Spagna", "Attacco in Kuwait", "Bilancio Ue"; mai "dell'iran" né verbi); niente chiusura.
95. **Feed finti** [proposto]: `notizie.json` riceve le voci che servono ai test del punto 94 (sport via Google News, programmi RTVE, stesso fatto in Esteri e Cronaca, politica spagnola), poi si rigenerano i feed con `genera.py` e i dati di `app/test/dati` con `simula.py`.
96. **Insieme di prova dalla copia** [proposto]: `raccoglitore/test/copia-2026-11-27/` con le sole storie e notizie della copia (niente scelte né impostazioni, regola 5 di CLAUDE.md) e `attesi.json` con i gruppi giusti (Kuwait, elezioni in Spagna, bilancio Ue, De Gennaro, El Hierro, de Cos alla Bce, Med Emre, tempesta negli Stati Uniti) e le coppie da non unire (le 15 coppie sbagliate dell'analisi). Un test fa girare il motore su questi dati con il vettore di ogni storia usato per le sue notizie, senza modelli, e controlla: ogni gruppo giusto per almeno l'80% in un solo sotto-filone, nessuna coppia vietata insieme, nessun nome con verbi dell'elenco di prova. Serve anche per scegliere il vettore del punto 28.
97. **App, test nuovi** [proposto]: divisori (tastiera, limiti, memoria); selezione (Ctrl, Maiuscole, modo Seleziona); regole del trascinamento; `visti` e primo avvio senza "nuovo"; percorso presente una sola volta sul computer; nessuna pillola di stato; albero (righe, numero di pallini, scala, spostamento, ricostruzione al cambio di categoria); lingue predefinite e spostamento una tantum; finestra delle parole (aggiungi, togli, massimo 8, ripristina).
98. **Verifica finale**: test verdi, Chromium a 360, 390 e 1440 px in chiaro e scuro, console pulita, contrasti di almeno 4,5:1 per il testo e 3:1 per linee e pallini dell'albero.
99. **Prova P2 bis** [proposto]: dopo 3 giorni di giri veri con la 0.2, Simo legge di nuovo i sotto-filoni nati. Obiettivi: sotto-filoni sbagliati o non notizie non oltre il 10% (nella copia erano circa il 38%), doppioni dello stesso fatto non oltre il 10% (erano circa il 22%), storie con almeno 2 fonti almeno il 20% (erano il 2,90%).

## H. Ordine di lavoro

100. **Una sessione, in quest'ordine** [proposto, punto aperto 125]:
    - (a) insieme di prova del punto 96 e test del punto 94, che all'inizio falliscono;
    - (b) ingresso pulito (C1);
    - (c) luoghi, categorie e filoni (C2, C3);
    - (d) storie, nascita, fusioni (C4, C5);
    - (e) nomi e parole (C6);
    - (f) stati tolti, formati e parametri (C7, C9), feed finti e simulazione;
    - (g) app: stati tolti, percorso unico, lingue, finestra delle parole (D3, D6);
    - (h) navigatore: letti, selezione, trascinamento (D5);
    - (i) divisori (D4);
    - (j) albero degli eventi e scheda del sotto-filone, computer e telefono (D1, D2);
    - (k) marchio, se scelto (punto 80);
    - (l) verifica finale, specifica v0.6, handoff 0.2.
101. **Riserva**: se la sessione si allunga, dopo (f) si consegna il raccoglitore funzionante e lo si dice; l'app si fa in una seconda sessione con lo stesso file.
102. **Traduzione e vettore**: i confronti dei punti 28 e 45 richiedono i modelli veri, quindi si preparano come comando nel workflow `prove` (come i fogli P2 e P4) e si decidono dopo il primo giro.

## I. Fatto quando (0.2)

103. **Test**: tutti verdi, compresi i nuovi dei punti 94-97.
104. **Insieme di prova**: Kuwait in un solo sotto-filone con 5 storie, elezioni in Spagna in non più di 2, bilancio Ue in uno; nessuna delle 15 coppie sbagliate insieme; nessun nome con apostrofo minuscolo o con un verbo dell'elenco di prova.
105. **App**: con i dati della simulazione, sul computer l'albero degli eventi è visibile in ogni pagina di una categoria e segue la selezione; i pannelli si allargano e restano; si spostano due sotto-filoni insieme trascinandoli e si annulla; "Tutto letto" toglie ogni "nuovo"; nessuno stato visibile; il percorso compare una volta; FR tradotto con il predefinito.
106. **Aspetto**: chiaro e scuro, 360, 390 e 1440 px, senza contrasti sotto soglia, console pulita.

## J. Cosa fa Simo

107. **Marchio**: apri le varianti e scegli una lettera (punto aperto 120).
108. **Punti aperti**: rispondi con numero e lettera ai punti 121-125; senza risposta valgono quelli segnati [proposto].
109. **Sessione**: apri una sessione su questo repository e incolla il prompt del punto 110. Allega di nuovo `scia-copia-2026-11-27.json`, perché non è nel repository.
110. **Prompt**:

```
Leggi CLAUDE.md, docs/scia-istruzioni.md, docs/handoff-0.1.md,
docs/scia-0.2-istruzioni.md e docs/scia-0.2-analisi-copia.md,
poi apri i mock in docs/mock-0.2/.
Realizza la 0.2 seguendo l'ordine del punto 100 delle istruzioni 0.2,
con le mie risposte ai punti aperti: [scrivi qui, per esempio 120 b, 121 a].
La copia allegata serve per l'insieme di prova del punto 96.
Procedi senza altre domande, spiega le scelte nell'handoff 0.2,
aggiorna la specifica a v0.6 e dimmi per passi numerati cosa devo fare.
```

111. **Dopo la sessione**: pubblica come per la 0.1, lascia girare 3 giorni, esporta una copia nuova e compila la prova P2 bis (punto 99).

## K. Note

112. **Vocabolario**: nell'interfaccia restano categoria, filone, sotto-filone, storia, notizia. "Albero degli eventi" è il nome della vista, non un nuovo livello. Nel mock compare "evento" solo nei nomi interni del codice.
113. **Dati personali**: la copia contiene scelte e impostazioni di Simo; nel repository entrano solo storie e notizie, che sono dati delle testate.
114. **Limiti di questa analisi**: la copia copre 3 giorni e non contiene l'albero; i giudizi segnati [lettura] nell'analisi sono approssimati; nessun modello vero è stato fatto girare, le somiglianze vengono dai vettori salvati nella copia.
115. **Ricostruzione del vivaio**: con la regola del punto 29 il primo giro della 0.2 sui dati della 0.1 può riordinare molte storie. Si accetta: le scelte dell'utente puntano a id che restano come alias.
116. **Peso dell'albero**: con 300-500 storie al giorno una categoria può avere migliaia di pallini in Mesi o Anni; il punto 56 li unisce. Va misurato sul telefono vero.
117. **Marchi registrati**: nessuna verifica fatta; prima di scegliere, controllo su UIBM ed EUIPO [da verificare].
118. **Google News**: la query con percorso del punto 16 non è garantita; se non funziona, i filtri del punto 14 restano l'unica difesa.
119. **Ticino**: RSI porta molte notizie locali svizzere (aggregazioni di comuni, vescovo di Lugano) che oggi finiscono in Politica e Cronaca; punto aperto 121.

## L. Punti aperti

120. **Nome e marchio**: (a) trama; (b) nodo; (c) delta; (d) portolano; (e) orma; (f) tenere scia e rifare solo il segno. Senza risposta il marchio resta com'è e il punto 80 si salta.
121. **Notizie locali svizzere di RSI**: (a) in Esteri › Europa [proposto]; (b) scartate; (c) come ora, in Politica e Cronaca.
122. **Stati**: (a) tolti anche dal raccoglitore, senza chiusura automatica [proposto]; (b) tolti solo dall'interfaccia, il raccoglitore continua a calcolarli.
123. **Separa dopo una fusione**: (a) Separa solo sul dispositivo [proposto]; (b) niente Separa, si corregge con Sposta.
124. **Repository**: (a) resta `scia` anche con un nome nuovo [proposto]; (b) si rinomina con il nome scelto.
125. **Sessioni**: (a) una sessione con la riserva del punto 101 [proposto]; (b) due sessioni, raccoglitore e app.

## M. Decisioni di Simo (3 dic 2026)

Queste decisioni vincono sui punti citati.

126. **Marchio** [deciso, punto 120 b]: nodo. Nessun tratto si sovrappone a un altro: la linea che arriva al cerchio si ferma prima del cerchio, i rami partono fuori dal cerchio, i pallini non toccano le linee.
127. **Mondo al posto di Esteri** [deciso, punto 121 sostituito]: "Esteri" è fuorviante, perché scia non guarda le notizie dal punto di vista di un paese. La categoria diventa **Mondo**: relazioni fra paesi, guerre, diplomazia, organizzazioni internazionali e notizie dai paesi che non trovano posto in un'altra categoria.
128. **Ogni categoria vale per tutti i paesi** [deciso, sostituisce il punto 23]: una notizia locale di cronaca va in Cronaca, una di politica in Politica, qualunque sia il paese (anche le notizie del Ticino di RSI). I filoni fissi di Politica, Cronaca e Giustizia (Italia, Regioni e comuni, Inchieste...) valgono per le storie italiane; le storie di un altro paese vanno nel filone di quel paese dentro la stessa categoria (Politica › Spagna, Cronaca › Svizzera).
129. **Filoni per paese o per tema** [deciso]: filoni e sotto-filoni raggruppano le storie di un paese o di un tema secondo i nomi prevalenti. In Mondo i filoni fissi diventano temi (Guerra in Ucraina, Medio Oriente, Organizzazioni internazionali, Difesa e conflitti); gli altri filoni nascono da soli per paese. Un filone di paese nasce quando in 14 giorni almeno 3 storie della stessa categoria avvengono in quel paese (`filoni.paese_min`, `filoni.paese_giorni`); fino ad allora le storie stanno in "Altri paesi" della categoria e poi passano nel filone nuovo.
130. **Stati** [deciso, punto 122 a]: tolti anche dal raccoglitore.
131. **Sessione** [deciso, punto 125 a]: tutto in una sessione, con commit, pull request e merge su `main` nel repository `imo09/test`.
132. **Punti 123 e 124**: valgono le scelte proposte (Separa solo sul dispositivo; repository con il nome attuale).
