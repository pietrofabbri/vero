// Scrive motori/provenienza.json: da quale commit viene ogni file copiato e la sua impronta.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const radice = new URL("../", import.meta.url), [rev, ti] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(rev || "") || !/^[0-9a-f]{40}$/.test(ti || "")) throw new Error("servono i due commit");
const file = (dir) => readdirSync(new URL(dir, radice), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !f.name.endsWith(".pyc") && f.name !== "package.json")
  .map((f) => (f.parentPath + "/" + f.name).replace(radice.pathname, "").replace(/\/+/g, "/")).sort();
const impronte = (dir) => Object.fromEntries(file(dir).map((f) => [f, createHash("sha256").update(readFileSync(new URL(f, radice))).digest("hex")]));
writeFileSync(new URL("motori/provenienza.json", radice), JSON.stringify({
  rev: { repo: "pietrofabbri/rev", commit: rev, file: impronte("motori/rev/") },
  "text-integrity": { repo: "pietrofabbri/text-integrity-research", commit: ti, file: impronte("motori/text-integrity/text_integrity/") },
  rilevatore: { pacchetto: "npm onnxruntime-web e @huggingface/tokenizers", versione: "1.31.1 e 0.3.0", licenza: "MIT e Apache-2.0", modello: "sloptotal/multilingual-fast-ai-detector @ c097a4ca9f515ab6df517685765437ba5d97e03e (MIT), scaricato dal browser", file: impronte("motori/rilevatore/") },
  pyodide: { pacchetto: "npm pyodide", versione: "314.0.8", licenza: "MPL-2.0", file: impronte("motori/pyodide/") },
}, null, 1) + "\n");
