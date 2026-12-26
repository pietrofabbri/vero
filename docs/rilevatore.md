# Il rilevatore: scritto da un'IA, e dove?

**Che cosa fa.** Divide il testo in pezzi di circa 100 parole, li legge da soli e a due a due, e indica quelli che somigliano ai testi scritti dalle IA. Il modello è [sloptotal/multilingual-fast-ai-detector](https://huggingface.co/sloptotal/multilingual-fast-ai-detector) (licenza MIT, 308 MB, versione fissata). Gira nel browser: il testo non parte.

**Due livelli, sempre «Da guardare», mai «Errore».**

| Livello | Voto del modello | Testi umani che lo ricevono per sbaglio | Testi di IA riconosciuti |
|---|---|---|---|
| Sembra scritto da un'IA | da 0,6 | 5 su 350 | 37 su 110 |
| almeno «Forse» | da 0,3 | 12 su 350 | 58 su 110 |

## Come è stato misurato (26 dicembre 2026)
- **Testi umani:** pagine web italiane del 2013-2020 (corpus C4), quindi precedenti a ChatGPT. 150 hanno aiutato a scegliere i due livelli: 4 almeno «Forse», 2 «Sembra». Gli altri 200 sono serviti solo a confermare: 8 e 3.
- **Testi di IA:** 98 in italiano da SlopBench 2026 (DeepSeek, GPT, Mistral, Llama, Qwen) e 12 scritti da Claude. Sono stati guardati anche per scegliere i livelli, quindi il risultato può essere un po' ottimista.
- **Wikipedia del 2018 e libri dell'Ottocento:** 60 testi, nessuno accusato, con una soglia ancora più bassa (0,2).

**Testi mescolati.** 40 testi umani da circa 500 parole con dentro un passaggio di IA: con «Forse» indica il punto giusto in 14, e in 2 accusa anche un pezzo umano; con «Sembra» in 6, e in 1.

## Che cosa non vede
- **L'IA a cui si chiede di sembrare umana:** 0 su 12. È il limite più grave.
- **L'IA che corregge o migliora un testo:** 2 su 12.
- Testi sotto le 80 parole. Lingue diverse dall'italiano: non provate.
- Sbaglia più facilmente su pubblicità, informative, testi tradotti e articoli scritti per i motori di ricerca.

**Quindi:** se segnala, vale la pena di guardare; se tace, non vuol dire niente. Non va usato da solo per accusare qualcuno.

## Provato e scartato
- **Quanto ogni parola è prevedibile** (metodo Fast-DetectGPT, con un modello piccolo, Qwen2.5 da mezzo miliardo di parametri): quasi pari al caso, 0,62 dove 0,5 è il caso e 1 è perfetto. Con un modello da 8 miliardi nella [gara italiana EVALITA 2026](https://apa.dipsco.unitn.it/evalita2026/44.pdf) arriva all'83%, ma non entra in un browser.
- **Pezzi senza gli a capo:** riconosceva 4 testi normali di Claude su 12 invece di 9.

## Come migliorarlo
Nella gara EVALITA 2026 i sistemi addestrati sull'italiano arrivano al [95% di risposte giuste, con meno dell'1% di testi umani accusati](https://ceur-ws.org/Vol-4195/59.pdf), ma su sole notizie. Addestrare un modello su testi italiani di generi diversi è la strada. Servono i testi, con il permesso di usarli.
