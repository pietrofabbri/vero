# Vero

Un solo strumento per controllare un testo prima di pubblicarlo: indica i passaggi che sembrano scritti da un'IA, le contraddizioni, le fonti da verificare e i dati cambiati tra due versioni. Ogni segnalazione porta la sua prova, e decide una persona.

**Stato:** prova sperimentale, non ancora un servizio. Il nome è provvisorio.

| Controllo | Che cosa guarda | Da dove viene |
|---|---|---|
| Coerenza interna | Date impossibili, giorni della settimana, percentuali, anni invertiti, nomi quasi uguali, citazioni e note senza voce in bibliografia | nuovo, scritto qui |
| Confronto con l'originale | Numeri, date, orari, codici, «almeno» e «circa», negazioni, «può» e «deve» | [Text Integrity](https://github.com/pietrofabbri/text-integrity-research) |
| Fonti | Le opere in bibliografia esistono? Titolo, autori, anno e pagine tornano? | [REV](https://github.com/pietrofabbri/rev) |

Non dice se un fatto è vero, né se un testo è stato scritto da un'intelligenza artificiale.

## Provarlo

Serve Node 22, senza installare altro:

```
npm run avvia        # apre http://127.0.0.1:8080/
npm test             # prove dei controlli
npm run test:browser # prova la pagina in Chrome (serve playwright-core)
```

È un sito statico: per metterlo online basta GitHub Pages (Settings → Pages → Deploy from a branch).

## Dove si trova che cosa

- `index.html`, `assets/`: la pagina, il documento, il rapporto
- `controlli/`: un file per ogni controllo
- `motori/`: copie identiche di REV, Text Integrity e Pyodide; **non si modificano qui**
- [docs/rilevatore.md](docs/rilevatore.md): che cosa vede il rilevatore di testi scritti da IA, con le misure
- [docs/contratto.md](docs/contratto.md): come si aggiunge un controllo
- [docs/decisioni.md](docs/decisioni.md): scelte fatte e scelte aperte
- [docs/piano.md](docs/piano.md): i prossimi passi
