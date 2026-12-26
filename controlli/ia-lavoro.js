/* Il rilevatore gira qui, in un Web Worker: il voto è la somma di due giudici, il modello e lo stile (controlli/stile.js). Da Hugging Face arrivano i file del modello; verso Hugging Face non parte nessun testo. */
import * as ort from "../motori/rilevatore/ort.wasm.min.mjs";
import { Tokenizer } from "../motori/rilevatore/tokenizers.min.mjs";
import { stile } from "./stile.js";

const BASE = "https://huggingface.co/sloptotal/multilingual-fast-ai-detector/resolve/c097a4ca9f515ab6df517685765437ba5d97e03e/";
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("../motori/rilevatore/", import.meta.url).href;

/** Scarica un file una volta sola: poi lo ritrova nella memoria del browser. */
async function prendi(nome, racconta) {
  let deposito = null; try { deposito = await caches.open("vero-rilevatore-1"); const c = await deposito.match(BASE + nome); if (c) return c.arrayBuffer(); } catch { /* memoria non disponibile: si scarica e basta */ }
  let r; try { r = await fetch(BASE + nome); } catch { r = null; }
  if (!r || !r.ok) throw new Error("non riesco a scaricare il modello: controlla la connessione e riprova");
  const totale = +r.headers.get("content-length") || 0, pezzi = []; let presi = 0, detto = -1;
  for (const l = r.body.getReader(); ;) { const { done, value } = await l.read(); if (done) break; pezzi.push(value); presi += value.length; const p = totale ? Math.min(100, Math.floor((presi / totale) * 100)) : 0; if (racconta && p !== detto) racconta(detto = p); }
  const dati = await new Blob(pezzi).arrayBuffer();
  try { await deposito?.put(BASE + nome, new Response(dati)); } catch { /* spazio finito: la prossima volta si riscarica */ }
  return dati;
}
const json = async (nome) => JSON.parse(new TextDecoder().decode(await prendi(nome)));
let pronto;
async function prepara() {
  const locale = fetch(new URL("./stile.bin", import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).catch(() => { throw new Error("non riesco a leggere una parte del rilevatore: ricarica la pagina e riprova"); });
  const [t, c, pesi] = await Promise.all([json("tokenizer.json"), json("tokenizer_config.json"), locale.then((b) => new Int8Array(b))]), parole = new Tokenizer(t, c);
  const rete = await ort.InferenceSession.create(await prendi("onnx/model_int8.onnx", (scarico) => self.postMessage({ scarico })), { executionProviders: ["wasm"] });
  return async (testo) => {
    const ids = parole.encode(testo).ids.slice(0, 2048), n = ids.length;
    const esito = await rete.run({ input_ids: new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [1, n]), attention_mask: new ort.Tensor("int64", new BigInt64Array(n).fill(1n), [1, n]) });
    return esito.doc_logit.data[0] + stile(testo, pesi);
  };
}
self.onmessage = async ({ data }) => {
  try { pronto ||= prepara(); self.postMessage({ voto: await (await pronto)(data) }); }
  catch (e) { pronto = null; const m = String(e?.message || e); self.postMessage({ errore: /memory|allocat/i.test(m) ? "questo dispositivo non ha abbastanza memoria per il modello" : m }); }
};
