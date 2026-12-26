# Il contratto dei controlli

Ogni controllo consegna lo stesso tipo di risultato, definito in `assets/contratto.js`. Così il rapporto lo mostra senza modifiche.

**Il documento in ingresso** (`assets/documento.js`): `paragrafi`, `corpo` (il testo senza bibliografia), `bibliografia` (una voce per elemento), `note` (solo dai file Word).

**Il risultato:**

| Campo | Contenuto |
|---|---|
| `id`, `nome`, `versione` | chi ha fatto il controllo |
| `stato` | `fatto`, `a-meta` (solo una parte), `non-riuscito` |
| `sintesi` | una frase |
| `segnalazioni` | l'elenco qui sotto |
| `limiti` | che cosa non è stato guardato: obbligatorio, mai vuoto |
| `sperimentale` | `true` finché manca una prova pubblicata |

**Una segnalazione:** `livello`, `titolo`, `dove` (le parole del testo), `prova`, `cosaFare`, `link`.

| Livello | Quando |
|---|---|
| `errore` | la prova basta da sola: un calcolo, il calendario, un articolo ritirato |
| `dubbio` | qualcosa non torna, ma può esserci un buon motivo |
| `suggerimento` | riguarda la forma, non i fatti |

## Aggiungere un controllo

1. Crea `controlli/nome.js` con una funzione `controlla` che restituisce `risultato({…})`.
2. Aggiungi la chiamata in `assets/app.js`, dentro `prova(…)`: se il controllo si rompe, il resto del rapporto resta valido.
3. Scrivi `tests/nome.test.mjs`: casi da trovare, casi da lasciare stare, `verifica(risultato)` senza difetti.
4. Fallo girare su testi veri e annota quanti falsi allarmi dà.
