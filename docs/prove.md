# scia - esito delle prove tecniche

Tre righe per prova: cosa funziona, cosa no, decisione. Si compila dopo i primi giri veri (istruzioni, sezione O).

## P1, Feed (3 giorni di giri veri)
- **Funziona**: 
- **Non funziona**: 
- **Decisione**: 

Dove guardare: `giro.json` (fonti riuscite e fallite), schermata Fonti dell'app, `fonti-stato.json`. Da verificare in particolare: ANSA cronaca ed economia, RSI, EFE, RTVE e la strada Google News (titolo senza testata, estratto assente, link via Google).

## P2, Motore (stessi 3 giorni)
- **Funziona**: 
- **Non funziona**: 
- **Decisione**: 

Foglio: Actions > prove > Run workflow, poi l'artefatto `fogli-di-controllo` > `foglio-P2-motore.csv`. Obiettivi: storie corrette almeno 90%, assegnazioni sicure corrette almeno 90%, incerte non oltre 15%.

Parametri tarati (`raccoglitore/parametri.json`):

| Parametro | Prima | Dopo |
|---|---|---|
| storie.soglia | 0,75 | |
| assegna.sotto_sicura | 0,70 | |
| assegna.sotto_incerta | 0,62 | |
| assegna.piu_filoni_min | 0,66 | |
| vivaio.coppia | 0,62 | |
| figli.soglia | 0,55 | |
| fusioni.soglia | 0,82 | |
| scarti.fuori_tema_min | 0,30 | |

## P3, Pubblicazione
- **Funziona**: 
- **Non funziona**: 
- **Decisione**: 

Da misurare: durata del giro (`giro.json`, `durata_s`; obiettivo sotto 4 minuti), ritardi del calendario (orari dei giri in Actions), peso dei file al giorno (`dati/giorni/`), comportamento di Pages con pubblicazioni ogni 15 minuti, minuti di Actions consumati.

## P4, Traduzione
- **Funziona**: 
- **Non funziona**: 
- **Decisione**: 

Foglio: `foglio-P4-traduzione.csv` (fino a 100 titoli per EN, FR, ES, DE), voto da 1 a 3. Per il francese il modello è `opus-tatoeba-fr-it` perché `opus-mt-fr-it` non esiste.
