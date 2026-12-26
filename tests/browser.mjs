// Prova la pagina vera in Chrome. Serve playwright-core: PLAYWRIGHT=/percorso/playwright-core node tests/browser.mjs [cartella-foto]
import { createRequire } from "node:module";
import { join } from "node:path";
import assert from "node:assert/strict";
import { servi } from "../strumenti/servi.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright-core");
const foto = process.argv[2], server = await servi(0), casa = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome" });
const TESTO = `Il convegno si tenne martedì 26 dicembre 2026. Hanno risposto 15 iscritti su 60 (30%), e Moravia lo racconta (Eco 1978).
Il prodotto è sicuro e costa 1.300 euro.
Bibliografia
Eco, U. (1977). Come si fa una tesi di laurea. Milano: Bompiani.
Rossi, M. (2099). Un libro <img src=x onerror=alert(1)> inventato. Roma: Nessuno.`;
let prove = 0;
try {
  for (const [nome, vista, scuro] of [["computer", { width: 1280, height: 900 }, "light"], ["telefono", { width: 360, height: 740 }, "dark"]]) {
    const p = await (await browser.newContext({ viewport: vista, colorScheme: scuro, acceptDownloads: true })).newPage(), errori = [], fuori = [];
    p.on("pageerror", (e) => errori.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errori.push(m.text()); }); p.on("dialog", (d) => { errori.push("dialogo"); d.dismiss(); });
    await p.route((u) => !u.href.startsWith(casa), (r) => { fuori.push(r.request().url()); const u = r.request().url();
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: u.includes("crossref") ? '{"message":{"items":[]}}' : u.includes("openlibrary") ? '{"docs":[]}' : "{}" }); });
    const largo = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nome + ": la pagina esce dallo schermo");
    await p.goto(casa); await largo(); if (foto) await p.screenshot({ path: join(foto, nome + "-inizio.png"), fullPage: true });
    await p.click("#avvia"); assert.match(await p.textContent("#avanzamento"), /Incolla un testo/);
    await p.fill("#testo", TESTO); await p.click("summary"); await p.fill("#originale", TESTO.replace("è sicuro", "non è sicuro").replace("1.300", "1.200"));
    await p.click("#avvia"); await p.waitForFunction(() => document.querySelector("#avanzamento").textContent === "Fatto.", null, { timeout: 60000 });
    const titoli = await p.locator(".scheda h3").allTextContents();
    for (const atteso of ["Giorno della settimana sbagliato", "Percentuale che non torna", "Anno diverso in bibliografia: Eco 1978", "Numero diverso: 1.200", "Negazione cambiata"]) assert.ok(titoli.some((t) => t.startsWith(atteso)), `${nome}: manca «${atteso}» in ${titoli}`);
    assert.deepEqual(fuori, [], "senza il consenso non parte nulla"); await largo();
    await p.check("#online"); await p.click("#avvia"); await p.waitForFunction(() => document.querySelector("#avanzamento").textContent === "Fatto.", null, { timeout: 90000 });
    assert.ok((await p.locator(".scheda h3").allTextContents()).filter((t) => t === "Fonte non trovata").length === 2); assert.ok(fuori.length > 0);
    assert.ok(!fuori.some((u) => decodeURIComponent(u).includes("convegno")), "ai cataloghi va solo la bibliografia");
    assert.equal(await p.locator("#rapporto img").count(), 0); await largo();
    await p.locator(".scheda select").first().selectOption("corretto"); await p.fill("#firma", "Prova");
    const [d] = await Promise.all([p.waitForEvent("download"), p.click("#scarica")]); assert.equal(d.suggestedFilename(), "rapporto-di-controllo.md");
    if (foto) await p.screenshot({ path: join(foto, nome + "-rapporto.png"), fullPage: true });
    if (process.env.FILE_REV) for (const f of ["tesi-di-prova.docx", "tesi-di-prova.pdf"]) {
      await p.setInputFiles("#file-testo", join(process.env.FILE_REV, f)); await p.waitForFunction((x) => document.querySelector("#stato-testo").textContent.startsWith(x + ": letto"), f, { timeout: 20000 });
      console.log(nome, await p.textContent("#stato-testo"));
    }
    assert.deepEqual(errori, [], nome); prove++;
  }
  console.log(`${prove} giri su 2 riusciti`);
} finally { await browser.close(); server.close(); }
