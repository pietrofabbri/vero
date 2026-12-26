/*
 * Cose dette in un altro modo, che non sono cambiamenti: «30 minuti» e «mezz'ora», «deve» e «è obbligatorio».
 * Text Integrity è una copia intoccabile: qui si toglie dal suo elenco solo ciò che si dimostra uguale, in italiano.
 */
import { segnalazione } from "../assets/contratto.js";
import { estratto } from "../assets/documento.js";

const P = "(?<![\\p{L}\\p{N}])", F = "(?![\\p{L}\\p{N}])", re = (x, f = "giu") => new RegExp(P + "(?:" + x + ")" + F, f);
const UNITA = ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove"];
const DECINE = { venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90 };

/** Il valore di un numero scritto in lettere, oppure null. */
export function inCifre(parola) {
  const w = parola.toLowerCase().replace(/é/g, "e").replace(/cent(?=ott)/, "cento");
  const migliaia = /^(.*?)(?:mille|mila)(.*)$/.exec(w);
  if (migliaia) { const a = migliaia[1] ? inCifre(migliaia[1]) : 1, b = migliaia[2] ? inCifre(migliaia[2]) : 0; return a === null || b === null ? null : a * 1000 + b; }
  const cento = /^(.*?)cento(.*)$/.exec(w);
  if (cento) { const a = cento[1] ? UNITA.indexOf(cento[1]) : 1, b = cento[2] ? inCifre(cento[2]) : 0; return a < 1 || a > 9 || b === null ? null : a * 100 + b; }
  if (UNITA.includes(w)) return UNITA.indexOf(w);
  for (const d in DECINE) { if (w === d) return DECINE[d]; const r = w.startsWith(d) ? w.slice(d.length) : w.startsWith(d.slice(0, -1)) ? w.slice(d.length - 1) : ""; const u = UNITA.indexOf(r); if (r && u > 0 && u < 10) return DECINE[d] + u; }
  return null;
}
const cifra = (s) => parseFloat(s.replace(/\.(?=\d{3}(?!\d))/g, "").replace(",", "."));

/** Valori detti in una forma che il motore non legge come lo stesso numero. */
export function altreForme(testo) {
  const t = testo.replace(/’/g, "'"), v = new Set(), ora = (h, m) => { v.add(`${h % 24}:${m}`); };
  for (const m of t.matchAll(re("(\\d+(?:[.,]\\d+)?)\\s?mila"))) v.add(cifra(m[1]) * 1000);
  // «Duecentotrenta» a inizio frase, «cinquant'anni», «ultrasessantenni», «mezzo secolo»
  for (const m of t.matchAll(/(?<!\p{L})\p{Lu}\p{Ll}{2,}(?!\p{L})/gu)) { const x = inCifre(m[0]); if (x) v.add(x); }
  for (const m of t.matchAll(re("(\\p{L}+)(?:'anni|enn[eio])"))) { const w = m[1].toLowerCase().replace(/^(?:ultra|over)/, ""), x = inCifre(w + "a") || inCifre(w + "i") || inCifre(w + "e") || inCifre(w + "o"); if (x) v.add(x); }
  const quanti = (w) => (/^un[oa']?$/i.test(w) ? 1 : /\d/.test(w) ? +w : inCifre(w));
  for (const m of t.matchAll(re("(\\d+|\\p{L}+) (dozzine|decine|secoli|decenni|settimane|lustri|anni)"))) { const x = quanti(m[1]); if (x) v.add(x * { dozzine: 12, decine: 10, secoli: 100, decenni: 10, settimane: 7, lustri: 5, anni: 12 }[m[2].toLowerCase()]); }
  if (re("dimezz\\p{L}+|la metà").test(t)) for (const m of t.matchAll(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?![\d]|[.,]\d)/g)) v.add(cifra(m[1]) / 2);
  if (re("un anno e mezzo").test(t)) v.add(18); if (re("ogni settimana|alla settimana|settimanal\\p{L}+").test(t)) v.add(7);
  if (re("mezzo centimetro").test(t)) v.add(5); if (re("mezzo chilo").test(t)) v.add(500); if (re("mezzo litro").test(t)) v.add(500); if (re("mezzo chilometro").test(t)) v.add(500);
  if (re("la metà|metà|dimezz\\p{L}+").test(t)) v.add(50); if (/(?<![\d.,])50 ?(?:%|per cento|percento)/.test(t)) v.add(50); // e in percentuale:
  for (const m of t.matchAll(re("(un|due|tre|quattro) (terz[oi]|quart[oi]|quint[oi]|decim[oi])"))) v.add(Math.round(quanti(m[1]) / { t: 3, q: /^quart/i.test(m[2]) ? 4 : 5, d: 10 }[m[2][0].toLowerCase()] * 100));
  for (const m of t.matchAll(/(?<![\d.,])(\d{1,2})[.:](\d{2})(?![\d.,%])/g)) if (+m[1] < 24 && +m[2] < 60) v.add("ore " + +m[1]);
  if (re("mezzogiorno e mezz[ao]").test(t)) ora(12, 30);
  // «un metro e dieci», «38 gradi e mezzo», «due anni e mezzo», «un etto e mezzo», «le nove meno un quarto»
  for (const m of t.matchAll(re("(\\d+|\\p{L}+) (metr[oi]|etti|etto|grad[oi]|ann[oi]|or[ae]|chil[oi]|litr[oi]|mes[ei]|giorn[oi]|mili\\p{L}+) e (mezz[ao]|\\d{1,2}|\\p{L}+)"))) {
    const n = quanti(m[1]), mezzo = /^mezz/i.test(m[3]), x = mezzo ? 0.5 : (quanti(m[3]) || 0) / 100; if (!n || !(mezzo || (/^metr/i.test(m[2]) && x))) continue;
    v.add(n + x); v.add(n); if (!mezzo) v.add(x * 100); if (/^ann/i.test(m[2])) v.add(n * 12 + 6); if (/^ett/i.test(m[2])) v.add(n * 100 + 50); if (/^or/i.test(m[2])) v.add(n * 60 + 30); if (/^(?:chil|litr)/i.test(m[2])) v.add(n * 1000 + 500);
  }
  for (const m of t.matchAll(re("(\\d+|\\p{L}+) (mesi|etti|etto|giorni|giorno)"))) { const x = quanti(m[1]); if (!x) continue; if (/^ett/i.test(m[2])) v.add(x * 100); else if (/^giorn/i.test(m[2])) v.add(x * 24); else if (x % 6 === 0) { v.add(x / 12); v.add(Math.floor(x / 12)); } }
  for (const m of t.matchAll(re("(\\d+) ore"))) if (+m[1] % 24 === 0) v.add(+m[1] / 24);
  for (const m of t.matchAll(re("(?:alle|dalle|delle|le|all'|l')\\s*(\\d{1,2}|\\p{L}+) meno (un quarto|\\p{L}+)"))) { const h = quanti(m[1]), k = m[2] === "un quarto" ? 15 : inCifre(m[2]); if (h && k && h < 13 && k < 60) { ora(h - 1, 60 - k); ora(h + 11, 60 - k); v.add("parola:" + h); v.add(`${h}:meno${h - 1}:${60 - k}`); } }
  // «rispetto al 2022» e «rispetto all'anno precedente», quando si parla del 2023
  if (re("anno (?:prima|precedente|scorso|passato)").test(t)) for (const m of t.matchAll(re("(?:1[5-9]|20)\\d\\d"))) v.add(+m[0] - 1);
  if (re("anno (?:dopo|seguente|successivo)").test(t)) for (const m of t.matchAll(re("(?:1[5-9]|20)\\d\\d"))) v.add(+m[0] + 1);
  if (re("mezzo secolo").test(t)) v.add(50); if (re("un secolo").test(t)) v.add(100);
  for (const m of t.matchAll(re("(\\p{L}{3,}) (?:ore|minuti|secondi|metri|chili|grammi|chilometri|persone)"))) { const x = inCifre(m[1]); if (x) v.add(x); }
  const fisse = { "mezz'ora|mezzora": 30, "tre quarti d'ora": 45, "un quarto d'ora": 15, "un'ora": 60, "un'ora e mezz[ao]": 90, "una settimana": 7, "due settimane": 14, "una dozzina": 12, "una decina": 10, "una quindicina": 15, "una ventina": 20, "una trentina": 30, "una quarantina": 40, "una cinquantina": 50, "una sessantina": 60, "un centinaio": 100, "un migliaio": 1000, "un anno": 12, "(?:sei mesi|un semestre)": 6 };
  for (const k in fisse) if (re(k).test(t)) v.add(fisse[k]);
  for (const m of t.matchAll(re("(\\d{1,2}|\\p{L}+) (ore|giorni)"))) { const x = /\d/.test(m[1]) ? +m[1] : inCifre(m[1]); if (x) { if (m[2] === "ore") v.add(x * 60); else if (x % 7 === 0) v.add(x / 7); } }
  for (const m of t.matchAll(re("(?:alle|dalle|delle|le|ore|all')\\s*(\\d{1,2})[.:](\\d{2})"))) ora(+m[1], +m[2]);
  for (const m of t.matchAll(re("(?:alle|dalle|delle|le|ore|all')\\s*(\\d{1,2}|\\p{L}+)(?:\\s+e\\s+(mezz[ao]|un quarto|tre quarti|\\p{L}+))?"))) {
    if (/^[.:]\d/.test(t.slice(m.index + m[0].length))) { v.add(+m[1]); continue; } // «alle 19:00» vale «alle 19»
    const h = /\d/.test(m[1]) ? +m[1] : inCifre(m[1]); if (!h || h > 24) continue;
    const min = !m[2] ? 0 : /^mezz/.test(m[2]) ? 30 : m[2] === "un quarto" ? 15 : m[2] === "tre quarti" ? 45 : inCifre(m[2]) || 0;
    ora(h, min); if (h < 12) ora(h + 12, min);
    if (!/\d/.test(m[1])) v.add("parola:" + h);
  }
  if (re("mezzogiorno").test(t)) ora(12, 0); if (re("mezzanotte").test(t)) { ora(0, 0); v.add(24); } if (re("mezzogiorno").test(t)) v.add(12);
  return v;
}

/** Il valore di un dato come lo scrive il motore: «€ 5.400», «16:20», «30 minuti», «quaranta». */
export function valore(dato, testo = "") {
  const x = String(dato).replace(/’/g, "'").trim(), h = /^(\d{1,2})[:.](\d{2})$/.exec(x);
  if (h && (x.includes(":") || new RegExp(`(?:alle|dalle|delle|ore|le)\\s+${h[1]}\\.${h[2]}(?!\\d)`, "i").test(testo))) return `${+h[1]}:${+h[2]}`;
  const n = /\d+(?:\.\d{3})*(?:,\d+)?|\d+/.exec(x);
  if (n) { const v = cifra(n[0]); return new RegExp(`(?<!\\d)${n[0].replace(/\./g, "\\.")}\\s?mila(?!\\p{L})`, "u").test(testo) ? v * 1000 : v; }
  if (/^(?:la )?metà$/i.test(x)) return 50; const w = /\p{L}+/u.exec(x); return w ? inCifre(w[0]) : null;
}
const moneta = (s, testo) => { const x = String(s), n = x.replace(/[^\d.,]/g, "").replace(/\./g, "\\."); const vicino = n ? new RegExp(`(\\$|£|€|USD|dollari|sterline|euro)?\\s?${n}\\s?(?:mila\\s)?(\\$|£|€|USD|dollari|sterline|euro)?`, "iu").exec(testo) : null; const m = (x + " " + (vicino ? (vicino[1] || "") + (vicino[2] || "") : "")).toLowerCase(); return /\$|usd|dollar/.test(m) ? "$" : /£|sterlin/.test(m) ? "£" : /€|euro/.test(m) ? "€" : ""; };

/** Quante volte compare ogni valore, in cifre o in lettere. */
function conteggio(testo) {
  const c = new Map(), t = testo.replace(/’/g, "'"), piu = (x) => c.set(x, (c.get(x) || 0) + 1);
  for (const m of t.matchAll(/(?<![\d.,:/-])(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(?![\d:/]|[.,]\d)(?:\s?(mila)(?!\p{L}))?/gu)) piu(cifra(m[1] + (m[2] ? "," + m[2] : "")) * (m[3] ? 1000 : 1));
  for (const m of t.matchAll(/(?<!\p{L})\p{L}{3,}(?!\p{L})/gu)) { const x = inCifre(m[0]); if (x > 2) piu(x); }
  return c;
}
const MESI = "gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre", FESTE = { "15 agosto": "ferragosto", "25 dicembre": "natale", "1 gennaio": "capodanno", "6 gennaio": "epifania", "31 dicembre": "san silvestro", "26 dicembre": "santo stefano" };
/** Vero se la data c'è nel testo detta a pezzi: «dal 6 al 20 febbraio», «il 20 dello stesso mese», «Ferragosto». */
export function dataSparsa(data, testo) {
  const m = new RegExp(`^(\\d{1,2})[°º]? (${MESI})(?: (\\d{4}))?$`, "i").exec(String(data)); if (!m) return false;
  const g = +m[1], mese = m[2].toLowerCase(), t = testo.replace(/\s+/g, " ").replace(re(`(?:primo|1[°º]) (${MESI})`), "1 $1");
  if (g === 1 && re(`1 ${mese}${m[3] ? " " + m[3] : ""}`).test(t)) return true;
  if (m[3] && !t.includes(m[3])) return false;
  if (FESTE[`${g} ${mese}`] && re(FESTE[`${g} ${mese}`]).test(t)) return true;
  return re(`${g} (?:al|e|e il|o|o il|,) ?\\d{1,2} ${mese}`).test(t) || (re(mese).test(t) && re(`${g} (?:dello stesso|del medesimo|di quel) mese`).test(t));
}

/** I numeri che fanno parte di una misura detta in un altro modo: «tre decenni» sono 30, «un anno e due mesi» 14, «otto su dieci» l'80. */
export function conversioni(testo) {
  const t = testo.replace(/’/g, "'"), n = (w) => (/^un[oa']?$/i.test(w) ? 1 : /^\d+$/.test(w) ? +w : inCifre(w)), out = [], W = "(\\d+|\\p{L}+'?)";
  const metti = (parti, valori) => { for (const p of parti) if (p !== null) out.push({ parte: p, valori }); };
  for (const m of t.matchAll(re(`${W} (decenni|secoli|dozzine|decine|lustri)`))) { const x = n(m[1]); if (x) metti([x], [x * { decenni: 10, secoli: 100, dozzine: 12, decine: 10, lustri: 5 }[m[2].toLowerCase()]]); }
  for (const m of t.matchAll(re(`${W} settiman[ae]`))) { const x = n(m[1]); if (x) metti([x], x === 2 ? [14, 15] : [x * 7]); }
  for (const m of t.matchAll(re("(quindici|15|quattordici|14) giorni"))) metti([n(m[1])], [14, 15]);
  for (const m of t.matchAll(/(?<![\d.,])(\d{1,3}) ?(?:%|per ?cento)/g)) metti([+m[1]], [+m[1]]);
  for (const m of t.matchAll(re(`${W} ann[oi] e (?:${W} mes[ei]|(mezzo))`))) { const a = n(m[1]), b = m[3] ? 6 : n(m[2]); if (a && b) metti([a, b], [a * 12 + b, `durata:${a * 12 + b}`]); }
  for (const m of t.matchAll(re(`${W} mesi`))) { const x = n(m[1]); if (x > 12) metti([x], [`durata:${x}`]); }
  for (const m of t.matchAll(re(`${W} (?:(?:casi|volte|persone|prove) )?su (\\d+|\\p{L}+)`))) { const a = n(m[1]), b = n(m[2]); if (a && b && a < b && b <= 20) metti([a, b], [Math.round(a / b * 100)]); }
  for (const m of t.matchAll(re(`${W} (metr[oi]|grad[oi]) e (?:(mezzo)|${W})`))) { const a = n(m[1]), b = m[3] ? 50 : n(m[4]); if (a && b && b < 100 && (m[3] || /^metr/i.test(m[2]))) metti([a, b], [a + b / 100]); }
  for (const m of t.matchAll(re("(mille|1\\.?000) grammi"))) metti([1000], ["un chilo"]);
  if (re("un chilo(?:grammo)?").test(t)) metti([1], ["un chilo"]);
  for (const m of t.matchAll(re("(tre|3) anni"))) metti([3], ["triennio"]); if (re("un triennio").test(t)) metti([null, 3], ["triennio"]);
  if (re("un biennio").test(t)) metti([2], ["biennio"]); if (re("(?:due|2) anni").test(t)) metti([2], ["biennio"]);
  return out;
}

const ORDINALI = ["", "prim", "second", "terz", "quart", "quint", "sest", "settim", "ottav", "non", "decim"];
/** Toglie dai dati tolti, aggiunti e cambiati quelli che dall'altra parte ci sono in un'altra forma. */
export function filtraDati(gruppi, originale, modificato, lingua) {
  if (lingua !== "it") return gruppi;
  const fO = altreForme(originale), fN = altreForme(modificato);
  const via = [], nuovi = [];
  for (const g of gruppi) { via.push(...g.via); nuovi.push(...g.nuovi); }
  for (const [forme, testo] of [[fO, originale], [fN, modificato]]) { // «quarta pagina», «una novantina di», «all'una del pomeriggio»
    const t = testo.replace(/’/g, "'"); ORDINALI.forEach((o, i) => { if (i && re(`(?:pagina|capitolo|piano|articolo|punto) ${o}[oa]|${o}[oa] (?:pagina|capitolo|piano|articolo|punto)`).test(t)) forme.add(i); });
    for (const m of t.matchAll(re("una (\\p{L}+ant)ina"))) { const x = inCifre(m[1] + "a"); if (x) forme.add(x); }
    if (re("all'una").test(t)) { forme.add("1:0"); if (re("all'una (?:del pomeriggio|e|di pomeriggio)").test(t)) forme.add("13:0"); }
  }
  const cO = conversioni(originale), cN = conversioni(modificato), nudi = (t) => [...conteggio(t).keys()];
  const inMisura = (v, qui, la, testoLa) => { const altri = [...nudi(testoLa), ...(testoLa === modificato ? fN : fO), ...la.flatMap((c) => c.valori)]; return typeof v === "number" && qui.some((c) => c.parte === v && !la.some((d) => d.parte === v && d.valori.join() === c.valori.join()) && c.valori.some((x) => altri.includes(x))); };
  const vO = via.map((x) => valore(x, originale)), vN = nuovi.map((x) => valore(x, modificato));
  // Lo stesso valore c'è tante volte di qua quante di là, in cifre o in lettere: niente è cambiato.
  const nO = conteggio(originale), nN = conteggio(modificato), pari = (v) => typeof v === "number" && v > 2 && nO.get(v) > 0 && nO.get(v) === nN.get(v);
  const pomeriggio = (v, altri) => typeof v === "number" && v > 0 && v < 24 && altri.some((k) => typeof k === "number" && Math.abs(k - v) === 12);
  const cOra = (v, forme) => typeof v === "string" && forme.has(v);
  const cE = (v, forme, altri) => v !== null && (pari(v) || forme.has(v) || altri.includes(v) || cOra(v, forme));
  // «alle otto e mezza»: il motore vede un «otto» in più, che è l'ora già ritrovata.
  const stessaOra = (v, forme) => { const altre = forme === fO ? fN : fO; return [...forme].some((k) => typeof k === "string" && (k.startsWith(v + ":") || k.startsWith(v + 12 + ":")) && altre.has(k)) || [...forme].some((k) => { const m = typeof k === "string" && /^(\d+):meno(\d+):(\d+)$/.exec(k); return m && +m[1] === v && (altre.has(`${+m[2]}:${+m[3]}`) || altre.has(`${+m[2] + 12}:${+m[3]}`)); }); };
  const oraDetta = (x, forme, altri) => { const v = valore(x); return typeof v === "number" && forme.has("parola:" + v) && (stessaOra(v, forme) || pomeriggio(v, altri) || altri.some((k) => typeof k === "string" && (k.startsWith(v + ":") || k.startsWith(v + 12 + ":")))); };
  const resto = (x, testo) => /^0+$/.test(x) && /\d[.:]00(?!\d)/.test(testo); // il «00» di «19:00»
  const unOrario = (x, testo, forme) => { const n = /^\d{1,2}$/.test(x) ? +x : null; return n !== null && forme.has(`${n % 24}:0`) && re(`(?:alle|dalle|delle|le|ore|all')\\s*${x}`).test(testo); };
  const quasiArticolo = (x, testo) => /^due$/i.test(x) && re("(?:quest[ei]|quell[ei]|quei|l[ei]|i|nell[ei]|dell[ei]|dei|entramb[ei]|tutt[ei] e) due").test(testo);
  const stessaMoneta = (a, b) => { const x = moneta(a, originale), y = moneta(b, modificato); return x === y || !x || !y; };
  // Date e codici non si toccano: «1 novembre 2026» e «1 novembre 2025» cominciano con lo stesso numero.
  // Il «20» di «dal 6 al 20 febbraio» o di «al 20 dello stesso mese» è il giorno di una data, non una quantità.
  const giorno = (x, qui, la) => /^\d{1,2}$/.test(x) && re(`${x} (?:(?:dello stesso|del medesimo|di quel) mese|(?:al|e|e il|o|o il) \\d{1,2} (?:${MESI}))`).test(qui.replace(/\s+/g, " ")) && re(`${x} (?:${MESI})|${x} (?:(?:dello stesso|del medesimo|di quel) mese|(?:al|e|e il|o|o il) \\d{1,2} (?:${MESI}))`).test(la.replace(/\s+/g, " "));
  gruppi = gruppi.map((g) => g.nome !== "Numero" ? g : { ...g, cambiati: g.cambiati.filter((x) => !(giorno(x.original, originale, modificato) && giorno(x.candidate, modificato, originale))), via: g.via.filter((x) => !giorno(x, originale, modificato)), nuovi: g.nuovi.filter((x) => !giorno(x, modificato, originale)) });
  const spiegatoO = (x) => inMisura(valore(x, originale), cO, cN, modificato) || cE(valore(x, originale), fN, vN) || oraDetta(x, fO, vN) || unOrario(x, originale, fN), spiegatoN = (x) => inMisura(valore(x, modificato), cN, cO, originale) || cE(valore(x, modificato), fO, vO) || oraDetta(x, fN, vO) || unOrario(x, modificato, fO);
  gruppi = gruppi.map((g) => {
    if (g.nome === "Data") return { ...g, cambiati: g.cambiati.filter((x) => !(dataSparsa(x.original, modificato) && dataSparsa(x.candidate, originale))), via: g.via.filter((x) => !dataSparsa(x, modificato)), nuovi: g.nuovi.filter((x) => !dataSparsa(x, originale)) };
    if (g.nome === "Codice") return g;
    // Il motore accoppia in ordine: se uno dei due dati c'è anche dall'altra parte, la coppia è sbagliata e l'altro si guarda da solo.
    const via = [...g.via], nuovi = [...g.nuovi], cambiati = [];
    for (const x of g.cambiati) { const a = spiegatoO(x.original), b = spiegatoN(x.candidate); if (a && b) continue; if (!a && !b) cambiati.push(x); else if (a) nuovi.push(x.candidate); else via.push(x.original); }
    return { ...g, via, nuovi, cambiati };
  });
  return gruppi.map((g) => g.nome === "Data" || g.nome === "Codice" ? g : ({ ...g,
    cambiati: g.cambiati.filter((x) => { const a = valore(x.original, originale), b = valore(x.candidate, modificato); return !(a !== null && a === b && stessaMoneta(x.original, x.candidate)) && !(fN.has(a) && fO.has(b)); }),
    via: g.via.filter((x) => !inMisura(valore(x, originale), cO, cN, modificato) && !cE(valore(x, originale), fN, vN) && !oraDetta(x, fO, vN) && !quasiArticolo(x, originale) && !resto(x, originale) && !unOrario(x, originale, fN)),
    nuovi: g.nuovi.filter((x) => !inMisura(valore(x, modificato), cN, cO, originale) && !cE(valore(x, modificato), fO, vO) && !oraDetta(x, fN, vO) && !quasiArticolo(x, modificato) && !resto(x, modificato) && !unOrario(x, modificato, fO) && !/^due$/i.test(x)) }));
}

const PRECISA = re("super\\p{L}+|eccede\\p{L}*|circa|quasi|oltre|almeno|più o meno|compiut[oaie]|ancora|minim[oa]|massim[oa]|non meno|non più|più d\\p{L}+|meno d\\p{L}+|fino a[dl]?|entro|partire|intorno|attorno|all'incirca|approssimativ\\p{L}+|poco|appena|\\p{L}+ntina|\\p{L}*decina|dozzina|centinaio|migliaio|sopra|sotto|superior\\p{L}|inferior\\p{L}|abbondant\\p{L}|about|around|some|roughly|approximately|nearly|almost|over|under|least|most|than|up to|environ|près|quelque|autour|moins|plus|presque|jusqu|etwa|rund|ungefähr|mindestens|über|fast|knapp|unter|bis|höchstens|unos|unas|cerca|alrededor|menos|más|hasta|casi|aproximadamente|mais|até|quase|ongeveer|minstens|meer|bijna|ruim|minder|maximaal|minimaal", "iu");
/** «circa 25 minuti» che diventa «25 minuti»: solo se vicino al numero non c'è nessun'altra precisazione. */
export function precisazioniPerse(incerte, originale, modificato) {
  const intorno = (testo, dato) => { const n = /\d[\d.,:]*|\p{L}+/u.exec(dato); if (!n) return null; const t = testo.replace(/\s/g, " "), i = t.search(new RegExp(P + n[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + F, "u")); return i < 0 ? null : { attorno: t.slice(Math.max(0, i - 50), i).split(/\d[\d.,]*|[;:]/).at(-1) + " # " + t.slice(i + n[0].length, i + n[0].length + 28).split(/[.;:,]|\d/)[0], dove: estratto(t, i, i + n[0].length) }; };
  const out = [];
  for (const x of incerte) {
    const inMeno = (dato, testo) => /^(?:meno|più) di /i.test(dato) && re("in " + dato).test(testo.replace(/\s+/g, " ")); // «un quarto in meno di dieci anni prima»: il «meno» è del quarto
    if (inMeno(x.original, originale) || inMeno(x.candidate, modificato)) continue;
    const numero = (s) => (/[€$£]?\s?\d.*$/.exec(s) || [s])[0], conO = PRECISA.test(x.original), corto = conO ? x.candidate : x.original;
    const nudo = intorno(conO ? modificato : originale, numero(corto)), pieno = intorno(conO ? originale : modificato, numero(conO ? x.original : x.candidate) === (conO ? x.original : x.candidate) ? x[conO ? "original" : "candidate"].split(" ").slice(-1)[0] : numero(conO ? x.original : x.candidate));
    if (!nudo || PRECISA.test(nudo.attorno)) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Precisazione ${conO ? "tolta" : "aggiunta"}: ${x.original} → ${x.candidate}`, dove: conO ? nudo.dove : pieno?.dove || x.candidate, prova: `Nell'originale: «${conO ? pieno?.dove || x.original : nudo.dove}».`, cosaFare: "«Circa», «almeno» e «al massimo» cambiano il significato: controlla se la parola serve." }));
  }
  return out;
}

const prepara = (f) => f.replace(/’/g, "'").toLowerCase().replace(re("non meno di"), "almeno").replace(re("non più di|non oltre|non superare|non superi|non superino"), "al massimo").replace(/a meno che ([^.;]{0,80}?)(?<!\p{L})non(?!\p{L})/gu, "salvo $1").replace(re("a meno che|a meno di"), "salvo").replace(re("non (dev\\p{L}+|serve|occorre) (?:per forza|necessariamente|obbligatoriamente)(?: essere)?|non è (?:obbligatori[oa]|necessari[oa])"), "anche non").replace(/(?<!\p{L})non(?!\p{L})([^.;,]*?)(?<!\p{L})(?:mai|nulla|niente|nessun[oa]?)(?!\p{L})/gu, "non$1");
const conta = (f, x) => (f.match(re(x)) || []).length;
const ECCETTO = "salvo|tranne|eccetto|eccezion[ei]|fuorché|se non|ma non|esclus[oaie]|ad esclusione";
const NEGA = "non|no|senza|né|nessun[oa]?|niente|nulla|mai|evit\\p{L}+|priv[oaie] di|viet\\p{L}+|divieto|impossibil\\p{L}+|esclus[oaie]|neppure|nemmeno|neanche";
const OBBLIGO = "dev[eo]|devono|dovr\\p{L}+|dovev\\p{L}+|debba\\p{L}*|obblig\\p{L}+|tenut[oaie] a[d]?|occorr\\p{L}+|bisogna|necessari[oaie]|va|vanno|andr(?:à|anno)|condannat[oaie]|serv(?:e|ono)|richied\\p{L}+|richiest[oaie]|impone|impongono";
const POSSIBILE = "può|puoi|possono|possiamo|potr\\p{L}+|potev\\p{L}+|possa\\p{L}*|facoltà|basta|bastano|possibil[ei]|consentit[oaie]|permess[oaie]|permett\\p{L}+|(?!responsabil|variabil|amabil|probabil|stabil|sensibil|terribil)\\p{L}{3,}[ai]bil[ei]|diritto|liber[oaie] di|in grado";
const CONTRARI = { it: [["prima", "dopo"], ["aument\\p{L}+|increment\\p{L}+", "diminu\\p{L}+|riduzion[ei]"], ["massimo", "minimo"]], en: [["before", "after"], ["increas\\p{L}+|rise", "decreas\\p{L}+|fall"], ["maximum", "minimum"]] };
const ORDINE = /^\s*[«“"]?(?:Non\s+)?\p{Lu}?\p{L}+(?:ate|ete|ite|ateli|atela|atelo|atele|etelo|etela|etevi|atevi)(?!\p{L})/u, SOLO = re("(?:può|possono|potrà|potranno) (?:\\p{L}+ ){0,2}(?:solo|soltanto|solamente|esclusivamente)");
/** Vero se le due frasi, dette con parole diverse, negano o obbligano allo stesso modo. */
export function stessoSenso(tipo, a, b, lingua) {
  // La frase c'è ancora tutta, parola per parola, dentro una più lunga: il resto viene da un'altra frase.
  const nuda = (f) => (f.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).join(" "), na = nuda(a), nb = nuda(b);
  if (na !== nb && Math.min(na.split(" ").length, nb.split(" ").length) >= 5 && (` ${nb} `.includes(` ${na} `) || ` ${na} `.includes(` ${nb} `)) && !/(?:^| )(?:non|no|not|ne|nicht|kein\w*)$/.test((na.length < nb.length ? nb : na).split(na.length < nb.length ? na : nb)[0].trim())) return true;
  // Il motore segnala anche un «dopo» che sparisce («arriva dopo due mesi», «passano due mesi»): conta solo se arriva il suo contrario.
  if (tipo === "opposites" && CONTRARI[lingua]) return !CONTRARI[lingua].some(([p, q]) => (re(p).test(a) && !re(q).test(a) && re(q).test(b) && !re(p).test(b)) || (re(q).test(a) && !re(p).test(a) && re(p).test(b) && !re(q).test(b)));
  if (lingua !== "it") return false;
  const x = prepara(a), y = prepara(b);
  // Due frasi quasi identiche in cui cambia solo il numero dei «non»: è un cambiamento, non un altro modo di dirlo.
  const quasiUguali = simili(insieme(x, NEGA), insieme(y, NEGA)) >= 0.9;
  const apreNessuno = /^\W*(?:(?:e|ma|poi|però) )?(?:nessun|niente|nulla|mai)/;
  if (tipo === "negation" && quasiUguali && conta(a.toLowerCase(), "non") !== conta(b.toLowerCase(), "non") && !apreNessuno.test(x) && !apreNessuno.test(y)) return false;
  if (tipo === "negation") return conta(x, NEGA) === conta(y, NEGA) || (!quasiUguali && conta(x, ECCETTO) > 0 && conta(y, ECCETTO) > 0 && Math.abs(conta(x, NEGA) - conta(y, NEGA)) <= 2);
  if (tipo === "modality") { // «Lasciate riposare» obbliga come «deve riposare»; «può… solo con» obbliga come «occorre»
    if ((ORDINE.test(a) && conta(y, OBBLIGO)) || (ORDINE.test(b) && conta(x, OBBLIGO))) return true;
    if ((SOLO.test(x) && conta(y, OBBLIGO)) || (SOLO.test(y) && conta(x, OBBLIGO))) return true; const segni = (f) => [conta(f, OBBLIGO), conta(f, POSSIBILE)], [o1, p1] = segni(x), [o2, p2] = segni(y); return !!o1 === !!o2 && !!p1 === !!p2 && (o1 - o2) * (p1 - p2) >= 0; }
  return false;
}

const senzaVirgolette = (f) => f.replace(/«[^»]*»?|“[^”]*”?|"[^"]*"?/g, " ");
/** Vero se lo stesso cambiamento è già segnalato con un altro nome: un solo punto da guardare, non due. */
export function giaDetto(tipo, a, b, lingua, precisate, citazioniRitoccate) {
  if (tipo === "opposites") {
    const senza = (f, y) => precisate.reduce((t, x) => t.replace(x[y], " "), f.replace(/\s+/g, " "));
    const limite = re("almeno|al massimo|minimo|massimo|più|meno|oltre|sotto|sopra|at least|at most|more|less|over|under|au moins|au plus|plus|moins|mindestens|höchstens");
    return precisate.some((x) => a.includes(x.original.split(" ").at(-1)) && b.includes(x.candidate.split(" ").at(-1))) && (senza(a, "original") !== a || limite.test(a)) && !re("prima|dopo|before|after|inizio|fine|aument\\p{L}+|diminu\\p{L}+|avant|après|vor|nach").test(a + " " + b);
  }
  if (!citazioniRitoccate || lingua !== "it" || tipo === "opposites") return false;
  const x = senzaVirgolette(a), y = senzaVirgolette(b);
  return x !== a && y !== b && stessoSenso(tipo, x, y, lingua);
}

/** «può rinviare» → «deve rinviare», «non possono essere» → «possono essere»: anche dentro frasi molto riscritte. */
export function verbiModali(originale, modificato, lingua, gia) {
  if (lingua !== "it") return [];
  const trova = (testo) => { const v = new Map(), t = testo.replace(/\s/g, " ");
    for (const m of t.matchAll(re("(?:(non)\\s+)?(?:(può|possono|potrà|potranno)|(deve|devono|dovrà|dovranno))\\s+((?:(?:essere|venire)\\s+)?\\p{L}{5,})"))) { const k = m[4].toLowerCase().replace(/(?:essere|venire) /, "").replace(/[aeio]$/, ""); v.set(k, v.has(k) ? null : { nega: !!m[1], obbligo: !!m[3], detto: m[0], dove: estratto(t, m.index, m.index + m[0].length) }); }
    return v; };
  const A = trova(originale), B = trova(modificato), out = [];
  for (const [k, a] of A) { const b = B.get(k); if (!a || !b || (a.nega === b.nega && a.obbligo === b.obbligo)) continue;
    if (gia.some((s) => s.dove.replace(/\s/g, " ").includes(b.detto))) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: a.nega !== b.nega ? "Negazione cambiata" : "Possibilità o obbligo cambiati", dove: b.dove, prova: `Nell'originale: «${a.dove}».`, cosaFare: "Rileggi le due frasi: dicono la stessa cosa?" })); }
  return out;
}

const VERBO = "p(?:uò|ossono|ossiamo|uoi|otr(?:à|anno)|otev(?:a|ano))", DEVE = "d(?:eve|evono|ovr(?:à|anno)|ovev(?:a|ano))", E = "(?:è|sono|sarà|saranno|era|erano|viene|vengono)";
const DOVERI = [ // l'ordine conta: ciò che è riconosciuto si toglie, e non si legge due volte
  ["libero", `non ${E} (?:\\p{L}+ )?(?:necessari|obbligatori|richiest|indispensabil)\\p{L}|non (?:occorre|occorrono|serve|servono|bisogna per forza)|facoltativ\\p{L}|superflu\\p{L}|${VERBO} scegliere se|(?:è|sono|vivamente) (?:s?consigliat|raccomandat|suggerit)\\p{L}|a (?:propria )?(?:scelta|discrezione)`],
  ["vieta o libero", `non (?:si )?${DEVE}|non (?:va|vanno)`],
  ["vieta", `non (?:\\p{L}{1,3} )?${VERBO}|non (?:\\p{L}{1,3} )?${E} (?:\\p{L}+ )?(?:permess|consentit|ammess|possibil|autorizzat)\\p{L}|non si (?:accett|ammett)\\p{L}+|vietat\\p{L}|proibit\\p{L}|preclus\\p{L}|divieto`],
  ["obbliga", `${DEVE}|obbligatori\\p{L}|obbligo|d'obbligo|${E} tenut\\p{L} a\\p{L}*|occorre|occorrono|bisogna|${E} (?:necessari|indispensabil)\\p{L}|(?:va|vanno) \\p{L}+(?:at|ut|it|ss|rs|tt|st)[oaie]`],
  ["permette", `${VERBO}|(?:permess|consentit|ammess|benvenut|accessibil|autorizzat)\\p{L}|${E} possibile|h?a(?:nno)? (?:la possibilità|modo|facoltà|il diritto|diritto)|avr(?:à|anno) (?:la possibilità|modo|facoltà|il diritto|diritto)`],
].map(([k, x]) => [k.split(" o "), re(x)]);
/** Vero se le due frasi parlano dello stesso dovere: «non era ammesso» e «era proibito». */
export const stessoDovere = (a, b) => { const x = dovere(a), y = dovere(b); return !!x && !!y && x.chi.join() === y.chi.join() && conta(x.resto, NEGA) === conta(y.resto, NEGA); };
const RISERVA = re("solo|soltanto|solamente|unicamente|esclusivamente|senza|purché|a condizione|a patto|salvo|tranne|eccetto|fuorché|se non|ad eccezione|a meno|prima d\\p{L}+|finché|fino a\\p{L}*|nessun\\p{L}*|né|impedi\\p{L}+|evita\\p{L}+|rifiut\\p{L}+|manca\\p{L}+|assen\\p{L}+");
function dovere(f) {
  let t = f.replace(/’/g, "'").toLowerCase(), chi = null, quanti = 0;
  for (const [k, x] of DOVERI) if (new RegExp(x.source, x.flags).test(t)) { quanti++; chi = k; t = t.replace(x, " "); }
  return quanti === 1 ? { chi, resto: t } : null;
}
const tronca = (s) => new Set([...s].filter((w) => w.length > 3).map((w) => w.slice(0, 5)));
/** «è obbligatorio» che diventa «può», «è vietato» che diventa «è permesso», anche se il resto della frase è detto con altre parole. */
export function doveri(originale, modificato, lingua, gia) {
  if (lingua !== "it") return [];
  const leggi = (t) => frasi(t).flatMap((f) => f.split(/(?<=[;:])\s/)).map((f) => ({ f, d: dovere(f), r: tronca(insieme(f)) })), A = leggi(originale), B = leggi(modificato), out = [];
  if (A.length * B.length > 250000) return [];
  const comuni = (a, b) => { let n = 0; for (const w of a.r) if (b.r.has(w)) n++; return n / Math.max(3, a.r.size) < 0.4 ? 0 : n / Math.max(3, Math.min(a.r.size, b.r.size)); };
  for (const b of B) {
    if (!b.d || RISERVA.test(b.f)) continue;
    const [primo, secondo] = A.map((a) => ({ a, s: comuni(a, b) })).sort((x, y) => y.s - x.s);
    if (!primo || primo.s < 0.4 || (secondo && secondo.s > primo.s * 0.75)) continue;
    const { a } = primo; if (!a.d || a.f === b.f || RISERVA.test(a.f) || a.d.chi.some((k) => b.d.chi.includes(k))) continue;
    const due = [a.d.chi, b.d.chi].flat(), ha = (k) => due.includes(k);
    if ((ha("permette") && ha("libero")) || (ha("obbliga") && ha("vieta"))) continue; // «è facoltativo» e «può»; «non si può mancare» e «si deve venire»
    if (gia.some((s) => { const d = s.dove.replace(/\s+/g, " ").replace(/^… | …$/g, ""); return /^(?:Negaz|Possib|Citaz|Parola)/.test(s.titolo) && (d.includes(b.f) || b.f.includes(d)); })) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: "Possibilità o obbligo cambiati", dove: b.f, prova: `Nell'originale: «${a.f}».`, cosaFare: "Rileggi le due frasi: dicono la stessa cosa?" }));
  }
  return out;
}

/** Le altre lingue scrivono la stessa cosa in modi che il motore non pareggia: si riportano a una forma sola prima del confronto. */
export function uniforma(testo, lingua) {
  let t = testo;
  if (lingua === "it") t = t.replace(/(?<=(?:\s|\p{L}))([’'])(\d{2})(?![\d'’]|\s?(?:%|per ?cento))/gu, (_, a, n) => `${a}${+n < 30 ? 20 : 19}${n}`); // «l'81» e «il 1981»
  if (lingua === "fr") t = t.replace(/(?<![\d,.])(\d{1,3})((?:[ \u00a0\u202f]\d{3})+)(?!\d)/g, (_, a, b) => a + b.replace(/\D/g, "")).replace(/(?<!\d)(\d{1,3})((?:\.\d{3})+)(?![\d,])/g, (_, a, b) => a + b.replace(/\D/g, "")).replace(/(?<!\d)(\d{1,2}) ?h(?: ?(\d{2}))?(?![\p{L}\d])/gu, (_, h, m) => `${h}:${m || "00"}`);
  if (lingua === "de") {
    const M = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    t = t.replace(/(?<![\d.])(\d{1,2})\.(1[0-2]|0?[1-9])\.(\d{4})?(?!\d)/g, (x, g, m, a) => +g > 31 ? x : `${+g}. ${M[m - 1]}${a ? " " + a : ""}`).replace(/(?<![\d:.])(\d{1,2})(?:\.(\d{2}))? Uhr/g, (_, h, m) => `${h}:${m || "00"} Uhr`);
  }
  if (lingua === "en") {
    const N = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], n = N.join("|"), h24 = (h, dopo) => /^\W*(?:p\.?m|in the (?:evening|afternoon)|at night)/i.test(dopo) && h < 12 ? h + 12 : h;
    t = t.replace(new RegExp(`\\b(half|quarter) past (${n}|\\d{1,2})\\b([^.]{0,18})`, "gi"), (_, q, h, d) => { const x = /\d/.test(h) ? +h : N.indexOf(h.toLowerCase()) + 1; return `${h24(x, d)}:${/half/i.test(q) ? 30 : 15}${d}`; })
      .replace(/(?<![\d:])(\d{1,2})[:.](\d{2})(?= ?(?:p\.?m|a\.?m))( ?(?:p\.?m|a\.?m)\.?)/gi, (_, h, m, d) => `${h24(+h, d)}:${m}${d}`).replace(/(?<![\d:.])(\d{1,2}) ?(p\.?m|a\.?m)\b\.?/gi, (_, h, d) => `${h24(+h, d)}:00 ${d}`);
  }
  if (lingua !== "it") t = t.replace(/(\d) ?(?:euros?|EUR)(?!\p{L})/giu, "$1 €").replace(/(?:€|EUR) ?(\d[\d.,]*\d|\d)/g, "$1 €"); // il cambio di moneta lo guarda monete()
  return t;
}

const VALUTE = { "€": "euro|€|EUR", "$": "dollar[ios]?|dollars?|\\$|USD", "£": "sterline|pounds?|£|GBP", CHF: "franchi|francs suisses|CHF", "¥": "yen|¥" };
/** «72 euro» che diventa «72 dollari»: la cifra è uguale, la moneta no. */
export function monete(originale, modificato) {
  const nomi = Object.values(VALUTE).join("|"), quale = (s) => Object.keys(VALUTE).find((k) => new RegExp(`^(?:${VALUTE[k]})$`, "i").test(s));
  const leggi = (testo) => { const v = new Map(), t = testo.replace(/\s/g, " ");
    for (const m of t.matchAll(new RegExp(`(?:(€|\\$|£|¥|EUR|USD|GBP|CHF)\\s?)?(?<![\\d.,])(\\d+(?:[., ]\\d{3})*(?:[.,]\\d{1,2})?)(?![\\d])(?:\\s?(mila|milioni|miliardi|million|billion)(?:\\s+di)?)?(?:\\s?(${nomi})(?!\\p{L}))?`, "giu"))) {
      const c = quale(m[1] || m[4] || ""); if (!c) continue;
      const k = m[2].replace(/\D/g, "") + (m[3] || ""), x = v.get(k); v.set(k, { quali: new Set([...(x?.quali || []), c]), detto: m[0].trim(), dove: estratto(t, m.index, m.index + m[0].length) }); }
    return v; };
  const A = leggi(originale), B = leggi(modificato), out = [];
  for (const [k, a] of A) { const b = B.get(k); if (!b || a.quali.size > 1 || b.quali.size > 1 || [...a.quali][0] === [...b.quali][0]) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Numero diverso: ${a.detto} → ${b.detto}`, dove: b.dove, prova: `La cifra è la stessa, la moneta no. Nell'originale: «${a.dove}».`, cosaFare: "Rimetti la moneta dell'originale, se il cambiamento non è voluto." })); }
  return out;
}

const frasi = (t) => t.split(/(?<=[.!?…][»”"]?)\s+|\n+/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
const NEGAZIONI = { it: NEGA, en: "not|no|never|cannot|without|none|nobody|nothing|\\p{L}+n't", fr: "pas|jamais|aucune?|sans|rien|personne", de: "nicht|kein\\p{L}*|nie|niemals|ohne|nichts", es: "no|nunca|jamás|sin|nada|nadie|ningun\\p{L}*|ningún", pt: "não|nunca|jamais|sem|nada|ninguém|nenhum\\p{L}*" };
const insieme = (f, togli) => new Set((togli ? f.toLowerCase().replace(re(togli), " ") : f.toLowerCase()).match(/[\p{L}\p{N}]+/gu) || []);
const simili = (a, b) => { const c = [...a].filter((x) => b.has(x)).length; return c / Math.max(1, a.size + b.size - c); };

/** Il motore confronta le frasi nell'ordine in cui stanno. Se una frase cambia posto e perde un «non», la si ritrova qui. */
export function frasiSpostate(originale, modificato, lingua, gia) {
  const nega = NEGAZIONI[lingua]; if (!nega) return [];
  const A = frasi(originale), B = frasi(modificato); if (A.length * B.length > 250000) return [];
  const inA = new Set(A), inB = new Set(B), out = [], candidate = B.filter((f) => !inA.has(f)).map((f) => [f, insieme(f, nega)]);
  for (const a of A) {
    if (inB.has(a)) continue;
    const x = insieme(a, nega), b = candidate.map(([f, y]) => [simili(x, y), f]).sort((p, q) => q[0] - p[0])[0];
    if (!b || b[0] < 0.85 || x.size < 3 || conta(a.replace(/’/g, "'").toLowerCase(), nega) === conta(b[1].replace(/’/g, "'").toLowerCase(), nega) || stessoSenso("negation", a, b[1], lingua)) continue;
    if (gia.some((s) => /^(?:Negazione|Citazione)/.test(s.titolo) && (s.dove.replace(/\s+/g, " ").includes(b[1]) || b[1].includes(s.dove.replace(/\s+/g, " ").replace(/^… | …$/g, ""))))) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: "Negazione cambiata", dove: b[1], prova: `Nell'originale: «${a}».`, cosaFare: "Rileggi le due frasi: dicono la stessa cosa?" }));
  }
  return out;
}

/** Un dato tolto e uno aggiunto nella stessa frase, che ha cambiato posto, sono un dato cambiato. */
export function accoppia(gruppo, originale, modificato) {
  const A = frasi(originale), B = frasi(modificato), nuovi = [...gruppo.nuovi], via = [], cambiati = [...gruppo.cambiati];
  if (!gruppo.via.length || !nuovi.length || gruppo.via.length * nuovi.length > 400) return gruppo;
  const dove = (F, x) => F.filter((f) => f.includes(x));
  for (const x of gruppo.via) {
    const fa = dove(A, x), i = nuovi.findIndex((y) => dove(B, y).some((g) => fa.some((f) => simili(insieme(f, "\\p{L}*\\d\\p{L}*"), insieme(g, "\\p{L}*\\d\\p{L}*")) >= 0.6)));
    if (i < 0) via.push(x); else cambiati.push({ original: x, candidate: nuovi.splice(i, 1)[0] });
  }
  return { ...gruppo, via, nuovi, cambiati };
}

/** «non è difficile» → «è difficile», anche in frasi riscritte da capo: conta lo stesso aggettivo, detto una volta sola per parte. */
export function predicatiNegati(originale, modificato, lingua, gia) {
  if (lingua !== "it") return [];
  const leggi = (testo) => { const v = new Map(), t = testo.replace(/\s/g, " ");
    for (const m of t.matchAll(re("(?:(non|né|neppure|nemmeno) (?:\\p{L}{1,4} )?)?(è|sono|era|erano|fu|furono|sarà|saranno|risulta|risultano|resta|restano|diventa|sembra)(?: (?:però|invece|più|molto|poi|anche|ancora|stat[oaie]|risultat[oaie]|sempre)){0,3} (\\p{L}{5,})"))) {
      const k = m[3].toLowerCase().replace(/[aeio]$/, "").replace(/(?:issim|h)$/, ""); v.set(k, v.has(k) ? null : { nega: !!m[1], detto: m[0], dove: estratto(t, m.index, m.index + m[0].length), solo: t.slice(m.index, m.index + m[0].length + 30) }); }
    return v; };
  const A = leggi(originale), B = leggi(modificato), out = [];
  for (const [k, a] of A) { const b = B.get(k); if (!a || !b || a.nega === b.nega) continue;
    if (/(?<!\p{L})(?:solo|soltanto|tutt)/u.test(a.solo + b.solo) || gia.some((s) => /^Negaz|^Citaz/.test(s.titolo) && s.dove.replace(/\s/g, " ").includes(b.detto))) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: "Negazione cambiata", dove: b.dove, prova: `Nell'originale: «${a.dove}».`, cosaFare: "Rileggi le due frasi: dicono la stessa cosa?" })); }
  return out;
}

/** «Circa un terzo» → «un terzo»: il motore guarda le precisazioni solo davanti ai numeri. */
export function frazioniPrecise(originale, modificato, lingua) {
  if (lingua !== "it") return [];
  const leggi = (testo) => { const v = new Map(), t = testo.replace(/\s/g, " ").replace(/’/g, "'");
    for (const m of t.matchAll(re("(?:(circa|quasi|oltre|almeno|più di|meno di|poco più di|poco meno di|al massimo|appena) )?(?:il |la |l')?((?:un|due|tre|quattro) (?:terz[oi]|quart[oi]|quint[oi]|decim[oi])|(?<=la )metà|mezz'ora|un'ora)(?: d'ora)?"))) if (!/d'ora$/.test(m[0])) { const k = m[2].toLowerCase(); v.set(k, v.has(k) ? null : { q: (m[1] || "").toLowerCase(), detto: m[0].trim(), dove: estratto(t, m.index, m.index + m[0].length), dopo: t.slice(Math.max(0, m.index - 24), m.index) + "|" + t.slice(m.index + m[0].length, m.index + m[0].length + 12) }); }
    return v; };
  const A = leggi(originale), B = leggi(modificato), out = [];
  for (const [k, a] of A) { const b = B.get(k); if (!a || !b || a.q === b.q || /circa|più o meno|all'incirca|intorno|attorno/.test(a.dopo + b.dopo) || (a.q && b.q && /meno/.test(a.q) === /meno/.test(b.q))) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Precisazione cambiata: ${a.detto} → ${b.detto}`, dove: b.dove, prova: `Nell'originale: «${a.dove}».`, cosaFare: "«Circa», «almeno» e «al massimo» cambiano il significato: rimetti la parola giusta." })); }
  return out;
}
/** Quanto si somigliano due frasi, da 0 a 1. Sotto 0,2 il motore può aver accoppiato frasi diverse. */
export const somiglianza = (a, b) => simili(insieme(a), insieme(b));

/** «massimo dieci chili» e «non deve pesare più di 10 kg» sono lo stesso limite: il motore non vede il «non». */
export function limiteUguale({ original, candidate }, originale, modificato) {
  const verso = (dato, testo) => {
    const t = testo.replace(/\s+/g, " ").toLowerCase(), d = dato.toLowerCase(), i = t.indexOf(d), nega = i >= 0 && /(?<!\p{L})non(?!\p{L})[^.;:]{0,40}$/u.test(t.slice(0, i));
    const v = /^(?:più|oltre|superior|sopra)/.test(d) ? 1 : /^(?:meno|sotto|inferior)/.test(d) ? -1 : /^(?:al )?massimo|^non (?:più|oltre)/.test(d) ? -2 : /^(?:almeno|minimo|non meno)/.test(d) ? 2 : 0;
    return nega && Math.abs(v) === 1 ? -2 * v : v;
  };
  const a = verso(original, originale), b = verso(candidate, modificato);
  return a !== 0 && a === b;
}
