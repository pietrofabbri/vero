# Regole per chi lavora qui

Si comincia da `docs/piano.md`, poi `docs/decisioni.md`. Per aggiungere un controllo: `docs/contratto.md`.

- **Motori intoccabili.** `motori/` contiene copie identiche. Un difetto si corregge in `rev` o in `text-integrity-research`, poi si ricopia con `strumenti/aggiorna-motori.sh`. Una prova fallisce se una copia è stata cambiata.
- **Meglio tacere che un falso allarme.** Ogni regola nuova ha prove su ciò che trova e su ciò che deve lasciare stare, e si fa girare su testi veri.
- **«Errore» solo se la prova basta** (calcolo, calendario, articolo ritirato). Tutto il resto è «Da guardare».
- **Mai «vero», «certificato» o un voto unico.** Ogni controllo dichiara che cosa non guarda.
- **Il testo non lascia il computer.** Escono solo le voci della bibliografia, solo con la casella spuntata. Un servizio di IA richiede prima una decisione scritta in `docs/decisioni.md`.
- **Niente testi di prova personali nella repo**, che è pubblica.
- Prima di ogni commit: `npm test`; se cambia la pagina anche `npm run test:browser`.
- Lavoro su `cantiere/…`; l'unione su `main` la decide il proprietario.
