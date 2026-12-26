import "./motori.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../controlli/coerenza.js";
import { creaDocumento } from "../assets/documento.js";
import { verifica } from "../assets/contratto.js";

const titoli = (s) => s.map((x) => x.titolo);
const tace = (fn, ...righe) => righe.forEach((r) => assert.deepEqual(titoli(fn([r])), [], r));

test("date che non esistono e giorni sbagliati", () => {
  assert.equal(C.date(["Il 31 giugno 2024 nacque."])[0].livello, "errore");
  assert.equal(C.date(["Il 29 febbraio 2023."]).length, 1);
  assert.equal(C.date(["Consegna il 30/02/2024."]).length, 1);
  assert.match(C.date(["Si apre martedì 26 dicembre 2026."])[0].prova, /era sabato/);
});
test("date giuste o ambigue: silenzio", () => tace(C.date, "Sabato 26 dicembre 2026 si apre.", "Il 29 febbraio 2024.", "Il 29 febbraio di ogni quattro anni.", "Il 1º maggio 1945.", "Release 12/25/2024.", "Versione 31.02.2024.1", "Lunedi' 28 dicembre 2026", "lunedì, 28 dicembre 2026", "Il 5 maggio 1821"));
test("percentuali", () => {
  assert.match(C.percentuali(["Hanno risposto 15 su 60 (30%)."])[0].prova, /25%/);
  assert.equal(C.percentuali(["15 studenti su 60, pari al 30%"]).length, 1);
  assert.equal(C.percentuali(["1.200 su 4.800, cioè il 20 per cento"]).length, 1);
  tace(C.percentuali, "15 su 60 (25%)", "2 su 3 (66%)", "2 su 3 (67%)", "2 su 3 (66,7%)", "1 su 3, pari al 33,3%", "11 su 11 (95% CI)", "15 su 60, il 10% in più", "da 5 su 10 a 6 su 10 (20% in più)");
});
test("anni in ordine inverso, ma non ISSN e pagine", () => {
  assert.equal(C.intervalli(["Durante il regno (1598-1547) si costruì."]).length, 1);
  tace(C.intervalli, "Il regno (1547-1598).", "ISSN 1824-1576", "pp. 1230-1210", "Augusto e i Gracchi (1200-1100 a.C.)", "tel. 1999-1888", "cod. 1999-1888-22");
});
test("la stessa persona con date diverse", () => {
  assert.match(C.vite(["Alberto Moravia (1907-1990) scrisse.", "Alberto Moravia (1907-1991) morì."])[0].prova, /1907-1990/);
  assert.deepEqual(C.vite(["Alberto Moravia (1907-1990).", "Alberto Moravia (1907–1990)."]), []);
});
test("nomi quasi uguali", () => {
  const base = "Qui parla Calvino spesso. Poi torna Calvino ancora. Infine scrive Calvino sempre.";
  assert.equal(C.nomi([base + " Lo dice Calvimo stesso."]).length, 1);
  tace(C.nomi, base + " Lo dice Calvini stesso.", base + " Lo dice Salvino stesso.", "Qui c'è Calvino e là Calvimo.", "Con i Turchi, dei Turchi, tra i Turchi, in Turchia.");
});
test("unaLettera", () => { assert.ok(C.unaLettera("calvino", "calvimo")); assert.ok(C.unaLettera("calvino", "clavino")); assert.ok(C.unaLettera("calvino", "calvinno")); assert.ok(!C.unaLettera("calvino", "calvino")); assert.ok(!C.unaLettera("calvino", "calimno")); });
test("forma", () => {
  assert.deepEqual(titoli(C.forma(["Ha visto il il cane e «disse."])), ["Parola ripetuta: il il", "Manca la chiusura »"]);
  assert.deepEqual(C.forma(["Scrisse: «Caro amico,", "ti saluto»."]), []); // citazione su due paragrafi
  tace(C.forma, "Via via, piano piano.", "a) primo (secondo)", "«Sì», disse (forse).");
});
const BIB = "\nBibliografia\nEco, U. (1977). Come si fa una tesi di laurea. Milano: Bompiani.\nDe Mauro, T. (1963). Storia linguistica dell'Italia unita. Bari: Laterza.";
test("citazioni nel testo e bibliografia", () => {
  const d = creaDocumento("Lo dice bene (Eco 1978, p. 3).\nAnche Rossi (2019) lo sostiene.\nE poi (De Mauro, 1963; Eco 1977: 12). La legge (Roma 1999)." + BIB);
  assert.equal(d.bibliografia.length, 2); assert.equal(d.corpo.length, 3);
  assert.deepEqual(titoli(C.citazioni(d.corpo, d.bibliografia)).sort(), ["Anno diverso in bibliografia: Eco 1978", "Manca in bibliografia: Rossi 2019"]);
});
test("i dati della bibliografia non entrano nella coerenza del testo", () => {
  assert.deepEqual(C.controlla(creaDocumento("Testo semplice senza problemi." + BIB + "\nRossi, M. (2001). Il regno 1598-1547 visto da vicino. Roma: Carocci.")).segnalazioni, []);
});
test("note: rinvio iniziale e autore mancante", () => {
  const s = C.controlla(creaDocumento("Testo." + BIB, ["Ivi, p. 3.", "ROSSI, Mario, Il libro, Roma, 1999."])).segnalazioni;
  assert.deepEqual(titoli(s), ["La prima nota è un rinvio", "Citato in nota, manca in bibliografia: ROSSI"]);
});
test("rispetta il contratto, anche con testo vuoto", () => { for (const t of ["", "Il 31 giugno 2024."]) assert.deepEqual(verifica(C.controlla(creaDocumento(t))), []); });
