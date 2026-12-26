# Piano

## Fatto (26 dicembre 2026)
Pagina unica, lettura di Word, PDF e testo, tre controlli, rapporto da firmare e scaricare, prove automatiche.

**Prove su testi veri della coerenza interna.** Su dieci documenti di lavoro in italiano: nessuna segnalazione. Su un'edizione digitale dei *Promessi sposi* (Project Gutenberg 45334, 1,4 milioni di caratteri): 5, tra cui due refusi veri, «Beccarla» per Beccaria e «Ferver» per Ferrer. Su *Lo assedio di Roma* (20062, 1,5 milioni): 95, quasi tutti nomi simili ma diversi e virgolette dell'Ottocento.

**Limite di queste prove:** dicono quanto disturba, non quanto gli sfugge. Per quello serve una serie di testi con errori messi apposta.

**Prove di resistenza (26 dicembre).** Oltre 200.000 testi casuali senza un blocco; un milione di caratteri; file rotti, vuoti o del tipo sbagliato; rete assente; cataloghi in errore o muti; Python che non si scarica; controllo interrotto; solo tastiera; accessibilità in chiaro e scuro. Stanno in `tests/guasti.mjs`, tranne i testi casuali.

**Errori messi apposta in testi veri.** Confronto: 218 modifiche su 218 segnalate (numeri, anni, «non» tolti, «può» diventato «deve»), nessun falso allarme su 149 coppie uguali o con una parola cambiata. Coerenza: 24 errori su 27. Le frasi le ha scritte Claude, che ha scritto anche le regole, e alcune regole sono state corrette guardandole: non è una prova alla cieca.

**Cataloghi veri (26 dicembre),** solo Crossref e Open Library, dal terminale. Nessuna delle 3 opere inventate risulta trovata. Trovato e corretto in REV un difetto: tre libri giusti erano confrontati con una loro recensione (R-70). Senza Google Libri, un anno sbagliato di un libro spesso non si può smentire: il rapporto dice allora che l'anno non è stato controllato. Il controllo è lento: circa 80 secondi per 16 voci, perché Crossref chiede di rallentare.

**Non provato:** Firefox e Safari, un telefono vero, Google Libri, DataCite, OpenAlex e doi.org dal sito online.

## Prossimi passi
1. **Un testo vero della proprietaria**, letto insieme: quali segnalazioni servono, quali disturbano. Il testo non entra nella repo.
2. **Nomi e virgolette nel confronto:** nome cambiato, citazione ritoccata.
3. **Misurare la coerenza interna** su testi con errori messi apposta, scritti da chi non ha scritto le regole.
4. **Frasi senza prova:** elenco delle affermazioni da verificare senza fonte. Prima va chiusa la regola D-04.
5. **Qualità della scrittura:** frasi lunghe, ripetizioni, formule vuote; per la grammatica valutare LanguageTool.
6. **La fonte lo dice davvero?** Richiede un servizio di IA: prima la decisione su costo e consenso.

## Che cosa aspetta altri progetti
- Seconda prova alla cieca di Text Integrity (40 testi) e valutazione pubblicata: senza, il confronto resta sperimentale.
- DataCite, OpenAlex e doi.org si provano solo dal sito online: dal cloud non si raggiungono.
