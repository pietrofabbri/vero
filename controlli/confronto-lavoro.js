/* Gira in un Web Worker: così la pagina non si blocca mentre Python lavora. */
import { loadPyodide } from "../motori/pyodide/pyodide.mjs";
import { avvia } from "../motori/text-integrity/avvia.js";

const base = new URL("../motori/", import.meta.url);
let pronto;
self.onmessage = async ({ data }) => {
  try {
    pronto ||= avvia({ loadPyodide, indexURL: new URL("pyodide/", base).href, leggi: async (f) => {
      const r = await fetch(new URL("text-integrity/" + f, base)); if (!r.ok) throw new Error("manca " + f); return r.text();
    } });
    const esegui = await pronto;
    self.postMessage({ esito: esegui(data.originale, data.modificato, data.lingua, data.maxPolarita) });
  } catch (e) { pronto = null; self.postMessage({ errore: String(e && e.message || e) }); }
};
