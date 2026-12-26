/*
 * Coerenza interna: il testo si contraddice da solo?
 * Regole semplici, senza IA e senza rete. Ogni regola preferisce tacere che dare un falso allarme.
 * È "errore" solo ciò che si dimostra con un calcolo o con il calendario.
 */
import { risultato, segnalazione } from "../assets/contratto.js";
import { estratto } from "../assets/documento.js";

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const senzaAccenti = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const L = "\\p{L}\\p{N}";

function giorniDelMese(anno, mese) { return new Date(Date.UTC(anno, mese, 0)).getUTCDate(); }

export function date(paragrafi) {
  const out = [];
  const estesa = new RegExp(`(?<![${L}])(?:(${GIORNI.map((g) => g.replace("ì", "[ìi]['’]?")).join("|")}),?\\s+)?(\\d{1,2})[°º]?\\s+(${MESI.join("|")})(?:\\s+(?:del\\s+)?(\\d{4}))?(?![${L}])`, "giu");
  const cifre = /(?<![\d./-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4})(?![\d/-]|\.\d)/g;
  for (const p of paragrafi) {
    for (const m of p.matchAll(estesa)) {
      const giorno = +m[2], mese = MESI.indexOf(m[3].toLowerCase()) + 1, anno = m[4] ? +m[4] : null;
      controlla(p, m, giorno, mese, anno, m[1]);
    }
    for (const m of p.matchAll(cifre)) {
      const giorno = +m[1], mese = +m[3];
      if (mese > 12) continue; // può essere una data all'americana o un codice: non è un errore dimostrato
      controlla(p, m, giorno, mese, +m[4], null);
    }
  }
  function controlla(p, m, giorno, mese, anno, nomeGiorno) {
    if (!mese) return;
    const dove = estratto(p, m.index, m.index + m[0].length), max = giorniDelMese(anno || 2024, mese);
    if (giorno < 1 || giorno > max) {
      out.push(segnalazione({ livello: "errore", titolo: `Data che non esiste: ${m[0].trim()}`, dove,
        prova: `${MESI[mese - 1][0].toUpperCase() + MESI[mese - 1].slice(1)}${anno ? " " + anno : ""} ha ${max} giorni.`, cosaFare: "Controlla il giorno e il mese sulla fonte." }));
    } else if (nomeGiorno && anno > 1752) {
      const vero = GIORNI[new Date(Date.UTC(anno, mese - 1, giorno)).getUTCDay()];
      if (senzaAccenti(vero) !== senzaAccenti(nomeGiorno).replace(/['’]/g, ""))
        out.push(segnalazione({ livello: "errore", titolo: `Giorno della settimana sbagliato: ${m[0].trim()}`, dove,
          prova: `Nel calendario il ${giorno} ${MESI[mese - 1]} ${anno} era ${vero}.`, cosaFare: `Scrivi «${vero}», oppure correggi la data.` }));
    }
  }
  return out;
}

export function intervalli(paragrafi) {
  const out = [], re = /(?<![\d./-])(1\d{3}|20\d{2})\s?[-–—]\s?(1\d{3}|20\d{2})(?![\d/-]|\.\d)/g;
  for (const p of paragrafi) for (const m of p.matchAll(re)) {
    const [a, b] = [+m[1], +m[2]], prima = p.slice(Math.max(0, m.index - 14), m.index), dopo = p.slice(m.index + m[0].length, m.index + m[0].length + 6);
    if (a <= b || /(issn|pp?\.|pagg?\.|pagine|tel\.?|n\.|nn\.|art\.|artt\.)\s*:?\s*$/i.test(prima) || /^\s*a\.\s?C/i.test(dopo)) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Anni in ordine inverso: ${m[0]}`, dove: estratto(p, m.index, m.index + m[0].length),
      prova: `${a} viene dopo ${b}.`, cosaFare: "Se sono anni, uno dei due è sbagliato o vanno scambiati." }));
  }
  const parole = /(?<![\p{L}\p{N}])(?:(?:tra|fra)\s+il\s+(1\d{3}|20\d{2})\s+e\s+il|dal\s+(1\d{3}|20\d{2})\s+al)\s+(1\d{3}|20\d{2})(?![\d/-]|[.,]\d|\s*a\.\s?C|\s*(?:euro|€|%|m(?![\p{L}])|km|metri|persone|abitanti))/giu;
  const vita = /(?<![\p{L}])nat[oa]\s+(?:\p{L}+\s+){0,4}nel\s+(1\d{3}|20\d{2})\s*,?\s+(?:e\s+)?(?:è\s+)?mort[oa]\s+(?:\p{L}+\s+){0,4}nel\s+(1\d{3}|20\d{2})(?!\d)/giu;
  for (const p of paragrafi) for (const m of [...p.matchAll(parole), ...p.matchAll(vita)]) {
    const anni = m.slice(1).filter(Boolean).map(Number);
    if (anni[0] <= anni[1]) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Anni in ordine inverso: ${m[0]}`, dove: estratto(p, m.index, m.index + m[0].length), prova: `${anni[0]} viene dopo ${anni[1]}.`, cosaFare: "Uno dei due anni è sbagliato, oppure vanno scambiati." }));
  }
  return out;
}

const numero = (s) => parseFloat(s.replace(/\.(?=\d{3}(?!\d))/g, "").replace(",", "."));

export function percentuali(paragrafi) {
  const out = [], n = "(\\d{1,3}(?:\\.\\d{3})+|\\d+)", pc = "(\\d{1,3}(?:[,.]\\d+)?)\\s?(?:%|per cento)", no = "(?!\\s*(?:CI|IC|di\\s|in (?:più|meno)))", inizio = "(?<![\\d.,/-])";
  const lega = "(?:\\s*\\((?:pari\\s+a(?:l\\s+|ll['’])|cioè\\s+|ovvero\\s+|circa\\s+)?|,?\\s+(?:pari\\s+a(?:l\\s+|ll['’])|cioè\\s+|ovvero\\s+))(?:il\\s+|l['’])?";
  const forme = [ // [regola, posizione di parte, tutto, percentuale]
    [`${inizio}${n}\\s+(?:\\p{L}+\\s+)?su\\s+${n}(?:\\s+\\p{L}+)?${lega}${pc}${no}`, 1, 2, 3],
    [`${inizio}${n}\\s+(?:de(?:i|gli|lle)|tra i|tra le|fra i|fra le)\\s+${n}(?:\\s+\\p{L}+)?${lega}${pc}${no}`, 1, 2, 3],
    [`${inizio}${pc}(?:\\s+\\p{L}+)?\\s*\\(${n}\\s+su\\s+${n}\\)`, 2, 3, 1],
    [`(?<![\\p{L}])su\\s+${n}\\s+\\p{L}+,\\s+${n}(?:\\s+\\p{L}+)?\\s*\\(${pc}\\)`, 2, 1, 3],
  ];
  for (const p of paragrafi) for (const [regola, iParte, iTutto, iDetto] of forme) for (const m of p.matchAll(new RegExp(regola, "giu"))) {
    const parte = numero(m[iParte]), tutto = numero(m[iTutto]), detto = parseFloat(m[iDetto].replace(",", "."));
    if (!tutto || parte > tutto) continue;
    const vero = parte / tutto * 100, decimali = (m[iDetto].split(/[,.]/)[1] || "").length;
    if (Math.abs(vero - detto) <= (/circa/i.test(m[0]) ? 5 : Math.max(10 ** -decimali, 0.05)) + 1e-9) continue; // arrotondamento, anche per difetto
    out.push(segnalazione({ livello: "errore", titolo: `Percentuale che non torna: ${m[iDetto]}%`, dove: estratto(p, m.index, m.index + m[0].length),
      prova: `${m[iParte]} su ${m[iTutto]} fa ${vero.toLocaleString("it-IT", { maximumFractionDigits: Math.max(1, decimali) })}%.`, cosaFare: "Uno dei tre numeri è sbagliato: ricontrollali sulla fonte." }));
  }
  return out;
}

export function vite(paragrafi) {
  const visti = new Map(), out = [];
  const re = /((?:\p{Lu}[\p{Ll}'’]+\s+){1,3}\p{Lu}[\p{L}'’-]+)\s*\((1\d{3}|20\d{2})\s?[-–—]\s?(1\d{3}|20\d{2})\)/gu;
  for (const p of paragrafi) for (const m of p.matchAll(re)) {
    const nome = m[1].replace(/\s+/g, " "), anni = `${m[2]}-${m[3]}`, qui = estratto(p, m.index, m.index + m[0].length), prima = visti.get(nome);
    if (!prima) { visti.set(nome, { anni, qui }); continue; }
    if (prima.anni !== anni) out.push(segnalazione({ livello: "errore", titolo: `Date diverse per ${nome}`, dove: qui,
      prova: `Qui è scritto ${anni}, prima era ${prima.anni}: «${prima.qui}».`, cosaFare: "Cerca le date giuste e usale in tutti e due i punti." }));
  }
  return out;
}

// Una sola lettera cambiata, aggiunta, tolta o scambiata con la vicina.
export function unaLettera(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const ra = a.slice(i), rb = b.slice(i);
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}

export function nomi(paragrafi) {
  const conta = new Map(), minuscole = new Set(), out = [];
  for (const p of paragrafi) for (const m of p.matchAll(/(?<![\p{L}\p{N}])\p{L}[\p{L}]{5,}(?![\p{L}\p{N}])/gu)) {
    const w = m[0];
    if (!/^\p{Lu}\p{Ll}+$/u.test(w)) { minuscole.add(w.toLowerCase()); continue; }
    const inizio = !m.index || /[.!?:»"”(]\s*$/.test(p.slice(Math.max(0, m.index - 6), m.index)), v = conta.get(w) || { volte: 0, dentro: 0, qui: "" };
    v.volte++; if (!inizio) v.dentro++; if (!v.qui || (!inizio && v.dentro === 1)) v.qui = estratto(p, m.index, m.index + w.length);
    conta.set(w, v);
  }
  const propri = [...conta].filter(([w, v]) => v.dentro && !minuscole.has(w.toLowerCase()));
  const comuni = new Map(); // solo i nomi frequenti, divisi per iniziale: così anche un libro intero resta veloce
  for (const x of propri) if (x[1].volte >= 3) { if (!comuni.has(x[0][0])) comuni.set(x[0][0], []); comuni.get(x[0][0]).push(x); }
  for (const [raro, r] of propri) {
    if (r.volte > 2) continue;
    const vicino = (comuni.get(raro[0]) || []).find(([w, v]) => v.volte >= r.volte * 3 && unaLettera(senzaAccenti(raro), senzaAccenti(w)) &&
      raro.slice(0, -1) !== w.slice(0, -1) && !raro.startsWith(w) && !w.startsWith(raro)); // Paolo e Paola, Turchi e Turchia: parole diverse
    if (vicino) out.push(segnalazione({ livello: "dubbio", titolo: `Forse lo stesso nome: ${raro} e ${vicino[0]}`, dove: r.qui,
      prova: `«${vicino[0]}» compare ${vicino[1].volte} volte, «${raro}» ${r.volte === 1 ? "una volta sola" : r.volte + " volte"}.`, cosaFare: "Se è la stessa persona o lo stesso luogo, usa una sola forma." }));
  }
  return out;
}

export function forma(paragrafi) {
  const out = [], doppie = /(?<![\p{L}'’])(il|lo|la|gli|le|un|uno|una|di|del|della|dei|delle|in|nel|nella|per|con|sul|da|dal|dalla|al|alla|è|e|non|sono)\s+\1(?![\p{L}'’])/giu;
  // Una citazione lunga può proseguire nei paragrafi dopo: allora la chiusura non manca.
  const prosegue = (i, apre, chiude) => paragrafi.slice(i + 1, i + 6).some((q) => q.startsWith(apre) || q.split(chiude).length > q.split(apre).length);
  for (const [np, p] of paragrafi.entries()) {
    for (const m of p.matchAll(doppie)) out.push(segnalazione({ livello: "suggerimento", titolo: `Parola ripetuta: ${m[0]}`, dove: estratto(p, m.index, m.index + m[0].length),
      prova: `«${m[1]}» è scritto due volte di seguito.`, cosaFare: "Togline una, se non è voluta." }));
    for (const [apre, chiude] of [["«", "»"], ["“", "”"], ["(", ")"]]) {
      let aperte = [];
      for (let i = 0; i < p.length; i++) { if (p[i] === apre) aperte.push(i); else if (p[i] === chiude) aperte.pop(); }
      if (aperte.length && !prosegue(np, apre, chiude)) out.push(segnalazione({ livello: "suggerimento", titolo: `Manca la chiusura ${chiude}`, dove: estratto(p, aperte[0], aperte[0] + 1),
        prova: `Nel paragrafo un ${apre} si apre e non si chiude.`, cosaFare: "Aggiungi la chiusura." }));
    }
  }
  return out;
}

/** Citazioni autore-anno nel testo, come (Rossi 2019) o Rossi (2019), senza voce in bibliografia. */
export function citazioni(corpo, bibliografia, motore = globalThis.REV_CHECKER) {
  if (bibliografia.length < 2) return [];
  const voci = bibliografia.map((b) => ({ testo: " " + motore.normalize(b) + " ", anni: b.match(/\b(1[5-9]|20)\d{2}\b/g) || [] }));
  const visti = new Set(), out = [];
  const cognome = "((?:(?:De|Di|Da|Del|Della|Lo|La|Le|Van|Von)\\s)?\\p{Lu}[\\p{L}'’-]+)";
  const altri = "(?:\\s+(?:et\\s+al\\.?|e\\s+altri|e\\s+\\p{Lu}[\\p{L}'’-]+|&\\s+\\p{Lu}[\\p{L}'’-]+))?";
  const re = [new RegExp(`(?<=[(;]\\s?(?:cfr\\.\\s|vedi\\s|si veda\\s)?)${cognome}${altri},?\\s+((?:1[5-9]|20)\\d{2})[a-z]?(?=\\s*[;:,)])`, "giu"),
    new RegExp(`(?<![\\p{L}])${cognome}${altri}\\s+\\(((?:1[5-9]|20)\\d{2})[a-z]?(?=[):,])`, "gu")];
  const nonAutori = new Set([...MESI, ...GIORNI, "roma", "milano", "torino", "firenze", "bologna", "italia", "legge", "nel", "dal", "anno", "tabella", "figura", "capitolo"]);
  for (const p of corpo) for (const r of re) for (const m of p.matchAll(r)) {
    if (!/^\p{Lu}/u.test(m[1]) || nonAutori.has(m[1].toLowerCase())) continue;
    // «su Nature (2024)», «in Physical Review Letters (2026)», «NBER, 2026»: riviste ed enti, non cognomi
    if (/^\p{Lu}{2,5}$/u.test(m[1]) || (r === re[1] && /(?<!\p{L})(?:[Ss]u|[Ii]n|[Ss]ul|[Ss]ulla|[Ss]ullo|[Nn]el|[Nn]ella|[Dd]al|[Dd]alla)\s+(?:\p{Lu}[\p{L}'’-]+\s+){0,4}$/u.test(p.slice(Math.max(0, m.index - 80), m.index)))) continue;
    const nome = m[1], anno = m[2], chiave = nome + anno; if (visti.has(chiave)) continue; visti.add(chiave);
    const sue = voci.filter((v) => v.testo.includes(" " + motore.normalize(nome) + " ")), dove = estratto(p, m.index, m.index + m[0].length);
    if (sue.some((v) => v.anni.includes(anno))) continue;
    out.push(sue.length
      ? segnalazione({ livello: "dubbio", titolo: `Anno diverso in bibliografia: ${nome} ${anno}`, dove, prova: `In bibliografia ${nome} c'è, con ${[...new Set(sue.flatMap((v) => v.anni))].join(", ") || "nessun anno"}.`, cosaFare: "Correggi l'anno nel testo o in bibliografia, oppure aggiungi l'opera che manca." })
      : segnalazione({ livello: "dubbio", titolo: `Manca in bibliografia: ${nome} ${anno}`, dove, prova: `Nessuna delle ${bibliografia.length} voci contiene «${nome}».`, cosaFare: "Aggiungi la voce, oppure controlla come è scritto il cognome." }));
  }
  return out;
}

export function note(doc, estrai = globalThis.REV_ESTRAI) {
  if (!doc.note.length || !doc.bibliografia.length) return [];
  const r = estrai.analyzeNotes(doc.note, doc.bibliografia), out = [];
  if (r.rinvioIniziale) out.push(segnalazione({ livello: "errore", titolo: "La prima nota è un rinvio", dove: doc.note[0].slice(0, 160), prova: "«Ibidem» o «ivi» rimanda alla nota precedente, che qui non c'è.", cosaFare: "Scrivi il riferimento completo." }));
  r.mancanti.forEach((c) => out.push(segnalazione({ livello: "dubbio", titolo: `Citato in nota, manca in bibliografia: ${c}`, dove: (doc.note.find((n) => n.includes(c)) || "").slice(0, 160), prova: "Nessuna voce della bibliografia contiene questo cognome.", cosaFare: "Aggiungi la voce, oppure controlla come è scritto il cognome." })));
  return out;
}

export function controlla(doc) {
  const p = doc.corpo, s = [...date(p), ...percentuali(p), ...vite(p), ...intervalli(p), ...nomi(p), ...citazioni(p, doc.bibliografia), ...note(doc), ...forma(p)];
  const limiti = ["Non controlla se un fatto è vero: guarda solo se il testo si contraddice.", "Conosce le regole dell'italiano; in altre lingue trova meno."];
  if (!doc.bibliografia.length) limiti.push("Nessuna bibliografia trovata: le citazioni nel testo non sono state confrontate.");
  else if (!doc.conNote) limiti.push("Nessuna nota letta: note e bibliografia si confrontano solo caricando un file Word.");
  return risultato({ id: "coerenza", nome: "Coerenza interna", versione: "0.1.0", sperimentale: true, segnalazioni: s, limiti,
    sintesi: s.length ? `${s.length} ${s.length === 1 ? "punto" : "punti"} da guardare.` : "Nessuna contraddizione tra quelle che sappiamo cercare." });
}
