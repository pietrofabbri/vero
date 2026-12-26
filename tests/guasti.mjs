// Che cosa succede quando qualcosa va storto. Stesse variabili di tests/browser.mjs, più AXE=/percorso/axe.min.js per l'accessibilità.
import { createRequire } from "node:module";
import { join } from "node:path";
import assert from "node:assert/strict";
import { servi } from "../strumenti/servi.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright-core");
const server = await servi(0, "/vero"), casa = `http://127.0.0.1:${server.address().port}/vero/`; // sotto una cartella, come su GitHub Pages
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const BIB = "\nBibliografia\nEco, U. (1977). Come si fa una tesi di laurea. Milano: Bompiani.\nRossi, M. (2001). Un altro libro qualsiasi. Roma: Carocci.";
const fatto = (p) => p.waitForFunction(() => document.querySelector("#avanzamento").textContent === "Fatto." && !document.querySelector("#avvia").disabled, null, { timeout: 60000 });
const titoli = (p) => p.locator(".scheda h3").allTextContents();
const vai = async (p) => { await p.click("#avvia"); await fatto(p); };
const cataloghi = (p, come) => p.route((u) => !u.href.startsWith(casa), come);
const file = (nome, corpo) => ({ name: nome, mimeType: "application/octet-stream", buffer: Buffer.from(corpo) });

const prove = {
  async "senza rete: le fonti restano «non sappiamo», il resto vale"(p, c) {
    await p.fill("#testo", "Il 31 giugno 2024." + BIB); await p.check("#online"); await c.setOffline(true); await vai(p);
    assert.deepEqual(await titoli(p), ["Data che non esiste: 31 giugno 2024"]); assert.match(await p.textContent("#avvisi"), /solo in parte: Fonti/); assert.match(await p.textContent("#limiti"), /Non sappiamo/);
  },
  async "il rilevatore non arriva: lo dice, e il resto vale"(p) {
    await cataloghi(p, (r) => r.abort()); await p.fill("#testo", "Il 31 giugno 2024. " + "Una frase qualunque per arrivare alle parole che servono. ".repeat(12)); await p.check("#ia"); await vai(p);
    assert.match(await p.textContent("#avvisi"), /Non riuscito: Scritto da un'IA/); assert.ok((await titoli(p)).includes("Data che non esiste: 31 giugno 2024"));
  },
  async "cataloghi in errore: mai «non trovata»"(p) {
    await cataloghi(p, (r) => r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "guasto" })); await p.fill("#testo", "Testo." + BIB); await p.check("#online"); await vai(p); assert.deepEqual(await titoli(p), []);
  },
  async "cataloghi che non rispondono: si può interrompere"(p) {
    await cataloghi(p, () => {}); await p.fill("#testo", "Il 31 giugno 2024." + BIB); await p.check("#online"); await p.click("#avvia"); await p.click("#ferma", { timeout: 10000 }); await fatto(p); assert.equal((await titoli(p)).length, 1);
  },
  async "Python non arriva: lo dice, poi si riprova"(p, c) {
    await c.route("**/*.wasm", (r) => r.abort()); await p.fill("#testo", "Costa 13 euro."); await p.click("summary"); await p.fill("#originale", "Costa 12 euro."); await vai(p);
    assert.match(await p.textContent("#avvisi"), /Non riuscito: Confronto/); assert.doesNotMatch(await p.textContent("#testa"), /è giusto/);
    await c.unroute("**/*.wasm"); await vai(p); assert.deepEqual(await titoli(p), ["Numero diverso: 12 → 13"]);
  },
  async "confronto troppo lento: si può interrompere"(p, c) {
    await c.route("**/*.wasm", () => {}); await p.fill("#testo", "Costa 13 euro, il 31 giugno 2024."); await p.click("summary"); await p.fill("#originale", "Costa 12 euro."); await p.click("#avvia"); await p.click("#ferma"); await fatto(p);
    assert.match(await p.textContent("#limiti"), /interrotto/); assert.equal((await titoli(p)).length, 1);
  },
  async "file sbagliati: un messaggio chiaro e il testo resta"(p) {
    await p.fill("#testo", "Il mio testo.");
    for (const f of [file("finto.docx", "non sono uno zip"), file("vuoto.docx", ""), file("vuoto.txt", ""), file("vecchio.doc", "x"), file("rotto.pdf", "%PDF-1.4 rotto"), file("foto.pdf", "")]) {
      await p.setInputFiles("#file-testo", f); await p.waitForFunction((n) => document.querySelector("#stato-testo").textContent.startsWith("Non riesco a leggere " + n), f.name, { timeout: 15000 });
      assert.equal(await p.inputValue("#testo"), "Il mio testo.");
    }
  },
  async "le note di un file non restano su un altro testo"(p) {
    if (!process.env.FILE_REV) return "saltata";
    await p.setInputFiles("#file-testo", join(process.env.FILE_REV, "tesi-di-prova.docx")); await p.waitForFunction(() => /Note trovate/.test(document.querySelector("#stato-testo").textContent)); await vai(p);
    assert.doesNotMatch(await p.textContent("#limiti"), /Nessuna nota letta/); await p.fill("#testo", "Un altro testo." + BIB); await vai(p); assert.match(await p.textContent("#limiti"), /Nessuna nota letta/);
  },
  async "rifare il controllo non cancella le decisioni"(p) {
    await p.fill("#testo", "Il 31 giugno 2024. Poi 15 su 60 (30%)."); await vai(p); await p.locator(".scheda select").nth(1).selectOption("bene");
    await p.fill("#testo", "Il 30 giugno 2024. Poi 15 su 60 (30%)."); await vai(p); assert.equal(await p.locator(".scheda").count(), 1);
    await p.fill("#testo", "Il 31 giugno 2024. Poi 15 su 60 (30%)."); await vai(p); assert.equal(await p.locator(".scheda select").nth(1).inputValue(), "bene");
  },
  async "tante segnalazioni e un milione di caratteri"(p) {
    await p.evaluate((t) => { document.querySelector("#testo").value = t; }, "Parola ".repeat(140000) + "\n" + Array.from({ length: 450 }, (_, i) => `Caso ${i}: 31 giugno 2024.`).join("\n")); await vai(p);
    assert.equal(await p.locator(".scheda").count(), 200); await p.click("#altre"); await p.click("#altre"); assert.equal(await p.locator(".scheda").count(), 450); assert.ok(await p.isHidden("#altre"));
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("#scarica")]); const { readFileSync } = await import("node:fs"); assert.equal(readFileSync(await d.path(), "utf8").match(/^## Errore/gm).length, 450);
  },
  async "solo con la tastiera, doppio invio compreso"(p) {
    await p.focus("#testo"); await p.keyboard.type("Il 31 giugno 2024."); for (let i = 0; i < 4 && await p.evaluate(() => document.activeElement.id !== "avvia"); i++) await p.keyboard.press("Tab");
    assert.equal(await p.evaluate(() => document.activeElement.id), "avvia"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await fatto(p); assert.equal(await p.locator(".scheda").count(), 1);
  },
  async "accessibilità, chiaro e scuro"(p) {
    if (!process.env.AXE) return "saltata";
    await p.fill("#testo", "Il 31 giugno 2024 disse «ecco. Poi Rossi (1999)." + BIB); await p.click("summary"); await vai(p);
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme }); const v = await p.evaluate(async (codice) => { (0, eval)(codice); return (await window.axe.run()).violations.map((x) => x.id + ": " + x.nodes.map((n) => n.target).join(" ")); }, (await import("node:fs")).readFileSync(process.env.AXE, "utf8"));
      assert.deepEqual(v, [], colorScheme);
    }
  },
};
let rotte = 0;
await Promise.all(Object.entries(prove).map(async ([nome, fn], i) => {
  await new Promise((r) => setTimeout(r, i * 150));
  const c = await browser.newContext({ acceptDownloads: true, bypassCSP: nome.startsWith("accessibilità") }), p = await c.newPage(), errori = []; p.on("pageerror", (e) => errori.push(e.message));
  try { await p.goto(casa); await p.waitForSelector("#avvia:enabled"); const esito = await fn(p, c); assert.deepEqual(errori, []); console.log(esito === "saltata" ? "saltata" : "ok", "-", nome); }
  catch (e) { rotte++; console.log("ROTTA -", nome, "\n  ", String(e.message).slice(0, 700)); }
  finally { await c.close(); }
}));
await browser.close(); server.close(); process.exitCode = rotte ? 1 : 0;
