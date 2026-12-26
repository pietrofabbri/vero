# Il rilevatore: scritto da un'IA, e dove?

**Che cosa fa.** Divide il testo in pezzi di circa 100 parole, li legge da soli e a due a due, e indica quelli che somigliano ai testi scritti dalle IA. Tutto gira nel browser: il testo non parte. Il voto è la somma di due giudici:
- **il modello** [sloptotal/multilingual-fast-ai-detector](https://huggingface.co/sloptotal/multilingual-fast-ai-detector) (licenza MIT, 308 MB, versione fissata);
- **lo stile** (`controlli/stile.js`, 262 kB, fatto qui): parole e segni, da soli e a gruppi di due o tre, confrontati con libri, pagine web e risposte di IA in italiano.

**Due livelli, sempre «Da guardare», mai «Errore».**

| Livello | Voto | Pagine web umane che lo ricevono per sbaglio | Testi di IA riconosciuti |
|---|---|---|---|
| Sembra scritto da un'IA | da 1,2 | 1 su 350 | 47 su 110 |
| almeno «Forse» | da 0,5 | 3 su 350 | 58 su 110 |

## Come è stato misurato (26 dicembre 2026)

La versione 1 è il solo modello, con le soglie 0,3 e 0,6. La versione 2 aggiunge lo stile. Ogni casella dice quanti testi ricevono almeno «Forse» e, tra parentesi, quanti «Sembra».

| Testi, nessuno usato per insegnare lo stile | Quanti | Versione 1 | Versione 2 |
|---|---|---|---|
| **Umani:** pagine web 2013-2020 (C4) | 350 | 11 (4) | 3 (1) |
| **Umani:** libri italiani, un brano per libro (Liber Liber) | 300 | 1 (0) | 0 (0) |
| **Umani:** giornali, prima serie | 250 | 0 (0) | 0 (0) |
| **Umani:** giornali, seconda serie | 200 | 0 (0) | 0 (0) |
| **Umani:** SlopBench 2026, italiano | 60 | 0 (0) | 0 (0) |
| **IA:** SlopBench 2026, italiano (DeepSeek, GPT, Mistral, Llama, Qwen) | 98 | 49 (31) | 52 (42) |
| **IA:** testi normali di Claude | 12 | 9 (6) | 6 (5) |
| **IA:** giornali riscritti da Aya e Command R+, prima serie | 250 | 209 (190) | 179 (160) |
| **IA:** giornali riscritti, seconda serie | 200 | 167 (153) | 157 (138) |
| **IA:** risposte a domande, delle stesse cinque IA da cui ha imparato lo stile | 150 | 95 (81) | 140 (137) |

- **Il guadagno** è soprattutto in accuse sbagliate, circa un quarto di prima. I testi di IA riconosciuti sono più o meno gli stessi: di più nelle risposte e in SlopBench, di meno nei giornali riscritti e nei testi di Claude.
- **Le soglie** vengono da altri 300 testi umani del web: 5 ricevono almeno «Forse», 1 «Sembra». La somma è stata scelta guardando anche SlopBench, le pagine web e la prima serie di giornali.
- **La conferma** è la seconda serie di giornali, mai letta mentre si sceglieva la somma. I suoi risultati erano però già visibili quando sono state fissate le soglie: serve ancora una prova su testi del tutto nuovi.
- **Il conto della versione 1** è rifatto con gli stessi testi e lo stesso calcolo, quindi può differire di uno da quello pubblicato prima (12 e 5).

**Testi mescolati.** 60 testi umani da circa 500 parole con dentro un passaggio di IA. «Forse» indica il punto giusto in 24 (prima 15) e accusa un pezzo umano in 1 (prima 4). «Sembra» in 13 (prima 5), e in 1 (prima 1).

**Da dove ha imparato lo stile.** 80.000 pezzi di pagine web, circa 10.000 di 750 libri di [Liber Liber](https://huggingface.co/datasets/mii-community/liberliber-cleaned) e circa 22.800 di risposte di Gemma, Kimi, Qwen, DeepSeek e Command A ([Cohere, licenza MIT](https://huggingface.co/datasets/CohereLabs/fusion-synth-data-ufb)). Nella repo ci sono solo i pesi, nessun testo. Si rifanno con `strumenti/addestra-stile.py`.

## Che cosa non vede
- **L'IA a cui si chiede di sembrare umana:** 0 su 12. È il limite più grave.
- **L'IA che corregge o migliora un testo:** 0 su 12 (la versione 1 ne vedeva 2).
- Testi sotto le 80 parole. Lingue diverse dall'italiano: non provate.
- Sbaglia più facilmente su pubblicità, informative, testi tradotti e articoli scritti per i motori di ricerca.

**Quindi:** se segnala, vale la pena di guardare; se tace, non vuol dire niente. Non va usato da solo per accusare qualcuno.

## Provato e scartato
- **Quanto ogni parola è prevedibile** (metodo Fast-DetectGPT, con un modello piccolo, Qwen2.5 da mezzo miliardo di parametri): quasi pari al caso, 0,62 dove 0,5 è il caso e 1 è perfetto. Con un modello da 8 miliardi nella [gara italiana EVALITA 2026](https://apa.dipsco.unitn.it/evalita2026/44.pdf) arriva all'83%, ma non entra in un browser.
- **Pezzi senza gli a capo:** riconosceva 4 testi normali di Claude su 12 invece di 9.

- **Lo stile da solo,** senza il modello: riconosce meno testi (nei giornali riscritti 126 su 250 invece di 186, con soglie scelte allo stesso modo).

## Come migliorarlo
Servono testi di IA in italiano di generi diversi: racconti, articoli, saggi, e soprattutto testi in cui l'IA deve sembrare umana. Oggi lo stile conosce quasi solo risposte a domande. Nella gara EVALITA 2026 i sistemi addestrati sull'italiano arrivano al [95% di risposte giuste, con meno dell'1% di testi umani accusati](https://ceur-ws.org/Vol-4195/59.pdf), ma su sole notizie.
