/* Gira in un Web Worker: così la pagina non si blocca mentre Python lavora. */
import { loadPyodide } from "../motori/pyodide/pyodide.mjs";
import { avvia } from "../motori/text-integrity/avvia.js";

const base = new URL("../motori/", import.meta.url);
let pronto;
// Se un file non arriva, Pyodide resta in attesa per sempre: si scaricano prima, così l'errore si vede subito.
async function scarica() {
  await Promise.all(["pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"].map(async (f) => {
    let r; try { r = await fetch(new URL("pyodide/" + f, base)); if (r.ok) await r.arrayBuffer(); } catch { r = null; }
    if (!r || !r.ok) throw new Error("non riesco a scaricare il programma di confronto: controlla la connessione e riprova");
  }));
}
self.onmessage = async ({ data }) => {
  try {
    pronto ||= scarica().then(() => avvia({ loadPyodide, indexURL: new URL("pyodide/", base).href, leggi: async (f) => {
      const r = await fetch(new URL("text-integrity/" + f, base)); if (!r.ok) throw new Error("manca " + f); return r.text();
    } }));
    const esegui = await pronto;
    self.postMessage({ esito: esegui(data.originale, data.modificato, data.lingua, data.maxPolarita) });
  } catch (e) { pronto = null; self.postMessage({ errore: String(e && e.message || e) }); }
};
