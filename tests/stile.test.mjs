import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { impronta, norma, stile } from "../controlli/stile.js";
const pesi = new Int8Array(readFileSync(new URL("../controlli/stile.bin", import.meta.url)));

test("l'impronta è quella di scikit-learn", () => {
  const attesi = { "": 0, a: 1009084850, di: -1888164627, che: -1506105254, "città": 1848209960, "un po' di": -2060659028, "è inoltre fondamentale": 994221814 };
  for (const [t, v] of Object.entries(attesi)) assert.equal(impronta(t), v, t);
});
test("grassetti, virgolette, cifre e accenti scomposti non cambiano il voto", () => {
  assert.equal(norma("**L’anno 1984**,  «così»  –  disse"), "l' anno 0, \"così\" - disse");
  assert.equal(norma("cosi\u0300"), "così"); assert.equal(stile("Era il 1984 – **credo** – «così».", pesi), stile("Era il 7 - credo - \"cosi\u0300\".", pesi));
});
test("i pesi ci sono tutti e separano una risposta da IA da una pagina di romanzo", () => {
  assert.equal(pesi.length, 2 ** 18);
  const ia = "Ecco alcuni aspetti fondamentali da considerare. È importante sottolineare che una corretta pianificazione svolge un ruolo cruciale, poiché contribuisce a migliorare l'efficienza e a garantire risultati duraturi. Inoltre, è essenziale adottare un approccio equilibrato.";
  const libro = "Quel ramo del lago di Como, che volge a mezzogiorno, tra due catene non interrotte di monti, tutto a seni e a golfi, a seconda dello sporgere e del rientrare di quelli, vien, quasi a un tratto, a ristringersi, e a prender corso e figura di fiume.";
  assert.ok(stile(ia, pesi) > 0); assert.ok(stile(libro, pesi) < 0);
});
test("un testo senza parole non dà un voto alto", () => { for (const t of ["", "   ", "🙂🙂", "\u0000"]) assert.ok(stile(t, pesi) < 0); });
