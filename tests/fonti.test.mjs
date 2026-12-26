import { imposta, rispondi } from "./motori.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { controlla, semplice, traduci } from "../controlli/fonti.js";
import { creaDocumento } from "../assets/documento.js";
import { verifica } from "../assets/contratto.js";
import { inFila, sintesi, inTesto } from "../assets/rapporto.js";

const VOCE = "Eco, U. (1977). Come si fa una tesi di laurea. Milano: Bompiani.", DOC = creaDocumento("Testo.\nBibliografia\n" + VOCE);
const vuoti = { "api.crossref.org/works?": rispondi({ message: { items: [] } }), "googleapis.com": rispondi({}), "openlibrary.org": rispondi({ docs: [] }) };
test("trovata nei cataloghi: nessuna segnalazione", async () => {
  imposta({ ...vuoti, "googleapis.com": rispondi({ items: [{ volumeInfo: { title: "Come si fa una tesi di laurea", authors: ["Umberto Eco"], publishedDate: "1977" } }] }) });
  const r = await controlla(DOC); assert.deepEqual(verifica(r), []); assert.deepEqual(r.segnalazioni, []); assert.match(r.sintesi, /1 trovate/);
});
test("non trovata: dubbio, mai errore, con i link per cercarla", async () => {
  imposta(vuoti); const [s] = (await controlla(DOC)).segnalazioni;
  assert.equal(s.livello, "dubbio"); assert.ok(s.link.some((l) => l.url.includes("opac.sbn.it")));
});
test("catalogo muto: non lo sappiamo, controllo a metà", async () => {
  imposta({ ...vuoti, "api.crossref.org": rispondi({}, 500), "googleapis.com": rispondi({}, 500) });
  const r = await controlla(DOC); assert.equal(r.stato, "a-meta"); assert.deepEqual(r.segnalazioni, []); assert.ok(r.limiti.some((l) => l.startsWith("Non sappiamo")));
});
test("dato non confermato: dice quale e per quale voce", async () => {
  imposta({ ...vuoti, "openlibrary.org": rispondi({ docs: [{ title: "Come si fa una tesi di laurea", author_name: ["Umberto Eco"], first_publish_year: 1989, publish_year: [1989], key: "/w" }] }) });
  const r = await controlla(DOC); assert.deepEqual(r.segnalazioni, []); assert.ok(r.limiti.some((l) => /non abbiamo controllato l'anno 1977.*«Eco, U/.test(l)), r.limiti.join("|"));
});
test("senza bibliografia lo dice", async () => { const r = await controlla(creaDocumento("Solo testo.")); assert.equal(r.stato, "non-riuscito"); assert.deepEqual(verifica(r), []); });
test("articolo ritirato: errore", () => { const r = traduci([VOCE], [{ state: "rosso", retracted: true, found: "Risulta ritirato." }], 1); assert.equal(r.segnalazioni[0].livello, "errore"); assert.match(r.sintesi, /0 non trovate.*1 ritirata/); });
test("dall'HTML dei cataloghi escono solo testo e link http", () => {
  const r = semplice('Vedi <a href="https://x.it/?a=1&amp;b=2" onclick="x()"><b>Titolo &lt;img&gt;</b></a> <a href="javascript:alert(1)">no</a><script>');
  assert.deepEqual(r.link, [{ testo: "Titolo <img>", url: "https://x.it/?a=1&b=2" }]); assert.equal(r.testo, "Vedi Titolo <img> no");
});
test("il rapporto dice che cosa manca e chi ha firmato", async () => {
  imposta(vuoti); const risultati = [await controlla(DOC)], saltati = ["Confronto con l'originale"];
  assert.match(sintesi(risultati, saltati).avvisi.join(), /Non eseguito: Confronto/);
  const t = inTesto({ risultati, saltati, decisioni: { [inFila(risultati)[0].chiave]: "bene" }, firma: " Anna\nBianchi " });
  assert.match(t, /Rivisto da: Anna Bianchi\nDecisioni ancora da prendere: 0/); assert.match(t, /Decisione: Va bene così/); assert.match(t, /Che cosa non è stato controllato/);
  assert.match(inTesto({ risultati: [], saltati }), /nessuno ha ancora firmato/);
});
