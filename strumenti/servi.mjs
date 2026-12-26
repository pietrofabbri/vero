// Serve la pagina in locale, senza dipendenze: node strumenti/servi.mjs [porta]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
const radice = fileURLToPath(new URL("../", import.meta.url));
const TIPI = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".json": "application/json", ".zip": "application/zip" };
export function servi(porta = 8080, prefisso = "") {
  const s = createServer(async (q, r) => {
    try {
      const via = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname).replace(prefisso, "")), file = join(radice, via.endsWith(sep) ? via + "index.html" : via);
      if (!file.startsWith(radice) || via.includes(sep + ".")) throw new Error();
      const dati = await readFile(file); r.writeHead(200, { "content-type": TIPI[extname(file)] || "application/octet-stream" }); r.end(dati);
    } catch { r.writeHead(404); r.end("non trovato"); }
  });
  return new Promise((ok) => s.listen(porta, "127.0.0.1", () => ok(s)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = await servi(+(process.argv[2] || 8080)); console.log(`http://127.0.0.1:${s.address().port}/`); }
