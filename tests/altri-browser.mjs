/*
 * La pagina vera in Firefox e in WebKit (il motore di Safari), con il protocollo WebDriver e senza dipendenze.
 * GUIDA=/percorso/geckodriver NAVIGATORE=/percorso/firefox node tests/altri-browser.mjs firefox [cartella-foto]
 * GUIDA=/usr/bin/WebKitWebDriver NAVIGATORE=/percorso/MiniBrowser xvfb-run node tests/altri-browser.mjs webkit [cartella-foto]
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { servi } from "../strumenti/servi.mjs";
const [quale, foto] = process.argv.slice(2), porta = 4500 + (process.pid % 400), base = `http://127.0.0.1:${porta}`;
const server = await servi(0), casa = `http://127.0.0.1:${server.address().port}/`;
const guida = spawn(process.env.GUIDA, [`--port=${porta}`], { stdio: "ignore" }), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function chiama(metodo, via, corpo) {
  const r = await fetch(base + via, { method: metodo, headers: { "content-type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined }), j = await r.json();
  if (j.value?.error) throw new Error(`${via}: ${j.value.error} ${j.value.message}`); return j.value;
}
const TESTO = "Il convegno si tenne martedì 26 dicembre 2026. Hanno risposto 15 iscritti su 60 (30%), e Moravia lo racconta (Eco 1978).\nIl prodotto è sicuro e costa 1.300 euro. Firmato: Ottavia Sgarbozza.\nBibliografia\nEco, U. (1977). Come si fa una tesi di laurea. Milano: Bompiani.\nRossi, M. (2099). Un libro inventato. Roma: Nessuno.";
const ORIGINALE = TESTO.replace("è sicuro", "non è sicuro").replace("1.300", "1.200").replace("Sgarbozza", "Sgarbossa");
const scarichi = await mkdtemp(join(tmpdir(), "vero-"));
let s;
try {
  for (let i = 0; i < 50; i++) { try { await chiama("GET", "/status"); break; } catch { await pausa(200); } }
  const opzioni = quale === "firefox" ? { "moz:firefoxOptions": { binary: process.env.NAVIGATORE, args: ["-headless"], prefs: { "browser.download.folderList": 2, "browser.download.dir": scarichi, "browser.download.useDownloadDir": true } } } : { "webkitgtk:browserOptions": { binary: process.env.NAVIGATORE, args: ["--automation"] } };
  const aperta = await chiama("POST", "/session", { capabilities: { alwaysMatch: opzioni } }); s = "/session/" + aperta.sessionId;
  console.log(aperta.capabilities.browserName, aperta.capabilities.browserVersion);
  const js = (script, ...args) => chiama("POST", s + "/execute/sync", { script, args });
  const fino = async (script, sec, che) => { for (let i = 0; i < sec * 5; i++) { if (await js("return " + script)) return; await pausa(200); } throw new Error(`${che}: ${await js("return document.querySelector('#avanzamento').textContent")}`); };
  const elemento = async (css) => Object.values(await chiama("POST", s + "/element", { using: "css selector", value: css }))[0];
  const clic = async (css) => chiama("POST", `${s}/element/${await elemento(css)}/click`, {});
  await chiama("POST", s + "/url", { url: casa });
  await fino("!document.querySelector('#avvia').disabled", 15, "la pagina non parte");
  await js("window.guai=[];addEventListener('error',e=>guai.push(e.message));addEventListener('unhandledrejection',e=>guai.push(String(e.reason)))");
  await js("for(const d of document.querySelectorAll('details'))d.open=true;for(const [k,v] of Object.entries(arguments[0])){const e=document.querySelector(k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}", { "#testo": TESTO, "#originale": ORIGINALE });
  const da = Date.now(); await clic("#avvia"); await fino("document.querySelector('#avanzamento').textContent==='Fatto.'", 90, "il controllo non finisce");
  const titoli = await js("return [...document.querySelectorAll('.scheda h3')].map(x=>x.textContent)");
  for (const atteso of ["Giorno della settimana sbagliato", "Percentuale che non torna", "Anno diverso in bibliografia: Eco 1978", "Numero diverso: 1.200", "Negazione cambiata", "Nome diverso: Sgarbossa → Sgarbozza"]) assert.ok(titoli.some((t) => t.startsWith(atteso)), `manca «${atteso}» in ${titoli}`);
  console.log("controllo e confronto:", titoli.length, "segnalazioni,", Date.now() - da, "ms");
  assert.ok(await js("return document.documentElement.scrollWidth<=innerWidth"), "la pagina esce dallo schermo");
  await js("const e=document.querySelector('.scheda select');e.value='corretto';e.dispatchEvent(new Event('change',{bubbles:true}));const f=document.querySelector('#firma');f.value='Prova';f.dispatchEvent(new Event('input',{bubbles:true}));window.scaricati=[];const o=URL.createObjectURL;URL.createObjectURL=b=>{scaricati.push(b);return o.call(URL,b)}");
  await clic("#scarica"); await js("window.testoRapporto='';scaricati[0]?.text().then(t=>testoRapporto=t)"); await pausa(400);
  // Firefox isola gli script di prova dalla pagina: lì si legge il file scaricato davvero.
  const file = (await readdir(scarichi))[0], rapporto = file ? await readFile(join(scarichi, file), "utf8") : await js("return testoRapporto");
  assert.match(rapporto, /Prova/, "il rapporto scaricato non ha la firma"); console.log("rapporto firmato e scaricato");
  for (const f of (process.env.FILE || "").split(":").filter(Boolean)) {
    await chiama("POST", `${s}/element/${await elemento("#file-testo")}/value`, { text: f });
    const nome = f.split("/").at(-1); await fino(`document.querySelector('#stato-testo').textContent.startsWith(${JSON.stringify(nome)})&&!/^.*lettura|leggo/i.test(document.querySelector('#stato-testo').textContent)`, 25, "file " + nome);
    console.log(await js("return document.querySelector('#stato-testo').textContent"));
  }
  if (process.env.IA) { // il rilevatore: scarica 340 MB da Hugging Face. IA=/percorso/testo.txt con dentro un passaggio scritto da un'IA
    await js("const e=document.querySelector('#testo');e.value=arguments[0];e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#originale').value='';document.querySelector('#ia').checked=true", await readFile(process.env.IA, "utf8"));
    const via = Date.now(); await clic("#avvia"); await pausa(500); await fino("document.querySelector('#avanzamento').textContent==='Fatto.'", 200, "il rilevatore non finisce");
    const visti = await js("return [...document.querySelectorAll('.scheda')].map(x=>x.querySelector('h3').textContent+' | '+x.querySelector('blockquote').textContent.slice(0,90))");
    console.log("rilevatore:", visti, Date.now() - via, "ms"); assert.ok(visti.some((t) => /Sembra scritto da un'IA/.test(t)), await js("return document.querySelector('#limiti').textContent"));
  }
  if (foto) await writeFile(join(foto, quale + ".png"), Buffer.from(await chiama("GET", s + "/screenshot"), "base64"));
  assert.deepEqual(await js("return guai"), []); console.log(quale + ": riuscito");
} finally { if (s) await chiama("DELETE", s).catch(() => {}); guida.kill(); server.close(); }
