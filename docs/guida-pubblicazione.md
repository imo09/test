# scia - guida alla pubblicazione (0.1)

Per Simo, a passi. Tempo: circa 30 minuti, più l'attesa del primo giro.

## A. Caricare il repository

1. **Scarica ed estrai** `scia-0.1-sorgente.zip`: ottieni la cartella `scia` con dentro `app`, `raccoglitore`, `docs`, `CLAUDE.md` e due elementi nascosti, `.github` e `.gitignore`.
2. **Mostra i file nascosti**: sul Mac, nel Finder, premi Cmd + Maiusc + punto; su Windows, Esplora file > Visualizza > Mostra > Elementi nascosti. Senza `.github` i giri non partono.
3. **Carica con GitHub Desktop** (consigliato, porta anche i file nascosti):
    - (a) File > Clone repository > `imo09/scia` e scegli una cartella;
    - (b) copia dentro quella cartella tutto il contenuto di `scia` estratto, file nascosti compresi;
    - (c) in GitHub Desktop scrivi "scia 0.1" nel riquadro Summary, poi Commit to main e Push origin.
4. **In alternativa dal sito**: su https://github.com/imo09/scia > Add file > Upload files, trascina tutte le cartelle e i file; poi controlla che esista `.github/workflows/giro.yml`. Se manca, Add file > Create new file, scrivi come nome `.github/workflows/giro.yml`, incolla il contenuto del file e salva; ripeti per `prove.yml`.

## B. Permessi e Pages

5. **Permessi dei workflow**: Settings > Actions > General > Workflow permissions > Read and write permissions > Save. Serve per scrivere il ramo `dati`.
6. **Pages**: Settings > Pages > Build and deployment > Source: GitHub Actions.

## C. Dominio su Aruba

7. **Record DNS**: nel pannello Aruba del dominio nautargo.com > Gestione DNS > aggiungi un record CNAME con nome `scia` e valore `imo09.github.io` [da verificare i nomi delle voci di Aruba].
8. **Dominio su GitHub**: Settings > Pages > Custom domain: `scia.nautargo.com` > Save. Quando il controllo diventa verde, spunta Enforce HTTPS (può servire fino a un'ora).

## D. Primo giro

9. **Avvio a mano**: Actions > giro > Run workflow > Run workflow. Il primo giro dura di più (scarica i modelli, circa 10 minuti); i successivi partono da soli ogni 15 minuti.
10. **Se diventa rosso**: apri il giro, poi il passaggio con la croce, e mandami il testo dell'errore. Una fonte che non risponde non fa diventare rosso il giro: compare in Fonti.
11. **Dove leggere il registro**: https://scia.nautargo.com/dati/giro.json (prima del dominio: https://imo09.github.io/scia/dati/giro.json). Guarda `fonti` (riuscite e fallite), `notizie` (lette, nuove, scartate), `storie`, `sotto` (nati, conclusi, riaperti) e `durata_s`.
12. **Apri l'app**: https://scia.nautargo.com sul telefono; dal menu del browser scegli Aggiungi alla schermata Home per installarla.

## E. Prove dopo 3 giorni

13. **Prepara i fogli**: Actions > prove > Run workflow > Run workflow. A fine giro, in fondo alla pagina, scarica l'artefatto `fogli-di-controllo` (uno zip con due CSV e una copia di `giro.json`).
14. **Foglio P2** (`foglio-P2-motore.csv`): si apre in Excel con colonne già separate. Le righe "storia" chiedono se le notizie elencate raccontano lo stesso fatto; le righe "assegnazione" se la storia sta bene in quel sotto-filone. Metti una x in giusto, sbagliato o dubbio; una nota se serve.
15. **Foglio P4** (`foglio-P4-traduzione.csv`): per ogni titolo dai un voto nella colonna voto: 1 sbagliato, 2 si capisce, 3 buono.
16. **Rimandami i due fogli** in una chat del progetto: taro le soglie e compiliamo `docs/prove.md`.
