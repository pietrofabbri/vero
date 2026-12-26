/*
 * Confronto tra due versioni: numeri, date, orari, codici, negazioni e obblighi sono rimasti gli stessi?
 * Il lavoro lo fa Text Integrity (copia identica). Qui si traduce solo l'esito nel contratto.
 */
import { risultato, segnalazione } from "../assets/contratto.js";
import { estratto } from "../assets/documento.js";
import { accoppia, doveri, filtraDati, frasiSpostate, frazioniPrecise, giaDetto, limiteUguale, monete, precisazioniPerse, predicatiNegati, somiglianza, stessoDovere, stessoSenso, uniforma, verbiModali } from "./equivalenze.js";
import { citazioni, nomi as nomiDiversi, SENZA_NOMI } from "./nomi-citazioni.js";

export const LINGUE = { it: "Italiano", en: "Inglese", fr: "Francese", de: "Tedesco", es: "Spagnolo", pt: "Portoghese", nl: "Olandese", pl: "Polacco", ru: "Russo", tr: "Turco", id: "Indonesiano" };
export const MAX_POLARITA = 40000; // oltre, il confronto frase per frase diventa troppo lento
const FERMO = 180000;

function trova(testo, pezzo) {
  const re = new RegExp("(?<![\\p{L}\\p{N}])" + pezzo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", "u"), m = re.exec(testo);
  return m ? estratto(testo.replace(/\s/g, " "), m.index, m.index + m[0].length) : pezzo;
}

export function traduci(esito, originale, modificato, lingua) {
  const s = [], c = esito.numeri.comparison;
  const gruppi = c ? [["Data", "Data tolta", "Data aggiunta", c.dates], ["Orario", "Orario tolto", "Orario aggiunto", c.times], ["Codice", "Codice tolto", "Codice aggiunto", c.codes], ["Numero", "Numero tolto", "Numero aggiunto", c]] : [];
  const dati = gruppi.map(([nome, tolto, aggiunto, g]) => {
    const via = [...g.removed], nuovi = [...g.added];
    for (const x of g.changed) { via.splice(via.indexOf(x.original), 1); nuovi.splice(nuovi.indexOf(x.candidate), 1); }
    return { nome, tolto, aggiunto, via, nuovi, cambiati: g.changed };
  });
  for (const { nome, tolto, aggiunto, via, nuovi, cambiati } of filtraDati(dati, originale, modificato, lingua).map((g) => accoppia(g, originale, modificato))) {
    for (const x of cambiati) {
      s.push(segnalazione({ livello: "dubbio", titolo: `${nome} diverso: ${x.original} → ${x.candidate}`.replace("Data diverso", "Data diversa"), dove: trova(modificato, x.candidate),
        prova: `Nell'originale: «${trova(originale, x.original)}».`, cosaFare: "Rimetti il dato dell'originale, se il cambiamento non è voluto." }));
    }
    via.forEach((x) => s.push(segnalazione({ livello: "dubbio", titolo: `${tolto}: ${x}`, dove: trova(originale, x), prova: "C'è nell'originale e non nella nuova versione.", cosaFare: "Controlla se manca una frase o solo il dato." })));
    nuovi.forEach((x) => s.push(segnalazione({ livello: "dubbio", titolo: `${aggiunto}: ${x}`, dove: trova(modificato, x), prova: "C'è nella nuova versione e non nell'originale.", cosaFare: "Controlla da dove viene." })));
  }
  if (c) {
    c.qualifier_changed.filter((x) => !(lingua === "it" && limiteUguale(x, originale, modificato))).forEach((x) => s.push(segnalazione({ livello: "dubbio", titolo: `Precisazione cambiata: ${x.original} → ${x.candidate}`, dove: trova(modificato, x.candidate), prova: `Nell'originale: «${trova(originale, x.original)}».`, cosaFare: "«Almeno», «circa» e «al massimo» cambiano il significato: rimetti la parola giusta." })));
    s.push(...precisazioniPerse(c.qualifier_uncertain, originale, modificato));
    c.rounding.forEach((x) => s.push(segnalazione({ livello: "dubbio", titolo: `Numero arrotondato: ${x.original} → ${x.candidate}`, dove: trova(modificato, x.candidate), prova: `Nell'originale: «${trova(originale, x.original)}».`, cosaFare: "Decidi se l'arrotondamento va bene." })));
  }
  const ritoccate = citazioni(originale, modificato), precisate = c ? c.qualifier_changed : [];
  const nomi = { negation: "Negazione cambiata", modality: "Possibilità o obbligo cambiati", opposites: "Parola di senso contrario" }, cambi = esito.negazioni.changes || {};
  for (const k of Object.keys(nomi)) (cambi[k] || []).filter((x) => !stessoSenso(k, x.original, x.candidate, lingua) && !(lingua === "it" && k !== "opposites" && stessoDovere(x.original, x.candidate)) && !giaDetto(k, x.original, x.candidate, lingua, precisate, ritoccate.length)).forEach((x) => s.push(segnalazione({ livello: "dubbio", titolo: nomi[k], dove: x.candidate, prova: `Nell'originale: «${x.original}».`, cosaFare: "Rileggi le due frasi: dicono la stessa cosa?" })));

  s.push(...monete(originale, modificato).filter((x) => !s.some((y) => y.titolo.startsWith("Numero diverso") && y.dove === x.dove)));
  s.push(...verbiModali(originale, modificato, lingua, s), ...nomiDiversi(originale, modificato, lingua), ...ritoccate);
  s.push(...frasiSpostate(originale, modificato, lingua, s));
  s.push(...predicatiNegati(originale, modificato, lingua, s), ...frazioniPrecise(originale, modificato, lingua));
  s.push(...doveri(originale, modificato, lingua, s));

  const limiti = ["Non vede i contrari fuori elenco («evitando» che diventa «provocando»).", "Vale per due versioni nella stessa lingua: le traduzioni non sono ancora provate.", "Se l'originale è sbagliato, non se ne accorge."];
  if (SENZA_NOMI.includes(lingua)) limiti.unshift("In questa lingua i nomi cambiati non sono controllati.");
  let stato = "fatto";
  if (esito.negazioni.outcome === "not measurable") { stato = "a-meta"; limiti.unshift(`Testo oltre ${MAX_POLARITA.toLocaleString("it-IT")} caratteri: negazioni e obblighi non sono stati confrontati.`); }
  else if (esito.negazioni.outcome === "unsupported") { stato = "a-meta"; limiti.unshift("Negazioni e obblighi non sono disponibili in questa lingua."); }
  const f = esito.negazioni.sentences, sole = f ? Math.max(f.unaligned.original, f.unaligned.candidate) : 0;
  if (sole) limiti.unshift(`${sole} ${sole === 1 ? "frase è troppo diversa" : "frasi sono troppo diverse"} per confrontare negazioni e obblighi.`);
  if (esito.numeri.order_preserved === false) limiti.unshift("I dati compaiono in un ordine diverso: controlla che siano ancora riferiti alla cosa giusta.");
  return risultato({ id: "confronto", nome: "Confronto con l'originale", versione: "Text Integrity " + esito.numeri.capability_version, sperimentale: true, stato, segnalazioni: s, limiti,
    sintesi: s.length ? `${s.length} ${s.length === 1 ? "cambiamento" : "cambiamenti"} da guardare.` : "Nessun cambiamento tra quelli che sappiamo cercare." });
}

let lavoro = null, chiudi = () => {};
export const ferma = () => chiudi("interrotto");
function nelLavoro(messaggio) {
  return new Promise((ok, no) => {
    lavoro ||= new Worker(new URL("./confronto-lavoro.js", import.meta.url), { type: "module" });
    chiudi = (perche) => { if (!lavoro) return; clearTimeout(t); lavoro.terminate(); lavoro = null; no(new Error(perche)); };
    const t = setTimeout(() => chiudi("ci mette troppo"), FERMO);
    lavoro.onmessage = ({ data }) => { if (data.errore) return chiudi(data.errore); clearTimeout(t); ok(data.esito); };
    lavoro.onerror = (e) => chiudi(e.message || "non parte");
    lavoro.postMessage(messaggio);
  });
}

export async function controlla(originale, modificato, lingua, esegui = nelLavoro) {
  const o = uniforma(originale, lingua), m = uniforma(modificato, lingua);
  return traduci(await esegui({ originale: o, modificato: m, lingua, maxPolarita: MAX_POLARITA }), o, m, lingua);
}
