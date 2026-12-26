import "./motori.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../controlli/coerenza.js";
import { creaDocumento, stessoTesto } from "../assets/documento.js";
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
  for (const t of ["30 su 40 (pari al 70%)", "45 dei 90 partecipanti (60%)", "il 30% (12 su 48)", "Su 200 intervistati, 50 (30%) dicono sì", "2 su 3 (circa il 80%)"]) assert.equal(C.percentuali([t]).length, 1, t);
  tace(C.percentuali, "45 dei 90 partecipanti (50%)", "il 25% (12 su 48)", "Su 200 intervistati, 50 (25%) dicono sì", "2 su 3 (circa il 70%)", "3 dei 10 (30% di sconto)", "0 su 0 (0%)", "15 su 60 (25%)", "2 su 3 (66%)", "2 su 3 (67%)", "2 su 3 (66,7%)", "1 su 3, pari al 33,3%", "11 su 11 (95% CI)", "15 su 60, il 10% in più", "da 5 su 10 a 6 su 10 (20% in più)");
});
test("anni in ordine inverso, ma non ISSN e pagine", () => {
  assert.equal(C.intervalli(["Durante il regno (1598-1547) si costruì."]).length, 1);
  for (const t of ["tra il 1950 e il 1940", "dal 1999 al 1989", "nato a Ferrara nel 1950 e morto a Roma nel 1940"]) assert.equal(C.intervalli([t]).length, 1, t);
  tace(C.intervalli, "tra il 1940 e il 1950", "dal 1200 al 1100 a.C.", "sceso dal 2000 al 1500 per mille".replace("1500 per mille", "1500 euro"), "nata nel 1920 e morta nel 1990", "Il regno (1547-1598).", "ISSN 1824-1576", "pp. 1230-1210", "Augusto e i Gracchi (1200-1100 a.C.)", "tel. 1999-1888", "cod. 1999-1888-22");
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
test("riviste ed enti non sono autori", () => { const d = creaDocumento("Su Nature (2024) si legge. In Physical Review Letters (2026) pure. Secondo loro (NBER, 2026) no. Lo dice Mario Bianchi (2020)." + BIB); assert.deepEqual(titoli(C.citazioni(d.corpo, d.bibliografia)), ["Manca in bibliografia: Bianchi 2020"]); });
test("dopo un titolo di Word la bibliografia è finita", () => { const t = "Testo." + BIB + "\nPostfazione\nQuesto paragrafo lungo non è una voce."; assert.equal(creaDocumento(t).bibliografia.length > 2, true); assert.equal(creaDocumento(t, [], ["Postfazione"]).bibliografia.length, 2); });
test("le note seguono il file finché il testo è quello", () => { assert.ok(stessoTesto("a\nb\nc", "a\nb corretto\nc")); assert.ok(!stessoTesto("a\nb\nc", "x")); assert.ok(!stessoTesto("", "x")); });
test("un libro intero e testi anomali in poco tempo", () => { for (const t of ["Abcdef Ghilmn ".repeat(4e4), "De Rossi e Bianchi ".repeat(3e4) + BIB, "(".repeat(2e5), "15 su ".repeat(5e4), "a".repeat(3e5), "nato a a a a ".repeat(3e4), Array.from({ length: 4e4 }, (_, i) => "di N" + [...String(i + 1e5)].map((c) => "abcdefghil"[c]).join("")).join(" ")]) { const a = Date.now(); C.controlla(creaDocumento(t)); assert.ok(Date.now() - a < 5000, t.slice(0, 20) + (Date.now() - a)); } });
test("i dati della bibliografia non entrano nella coerenza del testo", () => {
  assert.deepEqual(C.controlla(creaDocumento("Testo semplice senza problemi." + BIB + "\nRossi, M. (2001). Il regno 1598-1547 visto da vicino. Roma: Carocci.")).segnalazioni, []);
});
test("note: rinvio iniziale e autore mancante", () => {
  const s = C.controlla(creaDocumento("Testo." + BIB, ["Ivi, p. 3.", "ROSSI, Mario, Il libro, Roma, 1999."])).segnalazioni;
  assert.deepEqual(titoli(s), ["La prima nota è un rinvio", "Citato in nota, manca in bibliografia: ROSSI"]);
});
test("rispetta il contratto, anche con testo vuoto", () => { for (const t of ["", "Il 31 giugno 2024."]) assert.deepEqual(verifica(C.controlla(creaDocumento(t))), []); });

test("quote dette a parole", () => {
  assert.equal(C.quote(["Le risposte valide sono state 192. Tra queste, 48 (il 35%) sono di ragazzi."]).length, 1);
  assert.equal(C.quote(["Sono state censite 360 piante. Di queste 36, circa una su cinque, sono malate."]).length, 1);
  tace(C.quote, "Le risposte valide sono state 192. Tra queste, 48 (il 25%) sono di ragazzi.", "Sono 80 panificatori, 52 dei quali da fuori: il 65% del totale.", "Le vendite sono 300, il 20% in più dell'anno prima, quando erano 250.");
});
test("nascita e morte dette in due modi", () => {
  assert.equal(C.nasciteMorti(["Chi era Amedeo Corradengo? Nato a Savona nel 1897, tipografo.", "Amedeo Corradengo (1899-1971) è poco noto."]).length, 1);
  assert.deepEqual(C.nasciteMorti(["Amedeo Corradengo, nato a Savona nel 1899, tipografo.", "Amedeo Corradengo (1899-1971) è poco noto."]), []);
  assert.deepEqual(C.nasciteMorti(["Amedeo Corradengo (1899-1971) ebbe un figlio, nato nel 1925."]), []);
});
test("altri casi trovati alla cieca", () => {
  assert.equal(C.date(["Il giorno 9 ottobre 2024, giovedì, alle ore 20.45."]).length, 1);
  tace(C.date, "Il giorno 9 ottobre 2024, mercoledì, alle ore 20.45.", "Il 9 ottobre 2024, giovedì 10 e venerdì 11.");
  tace(C.intervalli, "Archivio di Stato, buste 1204-1198.");
  assert.equal(C.nomi(["L'ingegner Santacroce illustra i preventivi. Poi Santacroce risponde. L'ingegner Santacrocce saluta."]).length, 1);
});

test("quote, età e parole ripetute: secondo giro alla cieca", () => {
  assert.equal(C.quote(["Il raccolto è stato di 5.000 quintali, contro i 4.000 dell'anno prima: l'aumento, pari al 20 per cento, sorprende."]).length, 1);
  assert.equal(C.quote(["Prima si spendevano 400 euro al mese. Adesso siamo a 320: la metà in meno."]).length, 0, "«la metà in meno» non è una forma che leggiamo");
  assert.equal(C.quote(["Sono partiti 500 questionari. Ne sono rientrati 350: ha dunque risposto il 65% del campione."]).length, 1);
  tace(C.quote, "Il raccolto è stato di 5.000 quintali, contro i 4.000 dell'anno prima: l'aumento, pari al 25 per cento, sorprende.", "La torre costa 6 euro, 3 per i ragazzi: la metà.", "Sono partiti 500 questionari. Ne sono rientrati 350: ha dunque risposto il 70% del campione.");
  assert.equal(C.eta(["Era nato nel 1937 a Cento. Nel 1967, appena compiuti i vent'anni, vinse il concorso."]).length, 1);
  tace(C.eta, "Era nato nel 1937 a Cento. Nel 1957, appena compiuti i vent'anni, vinse il concorso.", "Era nato nel 1937 a Cento. Nel 1967 la figlia, appena compiuti i vent'anni, partì.", "Il conte Ugo I (1268-1331) e poi il nipote Ugo II, che vi morì nel 1374.");
  assert.equal(C.forma(["La torta torta si siede."]).length, 1);
  tace(C.forma, "Camminava piano piano lungo i muri.", "Ciò che è è, disse il giudice.");
});
test("molti nomi diversi: resta veloce", () => {
  const lettere = "abcdefghilmnoprstuvz", nome = (i) => "M" + [0, 1, 2, 3, 4, 5].map((k) => lettere[(i * 7 + k * k * 3 + Math.floor(i / 20 ** (k % 4))) % 20]).join("");
  const t = Date.now(); C.nomi([Array.from({ length: 20000 }, (_, i) => "vide " + nome(i)).join(" ")]); assert.ok(Date.now() - t < 5000);
});
