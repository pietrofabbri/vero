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
const titoli = async (a, b, l) => (await vai(a, b, l)).segnalazioni.map((s) => s.titolo);
test("nomi cambiati e citazioni ritoccate", async () => {
  assert.deepEqual(await titoli("Ne parla la direttrice Ivana Corbelli.", "Ne parla la direttrice Ivana Cordelli."), ["Nome diverso: Corbelli → Cordelli"]);
  assert.deepEqual(await titoli("Il convegno si tiene ogni anno a Lubiana.", "Il convegno si tiene ogni anno a Zagabria."), ["Nome diverso: Lubiana → Zagabria"]);
  assert.deepEqual(await titoli("Disse: «Le carte sono chiare, anche se incomplete».", "Disse: «Le carte sono chiare e complete»."), ["Citazione ritoccata"]);
  assert.deepEqual(await titoli("«Non mi aspettavo tanta gente», ha detto la cuoca.", "La cuoca: “Non mi aspettavo tanta gente”."), []);
});
test("detto in un altro modo: silenzio", async () => {
  for (const [a, b] of [["Lasciate riposare per almeno 30 minuti.", "Lasciate riposare per almeno mezz'ora."], ["Il traghetto delle 16:20 è in orario.", "Il traghetto delle 16.20 è in orario."], ["Hanno donato 5.400 euro.", "Hanno donato € 5.400."],
    ["La multa è di 210.000 euro.", "La multa è di 210mila euro."], ["Lo scaffale deve essere ancorato al muro.", "È obbligatorio ancorare lo scaffale al muro."]]) assert.deepEqual(await titoli(a, b), [], b);
});
test("le equivalenze non coprono i cambiamenti veri", async () => {
  assert.deepEqual(await titoli("Nessuna modifica dal 1 novembre 2026.", "Nessuna modifica dal 1 novembre 2025."), ["Data diversa: 1 novembre 2026 → 1 novembre 2025"]);
  assert.deepEqual(await titoli("Il viaggio dura circa 25 minuti.", "Il viaggio dura 25 minuti."), ["Precisazione tolta: circa 25 minuti → 25 minuti"]);
  assert.deepEqual(await titoli("L'azienda può rinviare la consegna.", "L'azienda deve rinviare la consegna."), ["Possibilità o obbligo cambiati"]);
  assert.equal((await titoli("Costa 72 €.", "Costa 72 $.")).length, 1);
});

test("secondo giro alla cieca: frasi riscritte da capo", async () => {
  for (const [a, b] of [["L'udienza, fissata per il 6 febbraio, è stata rinviata al 20 dello stesso mese.", "L'udienza è slittata dal 6 al 20 febbraio."], ["Si ottengono circa ventiquattro pezzi.", "Si ottengono circa due dozzine di pezzi."], ["Il cinema chiuse nell'inverno dell'81.", "Il cinema chiuse nell'inverno del 1981."],
    ["Il primo raccolto arriva dopo due mesi.", "Per il primo raccolto passano due mesi."], ["Nessuno la salutò.", "Non la salutò nessuno."]]) assert.deepEqual(await titoli(a, b), [], b);
  assert.deepEqual(await titoli("L'ultimo tratto non è difficile, ma dopo la pioggia diventa scivoloso.", "L'ultima parte, scivolosa dopo la pioggia, è difficile."), ["Negazione cambiata"]);
  assert.deepEqual(await titoli("Circa un terzo dei partecipanti ha smesso.", "Un terzo dei partecipanti ha smesso."), ["Precisazione cambiata: Circa un terzo → Un terzo"]);
});
test("terzo giro: misure dette in un altro modo", async () => {
  for (const [a, b] of [
    ["L'acqua è alta un metro e dieci.", "La profondità dell'acqua è di 1,10 metri."],
    ["Il viaggio è durato due anni e mezzo.", "Il viaggio è durato trenta mesi."],
    ["Il concerto comincia alle 20.45.", "Il concerto comincia alle nove meno un quarto di sera."],
    ["Unite 150 grammi di farina.", "Unite un etto e mezzo di farina."],
    ["Le prove sono riuscite in otto casi su dieci.", "Le prove sono riuscite nell'80 per cento dei casi."],
    ["Il Comune lo concede per trent'anni.", "Il Comune lo concede per tre decenni."],
    ["I viveri arrivano ogni quindici giorni.", "I viveri arrivano ogni due settimane."],
    ["L'accordo è firmato il 1º febbraio.", "L'accordo è firmato il primo febbraio."],
  ]) assert.deepEqual((await vai(a, b)).segnalazioni.map((s) => s.titolo), [], a);
  for (const [a, b] of [
    ["L'acqua è alta un metro e dieci.", "La profondità dell'acqua è di 1,20 metri."],
    ["Il viaggio è durato due anni e mezzo.", "Il viaggio è durato ventotto mesi."],
    ["Il concerto comincia alle 20.45.", "Il concerto comincia alle dieci meno un quarto di sera."],
    ["Le prove sono riuscite in otto casi su dieci.", "Le prove sono riuscite nel 70 per cento dei casi."],
    ["Il Comune lo concede per trent'anni.", "Il Comune lo concede per quattro decenni."],
  ]) assert.ok((await vai(a, b)).segnalazioni.length, a);
});
test("obblighi e permessi detti con altre parole", async () => {
  const quanti = async (a, b) => (await vai(a, b)).segnalazioni.length;
  assert.ok(await quanti("La cuffia è obbligatoria per tutti i bambini.", "Tutti i bambini possono indossare la cuffia."));
  assert.ok(await quanti("Il casco è obbligatorio per tutto il percorso.", "Per tutto il percorso è consigliato il casco."));
  assert.equal(await quanti("Non è permesso tuffarsi dal lato corto.", "Dal lato corto è vietato tuffarsi."), 0);
  assert.equal(await quanti("Non occorre concimare le piante adulte ogni anno.", "Concimare ogni anno le piante adulte è superfluo."), 0);
});
