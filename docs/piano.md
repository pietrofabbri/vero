# Piano

## Fatto (26 dicembre 2026)
Pagina unica, lettura di Word, PDF e testo, tre controlli, rapporto da firmare e scaricare, prove automatiche.

**Prove su testi veri della coerenza interna.** Su dieci documenti di lavoro in italiano: nessuna segnalazione. Su un'edizione digitale dei *Promessi sposi* (Project Gutenberg 45334, 1,4 milioni di caratteri): 5, tra cui due refusi veri, «Beccarla» per Beccaria e «Ferver» per Ferrer. Su *Lo assedio di Roma* (20062, 1,5 milioni): 95, quasi tutti nomi simili ma diversi e virgolette dell'Ottocento.

**Limite di queste prove:** dicono quanto disturba, non quanto gli sfugge. Per quello serve una serie di testi con errori messi apposta.

**Prove di resistenza (26 dicembre).** Oltre 200.000 testi casuali senza un blocco; un milione di caratteri; file rotti, vuoti o del tipo sbagliato; rete assente; cataloghi in errore o muti; Python che non si scarica; controllo interrotto; solo tastiera; accessibilità in chiaro e scuro. Stanno in `tests/guasti.mjs`, tranne i testi casuali.

**Errori messi apposta in testi veri.** Confronto: 218 modifiche su 218 segnalate (numeri, anni, «non» tolti, «può» diventato «deve»), nessun falso allarme su 149 coppie uguali o con una parola cambiata. Coerenza: 24 errori su 27. Le frasi le ha scritte Claude, che ha scritto anche le regole, e alcune regole sono state corrette guardandole: non è una prova alla cieca.

**Prova alla cieca (26 dicembre).** 160 testi, 80 per controllo, scritti da istanze di Claude che non hanno visto le regole; in ogni metà 24 hanno errori nascosti e 16 sono puliti. La metà A è servita a correggere, la B è stata misurata solo nei totali. Sulla B:

| Controllo | Errori trovati, prima | dopo | Testi puliti con falsi allarmi, prima | dopo |
|---|---|---|---|---|
| Coerenza interna | 24 su 45 | 31 su 45 | 1 su 16 | 2 su 16 |
| Confronto | 27 su 41 | 39 su 41 | 12 su 16 | 10 su 16 |

Dopo la misura è stato corretto un difetto delle date nel confronto e tolta la regola su «non solo»; la B non è stata rifatta. Sulla A, usata per correggere: 41 su 45 e 42 su 43, nessun testo pulito con falsi allarmi. La distanza tra A e B dice che le regole nuove sono ancora troppo legate agli esempi visti.

**Altre due misure su testi mai visti (26 dicembre).** Due serie nuove da 48 testi, scritte da istanze di Claude che non hanno visto le regole. Ogni serie è stata misurata prima di leggerla, poi usata per correggere.

| Serie | Controllo | Errori trovati: online | ramo | Testi puliti con falsi allarmi: online | ramo |
|---|---|---|---|---|---|
| terza | Coerenza | 17 su 28 | 17 su 28 | 0 su 10 | 0 su 10 |
| terza | Confronto | 14 su 26 | 23 su 26 | 9 su 10 | 9 su 10 |
| quarta | Coerenza | 17 su 29 | 21 su 29 | 2 su 10 | 2 su 10 |
| quarta | Confronto | 17 su 29 | 23 su 29 | 8 su 10 | 6 su 10 |

Dopo le ultime correzioni la quarta serie dà 27 su 29 e 25 su 29, con 0 e 3 testi puliti con falsi allarmi: è il risultato su testi già letti, non una previsione. Sui testi mai visti vale la riga della tabella.

**Quinta e sesta serie: frasi riscritte da capo.** Due serie da 40 testi (20 puliti, 20 con errori) molto più riscritti dei precedenti, solo per il confronto. Misurate prima di leggerle.

| Serie | Che cosa legge | Errori trovati | Testi puliti con falsi allarmi |
|---|---|---|---|
| quinta | online | 14 su 33 | 12 su 20 |
| quinta | regole del ramo, prima delle correzioni | 15 su 33 | 12 su 20 |
| sesta | online | 14 su 35 | 14 su 20 |
| sesta | regole del ramo, dopo le correzioni sulla quinta | 16 su 35 | 9 su 20 |
| sesta | regole più un modello piccolo nel browser (mDeBERTa, 340 MB) | 22 su 35 | 10 su 20 |
| sesta | Claude Sonnet che legge le due versioni, senza regole | 35 su 35 | 0 su 20 |

Dopo le ultime correzioni, sulla sesta serie già letta, le regole con il modello piccolo danno 22 su 35 e 5 su 20. Il 35 su 35 va preso con cautela: è una prova sola, e testi ed errori li ha scritti un altro Claude. La direzione però è chiara: le regole reggono su numeri, date, orari e nomi; per il senso serve un modello che legga.

**Combinazioni.** `tests/combinazioni.test.mjs`: ogni abilità da sola, a gruppi di 2, 3, 4 e tutte insieme per la coerenza; di 2, 3 e tutte insieme per il confronto; e tutti i 256 modi di cambiare 8 dati dentro una frase sola. Ogni gruppo deve accendere le sue segnalazioni e nessun'altra.

**Altri browser.** `tests/altri-browser.mjs`: controllo, confronto, rapporto e lettura di Word e PDF riescono in Firefox 162 e in WebKitGTK 2.52, lo stesso motore di Safari. Safari vero e un telefono vero restano da provare.

**File.** Corretti in REV: testo perso dopo un riquadro, riquadri e spostamenti doppi, trattino unificatore («1939-1945» letto «19391945»), caratteri scritti a numero, file di Word online, testi vecchi non UTF-8, a capo del vecchio Mac, parole spezzate e numeri di pagina nei PDF.

**Cataloghi.** 26 voci con Crossref; Open Library in quel momento non rispondeva e Google Libri dal cloud non si raggiunge. Nessuna voce giusta è uscita «non trovata»: 17 sono rimaste «non sappiamo». La prova dei libri va rifatta dal sito.

**Punti deboli noti:** quote e percentuali dette in modi liberi; età ed eventi detti in prima persona; negazioni e obblighi quando la frase è riscritta da capo («non va preso con» che diventa «è consentita»). Con le regole si migliora poco alla volta: per capire il senso di una frase riscritta serve un modello di IA, e quindi una decisione su costo e consenso.

**Cataloghi veri (26 dicembre),** solo Crossref e Open Library, dal terminale. Nessuna delle 3 opere inventate risulta trovata. Trovato e corretto in REV un difetto: tre libri giusti erano confrontati con una loro recensione (R-70). Senza Google Libri, un anno sbagliato di un libro spesso non si può smentire: il rapporto dice allora che l'anno non è stato controllato. Il controllo è lento: circa 80 secondi per 16 voci, perché Crossref chiede di rallentare.

**Non provato:** Safari vero, un telefono vero, Google Libri, DataCite, OpenAlex e doi.org dal sito online.

**Che cosa sbaglia davvero un'IA (26 dicembre).** Claude Sonnet, solo leggendo e senza strumenti, su un testo di 33.000 caratteri: 14 errori interni su 14 (calendario, percentuali, somme, età, cognomi), 14 differenze su 14 tra due versioni, 26 giudizi giusti su 26 in bibliografia. Vero sullo stesso testo: 9 errori interni su 14, perché non guarda le somme e sulle età tollera qualche anno. È una prova sola, con un testo regolare e opere quasi tutte famose. Sulle fonti l'IA giudica a memoria e lo dice: «non la conosco» non vuol dire «non esiste», e lì la ricerca nei cataloghi resta utile.

## Prossimi passi
0. **Rilevatore:** provarlo su testi veri della proprietaria, umani e di IA, e rivedere le soglie (`docs/rilevatore.md`).
1. **Un testo vero della proprietaria**, letto insieme: quali segnalazioni servono, quali disturbano. Il testo non entra nella repo.
2. **Meno falsi allarmi nel confronto** e quote e date di vita più solide; poi una misura su testi nuovi, mai visti (la metà B è già stata usata).
3. **Molte più fonti dal sito online**, con Google Libri e Open Library che rispondono.
4. **Frasi senza prova:** elenco delle affermazioni da verificare senza fonte. Prima va chiusa la regola D-04.
5. **Qualità della scrittura:** frasi lunghe, ripetizioni, formule vuote; per la grammatica valutare LanguageTool.

## Che cosa aspetta altri progetti
- Seconda prova alla cieca di Text Integrity (40 testi) e valutazione pubblicata: senza, il confronto resta sperimentale.
- DataCite, OpenAlex e doi.org si provano solo dal sito online: dal cloud non si raggiungono.
