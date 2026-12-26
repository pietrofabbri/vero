/*
 * Scritto da un'IA? Due giudici leggono il testo a pezzi, un modello e lo stile, e la somma dei voti dice quali somigliano ai testi scritti dalle IA.
 * Gira nel browser (controlli/ia-lavoro.js): il testo non parte. Le soglie vengono dalla misura in docs/rilevatore.md.
 * È un indizio, mai una prova: chi chiede all'IA di «sembrare umana» passa inosservato.
 */
import { risultato, segnalazione } from "../assets/contratto.js";

export const MISURE = { pezzo: 100, minimo: 80, soglia: 0.5, forte: 1.2, resto: -0.8, massimo: 400 };
const parole = (t) => (t.match(/\S+/g) || []).length;

/**
 * Il testo a pezzi di almeno 100 parole, senza spezzare le frasi. L'ultimo pezzo, se è corto, si unisce al precedente.
 * Gli a capo tra i paragrafi restano: il modello li usa, e senza ne riconosce molti di meno.
 */
export function aPezzi(paragrafi) {
  const frasi = paragrafi.flatMap((p, i) => p.split(/(?<=[.!?…»”])\s+/).filter((x) => x.trim()).map((t) => ({ i, t }))), pezzi = [];
  let ora = [], n = 0;
  for (const f of frasi) { ora.push(f); n += parole(f.t); if (n >= MISURE.pezzo) { pezzi.push(ora); ora = []; n = 0; } }
  if (ora.length) { if (pezzi.length && n < MISURE.pezzo * 0.6) pezzi.at(-1).push(...ora); else pezzi.push(ora); }
  return pezzi.map((z) => ({ inizio: z[0].i, fine: z.at(-1).i, testo: z.map((f, k) => (k ? (f.i === z[k - 1].i ? " " : "\n") : "") + f.t).join("") }));
}
export const unisci = (a, b) => a.testo + (a.fine === b.inizio ? " " : "\n") + b.testo;

/** Quali pezzi indicare. `soli`: il voto di ogni pezzo; `coppie`: il voto di ogni pezzo letto insieme al successivo. Restituisce [da, a] compresi. */
export function tratti(soli, coppie) {
  const si = new Set(soli.flatMap((v, i) => (v >= MISURE.soglia ? [i] : [])));
  coppie.forEach((v, i) => { if (v < MISURE.soglia) return; si.add(soli[i] >= soli[i + 1] ? i : i + 1); for (const k of [i, i + 1]) if (soli[k] >= MISURE.resto) si.add(k); });
  const out = []; for (const i of [...si].sort((x, y) => x - y)) if (out.length && out.at(-1)[1] === i - 1) out.at(-1)[1] = i; else out.push([i, i]);
  return out;
}

const LIMITI = [
  "Se non segnala niente, non vuol dire che il testo sia di una persona: in prova non ha riconosciuto nessuno dei 12 testi in cui l'IA doveva sembrare umana.",
  "È un indizio, non una prova. Nelle pagine pubblicitarie e nei testi molto standard può sbagliare: non usarlo da solo per accusare qualcuno.",
  "Soglie provate solo in italiano.",
];

/** `vota(testo)` restituisce il voto del modello: più è alto, più il testo somiglia a quelli delle IA. */
export async function controlla(doc, vota, avanza = () => {}) {
  const base = { id: "ia", nome: "Scritto da un'IA?", versione: "SlopTotal multilingual 307M, stile 1", sperimentale: true }, tutti = aPezzi(doc.corpo);
  if (parole(doc.corpo.join(" ")) < MISURE.minimo) return risultato({ ...base, stato: "a-meta", sintesi: `Servono almeno ${MISURE.minimo} parole.`, limiti: ["Il testo è troppo corto per dire qualcosa.", ...LIMITI] });
  const pezzi = tutti.slice(0, MISURE.massimo), soli = [], coppie = [], quanti = pezzi.length * 2 - 1;
  for (const [i, p] of pezzi.entries()) {
    soli.push(await vota(p.testo)); if (i) coppie.push(await vota(unisci(pezzi[i - 1], p)));
    avanza(soli.length + coppie.length, quanti);
  }
  const testo = (a, b) => pezzi.slice(a, b + 1).reduce((t, p, k) => (k ? unisci({ testo: t, fine: pezzi[a + k - 1].fine }, p) : p.testo), "");
  const trovati = tratti(soli, coppie), segnati = trovati.reduce((n, [a, b]) => n + parole(testo(a, b)), 0), totale = pezzi.reduce((n, p) => n + parole(p.testo), 0);
  const s = trovati.map(([a, b]) => {
    const t = testo(a, b), w = t.split(/\s+/), forza = Math.max(...soli.slice(a, b + 1), ...coppie.slice(a, b));
    return segnalazione({ livello: "dubbio", titolo: forza >= MISURE.forte ? "Sembra scritto da un'IA" : "Forse scritto da un'IA", dove: w.length > 70 ? `${w.slice(0, 40).join(" ")} […] ${w.slice(-20).join(" ")}` : t,
      prova: `${w.length} parole con un andamento tipico delle IA. ${forza >= MISURE.forte ? "Segnale forte: in prova l'hanno ricevuto meno di 1 testo umano su 100." : "Segnale debole: in prova l'hanno ricevuto anche 1 o 2 testi umani su 100."}`, cosaFare: "Rileggi il passaggio e chiedi a chi l'ha scritto come ci ha lavorato: bozze, appunti, fonti." });
  });
  const limiti = tutti.length > pezzi.length ? [`Letti i primi ${pezzi.length} pezzi su ${tutti.length}.`, ...LIMITI] : LIMITI;
  return risultato({ ...base, stato: tutti.length > pezzi.length ? "a-meta" : "fatto", segnalazioni: s, limiti, sintesi: s.length ? `Circa il ${Math.max(1, Math.round((segnati / totale) * 100))}% del testo somiglia a quello scritto da un'IA.` : "Nessun passaggio somiglia abbastanza a un testo scritto da un'IA." });
}

const FERMO = 120000;
let lavoro = null, chiudi = () => {};
export const ferma = () => chiudi("interrotto");
/** Il modello vero, in un Web Worker. `racconta` riceve la percentuale scaricata. */
export function modello(racconta = () => {}) {
  lavoro ||= new Worker(new URL("./ia-lavoro.js", import.meta.url), { type: "module" });
  return (testo) => new Promise((ok, no) => {
    if (!lavoro) return no(new Error("interrotto"));
    let t; const aspetta = () => { clearTimeout(t); t = setTimeout(() => chiudi("il modello non risponde: prova con un altro browser"), FERMO); }; aspetta();
    chiudi = (perche) => { clearTimeout(t); lavoro?.terminate(); lavoro = null; no(new Error(perche)); };
    lavoro.onmessage = ({ data }) => { if (data.scarico !== undefined) { aspetta(); return racconta(data.scarico); } if (data.errore) return chiudi(data.errore); clearTimeout(t); ok(data.voto); };
    lavoro.onerror = (e) => chiudi(e.message || "non parte");
    lavoro.postMessage(testo);
  });
}
