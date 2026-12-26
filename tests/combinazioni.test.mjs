import "./motori.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadPyodide } from "../motori/pyodide/pyodide.mjs";
import { avvia } from "../motori/text-integrity/avvia.js";
import { controlla as coerenza } from "../controlli/coerenza.js";
import { controlla as confronto } from "../controlli/confronto.js";
import { creaDocumento } from "../assets/documento.js";
import { BIBLIOGRAFIA, COERENZA, CONFRONTO, RISCRITTE, TRANQUILLE } from "./casi.mjs";

const py = await avvia({ loadPyodide, indexURL: fileURLToPath(new URL("../motori/pyodide/", import.meta.url)), leggi: (f) => readFile(new URL("../motori/text-integrity/" + f, import.meta.url), "utf8") });
const confronta = async (a, b) => (await confronto(a, b, "it", async (d) => py(d.originale, d.modificato, d.lingua, d.maxPolarita))).segnalazioni.map((s) => s.titolo);
const legge = (righe) => coerenza(creaDocumento([...righe, ...BIBLIOGRAFIA].join("\n"))).segnalazioni.map((s) => s.titolo);

/** Tutti i gruppi di k elementi. */
function gruppi(v, k) { return k === 0 ? [[]] : v.flatMap((x, i) => gruppi(v.slice(i + 1), k - 1).map((g) => [x, ...g])); }
/** Ogni abilità del gruppo si vede una volta sola, e nient'altro si accende. */
function difetti(titoli, gruppo, tavola) {
  const resto = [...titoli], d = [];
  for (const a of gruppo) { const i = resto.findIndex((t) => tavola[a].segno.test(t)); if (i < 0) d.push("sfugge " + a); else resto.splice(i, 1); }
  return d.concat(resto.map((t) => "in più: " + t));
}
const errori = [];
const raccogli = (dove, d, testo) => { if (d.length) errori.push(`${dove}: ${d.join("; ")} | ${testo}`); };
const esito = (n) => { const e = errori.splice(0); assert.equal(e.length, 0, `${e.length} su ${n}\n` + e.slice(0, 12).join("\n")); };

test("coerenza: ogni caso da solo, sbagliato e giusto", () => {
  let n = 0;
  for (const a in COERENZA) for (const [male, bene] of COERENZA[a].casi) { raccogli(a, difetti(legge([male]), [a], COERENZA), male); raccogli(a + " giusto", difetti(legge([bene]), [], COERENZA), bene); n += 2; }
  for (const t of TRANQUILLE) { raccogli("tranquilla", difetti(legge([t]), [], COERENZA), t); n++; }
  esito(n);
});
for (const k of [2, 3, 4, 9]) test(`coerenza: a gruppi di ${k}, nello stesso paragrafo e in paragrafi diversi`, () => {
  let n = 0;
  for (const g of gruppi(Object.keys(COERENZA), k)) for (let giro = 0; giro < (k === 9 ? 12 : 3); giro++) {
    const scelti = g.map((a, i) => COERENZA[a].casi[(giro + i) % COERENZA[a].casi.length]), ordine = giro % 2 ? [...scelti].reverse() : scelti, quieta = TRANQUILLE[(n + giro) % TRANQUILLE.length];
    for (const righe of [ordine.map((c) => c[0]), [[quieta, ...ordine.map((c) => c[0])].join(" ")]]) { raccogli(g.join("+"), difetti(legge(righe), g, COERENZA), righe.join(" ⏎ ")); n++; }
    const giuste = [[...ordine.map((c) => c[1]), quieta].join(" ")]; raccogli(g.join("+") + " giusti", difetti(legge(giuste), [], COERENZA), giuste[0]); n++;
  }
  esito(n);
});

test("confronto: ogni caso da solo, e le riscritture", async () => {
  let n = 0;
  for (const a in CONFRONTO) for (const [x, y] of CONFRONTO[a].casi) { raccogli(a, difetti(await confronta(x, y), [a], CONFRONTO), `${x} → ${y}`); raccogli(a + " rovesciato", difetti(await confronta(y, x), [a], CONFRONTO), `${y} → ${x}`); n += 2; }
  for (const [x, y] of RISCRITTE) { raccogli("riscritta", difetti(await confronta(x, y), [], CONFRONTO), `${x} → ${y}`); raccogli("riscritta", difetti(await confronta(y, x), [], CONFRONTO), `${y} → ${x}`); n += 2; }
  esito(n);
});
for (const k of [2, 3, 8]) test(`confronto: a gruppi di ${k}, tra frasi rimaste uguali e riscritte`, async () => {
  let n = 0;
  const tutte = Object.keys(CONFRONTO);
  for (const g of gruppi(tutte, k)) for (let giro = 0; giro < (k === 8 ? 12 : 2); giro++) {
    const cambia = tutte.map((a, i) => [CONFRONTO[a].casi[(giro + i) % CONFRONTO[a].casi.length], g.includes(a)]), r = RISCRITTE[(n + giro) % RISCRITTE.length];
    const prima = [...cambia.map(([c]) => c[0]), r[0]].join(" "), dopo = [...cambia.map(([c, si]) => (si ? c[1] : c[0])), r[1]].join(" ");
    raccogli(g.join("+"), difetti(await confronta(prima, dopo), g, CONFRONTO), dopo); n++;
  }
  esito(n);
});

test("confronto: tutti i cambiamenti possibili dentro una frase sola", async () => {
  const pezzi = { data: ["14 marzo 2025", "14 maggio 2025"], orario: ["19:45", "17:45"], nome: ["Sgarbossa", "Sgarbozza"], obbligo: ["può consegnare", "deve consegnare"], precisazione: ["almeno 40", "al massimo 40"], negazione: ["e non paga", "e paga"], numero: ["1.250 euro", "1.520 euro"], citazione: ["aule, porte e finestre nuove", "aule, porte e finestre vecchie"] };
  const frase = (g) => { const v = (a) => pezzi[a][g.includes(a) ? 1 : 0]; return `Il ${v("data")}, alle ${v("orario")}, Ottavia ${v("nome")} ${v("obbligo")} ${v("precisazione")} firme ${v("negazione")} i ${v("numero")} di deposito, perché servono «${v("citazione")}».`; };
  let n = 0;
  for (let k = 0; k <= 8; k++) for (const g of gruppi(Object.keys(pezzi), k)) { raccogli(g.join("+") || "niente", difetti(await confronta(frase([]), frase(g)), g, CONFRONTO), frase(g)); n++; }
  esito(n);
});
test("confronto: le frasi cambiano posto e insieme cambia un dato", async () => {
  let n = 0;
  const tutte = Object.keys(CONFRONTO);
  for (const a of tutte) for (let giro = 0; giro < 3; giro++) {
    const c = tutte.map((x, i) => CONFRONTO[x].casi[(giro + i) % CONFRONTO[x].casi.length]), prima = c.map((x) => x[0]).join(" "), dopo = c.map((x, i) => x[tutte[i] === a ? 1 : 0]).reverse().join("\n");
    raccogli(a, difetti(await confronta(prima, dopo), [a], CONFRONTO), dopo.replace(/\n/g, " ")); n++;
  }
  esito(n);
});
