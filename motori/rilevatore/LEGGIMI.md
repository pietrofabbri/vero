# Motore del rilevatore
- `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.*`: npm `onnxruntime-web` 1.31.1, licenza MIT, Microsoft. Dal primo è tolta solo la riga che rimanda alla mappa del codice.
- `tokenizers.min.mjs`: npm `@huggingface/tokenizers` 0.3.0, licenza Apache-2.0.
- Il modello (308 MB) non sta qui: il browser lo scarica da Hugging Face, versione fissata in `controlli/ia-lavoro.js`. È `sloptotal/multilingual-fast-ai-detector`, licenza MIT.
