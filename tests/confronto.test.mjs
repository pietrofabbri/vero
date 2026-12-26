import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadPyodide } from "../motori/pyodide/pyodide.mjs";
import { avvia } from "../motori/text-integrity/avvia.js";
import { controlla, MAX_POLARITA } from "../controlli/confronto.js";
import { verifica } from "../assets/contratto.js";

const py = await avvia({ loadPyodide, indexURL: fileURLToPath(new URL("../motori/pyodide/", import.meta.url)), leggi: (f) => readFile(new URL("../motori/text-integrity/" + f, import.meta.url), "utf8") });
const vai = (a, b, l = "it") => controlla(a, b, l, async (d) => py(d.originale, d.modificato, d.lingua, d.maxPolarita));
const A = "Il 12 marzo 2024 almeno 15 persone hanno pagato 1.200 € alle 10:30. Il prodotto non è tossico. Il socio può votare. Sono 24 casi.";

test("stesso testo: nessuna segnalazione", async () => { const r = await vai(A, A); assert.deepEqual(r.segnalazioni, []); assert.deepEqual(verifica(r), []); assert.equal(r.stato, "fatto"); });
test("scrivere un numero in lettere non è un cambiamento", async () => assert.deepEqual((await vai(A, A.replace("24 casi", "ventiquattro casi"))).segnalazioni, []));
test("trova data, orario, somma, precisazione, negazione e obbligo", async () => {
  const r = await vai(A, A.replace("12 marzo", "13 marzo").replace("almeno", "circa").replace("1.200", "1.300").replace("10:30", "11:30").replace("non è", "è").replace("può", "deve"));
  assert.deepEqual(verifica(r), []);
  assert.deepEqual(r.segnalazioni.map((s) => s.titolo), ["Data diversa: 12 marzo 2024 → 13 marzo 2024", "Orario diverso: 10:30 → 11:30", "Numero diverso: 1.200 € → 1.300 €", "Precisazione cambiata: almeno 15 → circa 15", "Negazione cambiata", "Possibilità o obbligo cambiati"]);
  assert.ok(r.segnalazioni.every((s) => s.livello === "dubbio"), "è sperimentale: mai «errore»");
});
test("frase tolta con il suo numero", async () => assert.deepEqual((await vai(A, A.replace(" Sono 24 casi.", ""))).segnalazioni.map((s) => s.titolo), ["Numero tolto: 24"]));
test("testo lungo o lingua senza negazioni: lo dice", async () => {
  const lungo = "Una frase qualsiasi. ".repeat(MAX_POLARITA / 20), r = await vai(lungo, lungo);
  assert.equal(r.stato, "a-meta"); assert.match(r.limiti[0], /40\.000 caratteri/);
});
