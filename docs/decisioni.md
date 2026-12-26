# Decisioni

Una decisione cambiata non si cancella: si segna «superata da V-xx». **Provvisoria** vuol dire scelta da Claude per poter partire, da confermare.

| N. | Data | Decisione | Motivo | Stato |
|---|---|---|---|---|
| V-01 | 2026-12-26 | REV e Text Integrity diventano una sola app, in questa repo | Richiesta della proprietaria del progetto | Attiva |
| V-02 | 2026-12-26 | I due motori si copiano identici, con commit e impronta in `motori/provenienza.json` | Restano provati nelle loro repo; qui non nascono versioni diverse | Provvisoria |
| V-03 | 2026-12-26 | Sito statico senza server; Text Integrity gira in Python dentro il browser (Pyodide) | Nessun testo da ricevere e conservare, costo zero, nessuna riscrittura. Prezzo: circa 13 MB da scaricare al primo confronto | Provvisoria |
| V-04 | 2026-12-26 | Nessun voto unico. Tre livelli, prova obbligatoria, decisione di una persona | Un voto nasconderebbe gli errori gravi | Provvisoria |
| V-05 | 2026-12-26 | La ricerca delle fonti online parte solo se si spunta la casella | Le voci della bibliografia vanno a servizi esterni | Provvisoria |
| V-06 | 2026-12-26 | Si usa la stessa chiave Google Libri di REV | È già pubblica, vale solo da `pietrofabbri.github.io` e per i soli libri. I due siti dividono lo stesso limite di richieste | Provvisoria |
| V-07 | 2026-12-26 | Il confronto dà solo «Da guardare», mai «Errore», ed è segnato «sperimentale» | Text Integrity non ha ancora la seconda prova alla cieca né una valutazione pubblicata | Attiva finché mancano |
| V-08 | 2026-12-26 | Vero non rifà ciò che un'IA sa già fare: tiene ciò che un'IA può sbagliare, fin dove è possibile. Niente lettura del senso delle frasi | Richiesta della proprietaria. Un'IA che legge ha trovato 35 cambi di senso su 35 (`docs/piano.md`) | Attiva |
| V-09 | 2026-12-26 | Al centro c'è il rilevatore: quali passaggi sembrano scritti da un'IA. Un modello aperto gira nel browser, solo con la casella spuntata; il testo non parte | Richiesta della proprietaria. Misure e limiti in `docs/rilevatore.md` | Attiva; modello e soglie provvisori |
| V-10 | 2026-12-26 | Le regole di coerenza e confronto restano, ma non si allargano più al senso delle frasi | Danno una prova, sono sempre uguali, non costano e tengono il testo sul computer. Però in una prova da 33.000 caratteri un'IA ha trovato tutto da sola: se non servono, si tolgono | Provvisoria |
| V-11 | 2026-12-26 | Al rilevatore si aggiunge un giudice dello stile, addestrato qui su libri e pagine italiane. Nella repo solo i pesi e lo script, mai i testi | Richiesta della proprietaria («prendi dei libri in italiano»). Le accuse sbagliate scendono da 11 a 3 su 350 (`docs/rilevatore.md`) | Provvisoria finché non è provato su testi veri |

## Aperte

- **Nome:** «Vero» promette più di ciò che lo strumento fa, perché non giudica se un fatto è vero.
- **Regola di REV (D-04):** si verificano le fonti, non la verità delle tesi. Va riscritta prima di cercare le frasi senza prova.
- **Che cosa succede al sito di REV** quando questa app sarà pronta.
