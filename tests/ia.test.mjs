import test from "node:test";
import assert from "node:assert/strict";
import { aPezzi, controlla, tratti, unisci } from "../controlli/ia.js";
import { verifica } from "../assets/contratto.js";
const frase = (n, x = "parola") => Array(n - 1).fill(x).join(" ") + " fine.", doc = (...p) => ({ corpo: p });

test("i pezzi non spezzano le frasi, non perdono parole e tengono gli a capo", () => {
  const p = [frase(60), frase(60), frase(130), frase(20)], z = aPezzi(p);
  assert.equal(z.map((x) => x.testo).join("\n"), p.join("\n")); assert.equal(z.length, 2); assert.ok(z.every((x) => x.testo.endsWith("fine.")));
  const lungo = aPezzi([frase(110) + " " + frase(110)]); assert.equal(lungo.length, 2); assert.equal(unisci(...lungo), frase(110) + " " + frase(110));
});
test("quali pezzi si indicano", () => {
  assert.deepEqual(tratti([-2, 0.1, -2], [-1, -1]), []); assert.deepEqual(tratti([-2, 0.5, -2], [-1, -1]), [[1, 1]]);
  assert.deepEqual(tratti([-2, 0, -0.5, -2], [-1, 0.3, -1]), [[1, 2]]); assert.deepEqual(tratti([-2, 0, -1.5], [-1, 0.3]), [[1, 1]]);
  assert.deepEqual(tratti([0.3], []), [[0, 0]]); assert.deepEqual(tratti([0.25], []), []); assert.deepEqual(tratti([], []), []);
});
test("indica il punto, rispetta il contratto e resta un dubbio", async () => {
  const r = await controlla(doc(frase(120, "casa"), frase(120, "robot"), frase(120, "mare")), async (t) => (/^robot/.test(t) ? 1.5 : -2));
  assert.deepEqual(verifica(r), []); assert.equal(r.segnalazioni.length, 1); assert.match(r.segnalazioni[0].dove, /^robot/); assert.equal(r.segnalazioni[0].livello, "dubbio"); assert.match(r.sintesi, /33%/);
});
test("senza segnalazioni non dice che il testo è di una persona", async () => {
  const r = await controlla(doc(frase(120)), async () => -3); assert.deepEqual(verifica(r), []); assert.equal(r.segnalazioni.length, 0); assert.match(r.limiti[0], /non vuol dire/);
});
test("testo corto: lo dice e non vota", async () => { const r = await controlla(doc(frase(30)), () => assert.fail("non doveva votare")); assert.equal(r.stato, "a-meta"); assert.deepEqual(verifica(r), []); });
