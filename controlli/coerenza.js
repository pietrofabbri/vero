/*
 * Coerenza interna: il testo si contraddice da solo?
 * Regole semplici, senza IA e senza rete. Ogni regola preferisce tacere che dare un falso allarme.
 * È "errore" solo ciò che si dimostra con un calcolo o con il calendario.
 */
import { risultato, segnalazione } from "../assets/contratto.js";
import { estratto } from "../assets/documento.js";
import { inCifre } from "./equivalenze.js";

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const senzaAccenti = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const L = "\\p{L}\\p{N}";

function giorniDelMese(anno, mese) { return new Date(Date.UTC(anno, mese, 0)).getUTCDate(); }

export function date(paragrafi) {
  const out = [];
  const estesa = new RegExp(`(?<![${L}])(?:(${GIORNI.map((g) => g.replace("ì", "[ìi]['’]?")).join("|")}),?\\s+(?:il\\s+)?)?(\\d{1,2})[°º]?\\s+(${MESI.join("|")})(?:\\s+(?:del\\s+)?(\\d{4})(?:,\\s+(${GIORNI.map((g) => g.replace("ì", "[ìi]['’]?")).join("|")})(?!['’]?\\s*\\d))?)?(?![${L}])`, "giu");
  const cifre = /(?<![\d./-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4})(?![\d/-]|\.\d)/g;
  for (const p of paragrafi) {
    for (const m of p.matchAll(estesa)) {
      const giorno = +m[2], mese = MESI.indexOf(m[3].toLowerCase()) + 1, anno = m[4] ? +m[4] : null;
      controlla(p, m, giorno, mese, anno, m[1] || m[5]);
    }
    // Nei verbali: «L'anno 2023, sabato 27 aprile»
    for (const m of p.matchAll(new RegExp(`(?<![${L}])anno\\s+(\\d{4}),?\\s+(?:il\\s+(?:giorno\\s+)?|addì\\s+)?(${GIORNI.map((g) => g.replace("ì", "[ìi]['’]?")).join("|")}),?\\s+(\\d{1,2})\\s+(${MESI.join("|")})(?!\\s+(?:del\\s+)?\\d{4}|[${L}])`, "giu")))
      controlla(p, m, +m[3], MESI.indexOf(m[4].toLowerCase()) + 1, +m[1], m[2]);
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
    if (a <= b || /(?:tel|telefono|cell|fax)\.?\s*:?\s*\+?[\d\s/]*$|(issn|pp?\.|pagg?\.|pagine|tel\.?|n\.|nn\.|numeri|art\.|artt\.|bust[ae]|bb?\.|fasc\.|fascicol[oi]|cart(?:ella|elle|\.)|cc?\.|carte|ff?\.|fogli|inv\.|schede)\s*:?\s*$/i.test(prima) || /^\s*a\.\s?C/i.test(dopo)) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Anni in ordine inverso: ${m[0]}`, dove: estratto(p, m.index, m.index + m[0].length),
      prova: `${a} viene dopo ${b}.`, cosaFare: "Se sono anni, uno dei due è sbagliato o vanno scambiati." }));
  }
  const parole = /(?<![\p{L}\p{N}])(?:(?:tra|fra)\s+il\s+(1\d{3}|20\d{2})\s+e\s+il|dal\s+(1\d{3}|20\d{2})\s+al)\s+(1\d{3}|20\d{2})(?![\d/-]|[.,]\d|\s*a\.\s?C|\s*(?:euro|€|%|m(?![\p{L}])|km|metri|persone|abitanti))/giu;
  const vita = /(?<![\p{L}])nat[oa]\s+(?:\p{L}+\s+){0,4}nel\s+(1\d{3}|20\d{2})\s*,?\s+(?:e\s+)?(?:è\s+)?mort[oa]\s+(?:\p{L}+\s+){0,4}nel\s+(1\d{3}|20\d{2})(?!\d)/giu;
  for (const p of paragrafi) for (const m of [...p.matchAll(parole), ...p.matchAll(vita)]) {
    const anni = m.slice(1).filter(Boolean).map(Number);
    if (anni[0] <= anni[1] || /^[^.!?]{0,60}(?:indietro|ritroso|rovescio)/i.test(p.slice(m.index + m[0].length))) continue;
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

/** Nascita e morte dette in modi diversi: «(1841-1909)», «Nome Cognome, 1841-1912», «nato a Savona nel 1897». */
export function nasciteMorti(paragrafi) {
  const N = "(?:\\p{Lu}[\\p{Ll}'’]+\\s+){1,3}\\p{Lu}[\\p{L}'’-]+", A = "(1\\d{3}|20\\d{2})", parenti = /(?<!\p{L})(?:figli[oa]|padre|madre|nipote|fratello|sorella|moglie|marito|nonn[oa]|zi[oa]|omonim[oa]|cugin[oa])(?!\p{L})/iu;
  const detti = [], out = [];
  const metti = (nome, campo, anno, p, m) => detti.push({ nome: nome.replace(/\s+/g, " "), campo, anno: +anno, qui: estratto(p, m.index, m.index + m[0].length) });
  for (const p of paragrafi) {
    for (const m of p.matchAll(new RegExp(`(${N})(?:\\s*\\(|,\\s+)${A}\\s?[-–—]\\s?${A}(?=\\s*[),;.»”"]|$)`, "gu"))) { metti(m[1], "nascita", m[2], p, m); metti(m[1], "morte", m[3], p, m); }
    for (const m of p.matchAll(new RegExp(`(\\p{Lu}\\.\\s?\\p{Lu}\\p{Ll}{2,})(?:\\s*\\(|,\\s+)${A}\\s?[-–—]\\s?${A}(?!\\d)`, "gu"))) { metti(m[1], "nascita", m[2], p, m); metti(m[1], "morte", m[3], p, m); }
    for (const m of p.matchAll(new RegExp(`(${N})\\s*\\(n\\.\\s*${A}[,;]?\\s*(?:[-–—]\\s*)?m\\.\\s*${A}\\)`, "gu"))) { metti(m[1], "nascita", m[2], p, m); metti(m[1], "morte", m[3], p, m); }
    for (const m of p.matchAll(new RegExp(`(?<!\\p{L})(?:(nat|mort)[oa]|(nacque|morì)),?\\s+(?:(?:a|ad|in)\\s+(?:\\p{Lu}[\\p{L}'’]+\\s+){1,3})?nel\\s+${A}(?!\\d)(?:,\\s+(\\p{Lu}\\p{Ll}+)(?!\\p{L}))?`, "giu"))) {
      const campo = /^na/i.test(m[0]) ? "nascita" : "morte", prima = p.slice(Math.max(0, m.index - 140), m.index);
      if (m[4] && /^\p{Lu}/u.test(m[4]) && /^\p{Lu}/u.test(m[0])) { metti(m[4], campo, m[3], p, m); continue; }
      const nomi = [...prima.matchAll(new RegExp(N, "gu"))], apre = /^\p{Lu}/u.test(m[0]), ultima = prima.trimEnd().replace(/[.!?]$/, ""), da = Math.max(...[...ultima.matchAll(/[.!?]\s/g)].map((x) => x.index), -1);
      const n = apre ? nomi.find((x) => x.index > da) : nomi.at(-1); if (!n) continue; // «Nato nel…» riprende il soggetto della frase prima
      const mezzo = prima.slice(n.index + n[0].length);
      if (parenti.test(mezzo) || (mezzo.match(/[.!?]\s/g) || []).length > 1 || /[;»”]/.test(mezzo) || (!apre && /\p{Lu}/u.test(mezzo.replace(/(?<!\p{L})(?:a|ad|in|di)\s+\p{Lu}[\p{L}'’]+/gu, "").replace(/[.!?]\s+\p{Lu}/gu, "")))) continue;
      metti(n[0], campo, m[3], p, m);
    }
  }
  const interi = [...new Set(detti.map((d) => d.nome).filter((n) => n.includes(" ")))], visti = new Map(), fatti = new Set();
  for (const d of detti) {
    let chi = d.nome;
    const iniziale = /^(\p{Lu})\.\s?(\p{Lu}\p{Ll}+)$/u.exec(chi);
    if (iniziale) { const c = interi.filter((n) => n.startsWith(iniziale[1]) && n.endsWith(" " + iniziale[2]) && !/^\p{Lu}\./u.test(n)); if (c.length !== 1) continue; chi = c[0]; }
    if (!chi.includes(" ")) { const c = interi.filter((n) => n.split(" ").includes(chi)); if (c.length !== 1) continue; chi = c[0]; }
    chi = interi.filter((n) => chi === n || chi.endsWith(" " + n)).sort((a, b) => a.length - b.length)[0] || chi; // «Quando Ercole Zambonati»
    const k = chi + d.campo, prima = visti.get(k);
    if (!prima) { visti.set(k, d); continue; }
    if (prima.anno === d.anno || fatti.has(chi)) continue;
    fatti.add(chi);
    out.push(segnalazione({ livello: "dubbio", titolo: `Date diverse per ${chi}`, dove: d.qui, prova: `Qui la ${d.campo} è nel ${d.anno}, prima era nel ${prima.anno}: «${prima.qui}».`, cosaFare: "Cerca la data giusta e usala in tutti e due i punti. Se sono due persone con lo stesso nome, va bene così." }));
  }
  return out;
}

/** Età e anni: chi è nato nel 1937 non compie vent'anni nel 1967. Solo se il testo dà una nascita sola. */
export function eta(paragrafi) {
  const t = paragrafi.join("\n"), A = "(1\\d{3}|20\\d{2})", out = [], G = "(?:\\d{1,2}[°º]?\\s+\\p{L}+\\s+)?";
  const nascite = new Set([...t.matchAll(new RegExp(`(?<!\\p{L})(?:nat[oa]|nacque)(?:\\s+(?:a|ad|in|il|nel|nell['’]|\\p{Lu}[\\p{L}'’]*|\\d{1,2}[°º]?|${MESI.join("|")}|inverno|autunno|estate|primavera|del|di)){1,7}\\s+${A}(?!\\d)`, "giu")), ...t.matchAll(new RegExp(`\\((?:\\p{Lu}[\\p{L}'’]*,?\\s+){0,3}${G}${A}\\s?[-–—]\\s?(?:\\p{Lu}[\\p{L}'’]*,?\\s+){0,3}${G}${A}\\)`, "gu"))].map((m) => +m[1]));
  const morti = [...t.matchAll(new RegExp(`\\((?:\\p{Lu}[\\p{L}'’]*,?\\s+){0,3}${G}${A}\\s?[-–—]\\s?(?:\\p{Lu}[\\p{L}'’]*,?\\s+){0,3}${G}${A}\\)`, "gu"))].map((m) => +m[2]);
  if (nascite.size !== 1) return out;
  const nato = [...nascite][0], altri = /(?<!\p{L})(?:figli[oae]?|padre|madre|nipot[ei]|fratell[oi]|sorell[ae]|moglie|marito|allievi?|amic[oa])(?!\p{L})/iu;
  for (const p of paragrafi) {
    for (const m of p.matchAll(new RegExp(`(?<!\\p{L})nel(?:l['’]\\p{L}+\\s+del)?\\s+${A}(?!\\d)([^.;!?]{0,70}?)(?<!\\p{L})(?:compiuti\\s+i|per\\s+i\\s+suoi|compì(?:\\s+i)?|all['’]età\\s+di|festeggi\\p{L}+\\s+i(?:\\s+suoi)?|(?<=(?:spense|morì|morto|morta|scompar\\p{L}+)\\s+nel\\s+\\d{4},?\\s+)a)\\s+(?:primi\\s+)?(\\d{1,3}|\\p{L}+)(?:['’]|\\s+)anni`, "giu"))) {
      const anni = /\d/.test(m[3]) ? +m[3] : inCifre(m[3]) || inCifre(m[3] + "a") || inCifre(m[3] + "i"), vera = +m[1] - nato;
      if (!anni || altri.test(m[2]) || vera < 1 || Math.abs(vera - anni) <= 1) continue;
      out.push(segnalazione({ livello: "dubbio", titolo: `Date diverse per l'età: ${anni} anni nel ${m[1]}`, dove: estratto(p, m.index, m.index + m[0].length), prova: `Il testo dà la nascita nel ${nato}: nel ${m[1]} gli anni erano ${vera}.`, cosaFare: "Controlla l'anno di nascita, l'età e la data. Se si parla di un'altra persona, va bene così." }));
    }
    if (morti.length === 1) for (const m of p.matchAll(new RegExp(`(?<!\\p{L})(?:(?:all?a\\s+sua|la\\s+sua)\\s+(?:morte|scomparsa)|si\\s+spense|morì|scomparve)([^.;!?\\d]{0,40}?)(?:nel|del)\\s+${A}(?!\\d)`, "giu"))) {
      if (+m[2] === morti[0] || altri.test(m[1]) || altri.test(p.slice(Math.max(0, m.index - 60), m.index))) continue;
      out.push(segnalazione({ livello: "dubbio", titolo: `Date diverse per la morte: ${m[2]} e ${morti[0]}`, dove: estratto(p, m.index, m.index + m[0].length), prova: `Altrove il testo dice ${morti[0]}.`, cosaFare: "Cerca la data giusta. Se si parla di un'altra persona, va bene così." }));
    }
  }
  return out;
}

const PAROLE = { uno: 1, una: 1, un: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
const PARTI = { terzo: 3, terzi: 3, quarto: 4, quarti: 4, quinto: 5, quinti: 5, decimo: 10, decimi: 10 };
/** «48 (il 35%)», «36, circa una su cinque»: il totale è un altro numero scritto poco prima. Tace se un totale possibile torna. */
export function quote(paragrafi) {
  const out = [], u = Object.keys(PAROLE).join("|");
  const re = new RegExp(`(?<![\\d.,/-])(\\d{1,3}(?:\\.\\d{3})+|\\d+|(?<=\\s)(?:\\p{Ll}*mila|\\p{Ll}*cento|venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta)(?!\\p{L}))(?![\\d%]|[.,]\\d)([^.;!?\\d]{0,110}?)(?:\\((?:il\\s+|l['’]|circa\\s+(?:il\\s+)?)?|(?:(?:cioè|ossia|ovvero|vale a dire|in altre parole|pari a|copr(?:e|ono)|equival(?:e|gono) a|rappresenta(?:no)?|(?:dunque|quindi)(?:\\s+(?!che)\\p{L}+){0,2}|vale da sol[oaie]|valgono da sol[ei]|vale|valgono|costituisc(?:e|ono)|quindi che|dunque che|si tratta (?:del(?:l['’])?|di)|con un tasso di \\p{L}+ del(?:l['’])?|:)[\\s,]*){1,2}(?:il\\s+|l['’]|al\\s+|all['’])?|,\\s+)((?:circa|quasi|oltre|poco più di|poco meno di)\\s+(?:il\\s+)?)?(?:(\\d{1,2}(?:,\\d+)?)\\s?(?:%|per cento)|(${u})\\s+(terz[oi]|quart[oi]|quint[oi]|decim[oi])|(un[oa])\\s+su\\s+(${u})|(la metà|metà))(?!\\p{L})([^.;!?]{0,40})`, "giu");
  const variazioni = new RegExp(`(?<!\\p{L})(?:(circa|quasi|oltre|poco più di|poco meno di)\\s+)?(?:(?:il|del|l['’]|dell['’])\\s*)?(?:(\\d{1,2}(?:,\\d+)?)\\s?(?:%|per cento)|(${u})\\s+(terz[oi]|quart[oi]|quint[oi]|decim[oi]))\\s+in\\s+(meno|più)(?!\\p{L})`, "giu");
  // «400 euro… adesso 340: un quinto in meno». Solo se poco prima ci sono due quantità e basta.
  // «5.000 tonnellate contro le 4.000 di prima: l'aumento, pari al 20 per cento»
  const contro = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|[.,]\d)[^.;!?\d]{0,60}?(?<!\p{L})contro\s+(?:i|gli|le|la)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|[.,]\d)([^.;!?\d]{0,90}?(?:aument|crescit|cal[oi]|diminuzion|flession|riduzion|increment)[^.;!?\d]{0,40}?)(\d{1,3}(?:,\d+)?)\s?(?:%|per cento)/giu;
  for (const p of paragrafi) for (const m of p.matchAll(contro)) {
    const ora = numero(m[1]), prima = numero(m[2]), detto = parseFloat(m[4].replace(",", ".")), vera = Math.abs(ora - prima) / prima * 100;
    if (!prima || Math.abs(vera - detto) <= (/circa|quasi|oltre/i.test(m[3]) ? 5 : 1.01)) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Percentuale da ricontrollare: ${m[4]}%`, dove: estratto(p, m.index, m.index + m[0].length), prova: `Da ${m[2]} a ${m[1]} la differenza è il ${vera.toLocaleString("it-IT", { maximumFractionDigits: 1 })}%.`, cosaFare: "Controlla la percentuale e i due numeri." }));
  }
  for (const p of paragrafi) for (const m of p.matchAll(variazioni)) {
    const prima = p.slice(0, m.index), punti = [...prima.matchAll(/[.!?](?=\s)/g)].map((x) => x.index), dietro = prima.slice((punti.at(-2) ?? -1) + 1);
    const n = [...dietro.matchAll(/(?<![\d.,/:-])(\d{1,3}(?:\.\d{3})+|\d+)(?![\d%/:]|[.,]\d|\s*(?:%|per cento))/g)].map((x) => x[1]).filter((x) => !/^(1[5-9]|20)\d{2}$/.test(x)).map(numero);
    if (n.length !== 2 || !n[0] || !n[1] || n[0] === n[1]) continue;
    const detto = m[2] ? parseFloat(m[2].replace(",", ".")) : PAROLE[m[3].toLowerCase()] / PARTI[m[4].toLowerCase()] * 100, d = Math.abs(n[0] - n[1]);
    if (Math.max(...n) / Math.min(...n) > 5 || n.some((x) => Math.abs(d / x * 100 - detto) <= (m[1] ? 6 : m[2] ? 1.01 : 2))) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Percentuale da ricontrollare: ${m[0].trim()}`, dove: estratto(p, m.index, m.index + m[0].length), prova: `Da ${n[0].toLocaleString("it-IT")} a ${n[1].toLocaleString("it-IT")} la differenza è il ${(d / n[0] * 100).toLocaleString("it-IT", { maximumFractionDigits: 1 })}%.`, cosaFare: "Controlla la quota e i due numeri." }));
  }
  for (const p of paragrafi) for (const m of p.matchAll(re)) {
    const parte = /\d/.test(m[1]) ? numero(m[1]) : inCifre(m[1]), detto = m[4] ? parseFloat(m[4].replace(",", ".")) : m[5] ? PAROLE[m[5].toLowerCase()] / PARTI[m[6].toLowerCase()] * 100 : m[7] ? 100 / PAROLE[m[8].toLowerCase()] : 50;
    if (/^\s*(?:in più|in meno|rispetto|di\s(?!quell)|d['’]|al |all['’]|l['’]anno|annu|o\s|e\s+(?:il|l['’])\s*\d|ore?\b)/i.test(m[10]) || /(?:aument|cal[oaò]|cresc|cresci|diminu|flession|sconto|riduzion|ridott|rialz|rispetto|contro|iva|tass[oi]|interess)/i.test(m[10]) || /(?:aument|cal|cresc|diminu|flession|riduzion|rialz)\p{L}*\s+(?:è|di|del|pari|del\s+\p{L}+)[\s,:]*$|sconto|(?<!\p{L})iva(?!\p{L})|interess/iu.test(m[2])) continue;
    const di = /^\s*(?:di|del|dello|della|dei|degli|delle|dell['’])\s*(\p{L}+)/iu.exec(m[10]), prima = p.slice(Math.max(0, m.index - 260), m.index);
    if (di && !/^(?:total|campion|present|cas[io]|intervistat|partecipant|rispondent|iscritt|votant|quell|pubblic|condomin|spettator|utent|client|lettor|soci|elettor|student|popolazion)/i.test(di[1]) && !/^\s*\S+\s+\p{L}+\s+(?:esaminat|pervenut|ricevut|controllat|censit|analizzat|considerat)/iu.test(m[10]) && !prima.toLowerCase().includes(di[1].toLowerCase().slice(0, -1))) continue;
    if (!di && !/^\s*(?:$|[,):])/.test(m[10]) && !m[7]) continue;
    const leggi = (testo) => [...[...testo.replace(/ISBN[\s\d-]*/g, " ").replace(/(?<!\p{L})contro\s+(?:(?:i|gli|le|la)\s+)?[\d.]+/giu, " ").matchAll(/(?<![\d.,/:-])(\d{1,3}(?:\.\d{3})+|\d+)(?![\d%/:]|[.,]\d|\s*(?:%|per cento|euro|€|anni|ore|minuti))/g)].map((x) => [x[1], numero(x[1])]).filter(([t, v]) => v > 1 && !/^(1[5-9]|20)\d{2}$/.test(t)).map((x) => x[1]), ...[...testo.matchAll(/(?<!\p{L})\p{Ll}*(?:venti|enta|anta|cento|mila)(?!\p{L})/gu)].map((x) => inCifre(x[0])).filter(Boolean)];
    // Il totale di solito è nella frase accanto; più indietro si guarda solo se lì non c'è.
    const tagli = [...prima.matchAll(/[.!?](?=\s)/g)].map((x) => x.index), vicina = leggi(prima.slice((tagli.at(-2) ?? -1) + 1) + " " + m[2] + m[10]);
    const vicini = vicina.some((v) => v > parte) ? vicina : leggi(prima + " " + m[2] + m[10]);
    const totali = vicini.filter((v) => v > parte); if (!parte || !totali.length || parte < 2 || /^(1[5-9]|20)\d{2}$/.test(m[1])) continue;
    const tolleranza = m[3] ? 6 : m[4] ? 1.01 : 2.5, somme = [...vicini.map((v) => v + parte), vicini.reduce((a, b) => a + b, parte)];
    const dista = (t) => Math.abs(parte / t * 100 - detto);
    if (totali.some((t) => dista(t) <= tolleranza) || somme.some((t) => dista(t) <= 1.01)) continue;
    // «6 euro, 3 per i ragazzi: la metà»: per tacere basta un numero qualsiasi, prezzi compresi
    if ([...prima.replace(/(?<!\p{L})contro\s+(?:(?:i|gli|le|la)\s+)?[\d.]+/giu, " ").matchAll(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|[.,]\d)/g)].some((x) => dista(numero(x[1])) <= tolleranza)) continue;
    const tutto = totali.at(-1), come = p.slice(m.index, m.index + m[0].length - m[10].length);
    out.push(segnalazione({ livello: "dubbio", titolo: `Percentuale da ricontrollare: ${come.replace(/\s+/g, " ").slice(-60).trim()}`, dove: estratto(p, m.index, m.index + come.length),
      prova: `Se il totale è ${tutto.toLocaleString("it-IT")}, ${m[1]} fa ${(parte / tutto * 100).toLocaleString("it-IT", { maximumFractionDigits: 1 })}%. Nessun numero vicino dà la quota scritta.`, cosaFare: "Controlla la quota e il totale a cui si riferisce." }));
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
    const inizio = !m.index || /[.!?:»"”(]\s*$/.test(p.slice(Math.max(0, m.index - 6), m.index)), v = conta.get(w) || { volte: 0, dentro: 0, qui: "", articolo: false, primo: conta.size, seguito: "" };
    v.seguito ||= (/^\s(\p{Lu}\p{Ll}+)/u.exec(p.slice(m.index + w.length, m.index + w.length + 30)) || [])[1] || "";
    if (/(?<!\p{L})(?:i|gli|le|un|uno|una|dei|degli|delle|agli|ai|dagli|dai|sugli|sui|tra|fra)\s$/iu.test(p.slice(Math.max(0, m.index - 6), m.index))) v.articolo = true;
    v.volte++; if (!inizio) v.dentro++; if (!v.qui || (!inizio && v.dentro === 1)) v.qui = estratto(p, m.index, m.index + w.length);
    conta.set(w, v);
  }
  const propri = [...conta].filter(([w]) => !minuscole.has(w.toLowerCase()));
  // Due nomi a una lettera di distanza hanno in comune almeno una forma con una lettera in meno: così anche un libro intero resta veloce.
  const accorciate = (w) => { const x = senzaAccenti(w), v = new Set([x]); for (let i = 1; i < x.length; i++) v.add(x.slice(0, i) + x.slice(i + 1)); return v; };
  const comuni = new Map();
  for (const x of propri) if (x[1].dentro && (x[1].volte >= 3 || (x[0].length >= 6 && propri.length < 15000))) for (const k of accorciate(x[0])) { if (!comuni.has(k)) comuni.set(k, []); comuni.get(k).push(x); }
  const vicini = (w) => new Set([...accorciate(w)].flatMap((k) => { const v = comuni.get(k) || []; return v.length > 40 ? [] : v; })); // decine di parole quasi uguali: sigle, non nomi
  const doppia = (a, b) => a.replace(/(.)\1/g, "$1") === b.replace(/(.)\1/g, "$1");
  for (const [raro, r] of propri) {
    if (r.volte > 2) continue;
    const vicino = [...vicini(raro)].find(([w, v]) => {
      if (w === raro || !unaLettera(senzaAccenti(raro), senzaAccenti(w)) || raro.startsWith(w) || w.startsWith(raro)) return false;
      const fine = raro.slice(0, -1) === w.slice(0, -1);
      if (r.dentro && !fine && v.volte >= 3 && v.volte >= r.volte * 3) return true;
      if (r.volte > 1 || r.articolo || v.articolo || (r.seguito && v.seguito && r.seguito !== v.seguito)) return false; // Rosella Conte e Rossella Bini: due persone
      if (doppia(raro, w) && raro.length >= 6 && !fine && (v.volte > 1 || r.primo > v.primo)) return true;
      if (raro.length < 8 || w.length < 8) return false;
      // Nomi lunghi: basta meno. Paolo e Paola, Turchi e Turco restano parole diverse.
      if (doppia(raro, w)) return v.volte > 1 || r.primo > v.primo;
      return v.volte >= 2 && (!fine || (/[oei]$/.test(raro) && /[oei]$/.test(w)));
    });
    if (vicino) out.push(segnalazione({ livello: "dubbio", titolo: `Forse lo stesso nome: ${raro} e ${vicino[0]}`, dove: r.qui,
      prova: `«${vicino[0]}» compare ${vicino[1].volte === 1 ? "una volta" : vicino[1].volte + " volte"}, «${raro}» ${r.volte === 1 ? "una volta sola" : r.volte + " volte"}.`, cosaFare: "Se è la stessa persona o lo stesso luogo, usa una sola forma." }));
  }
  return out;
}

export function forma(paragrafi) {
  const out = [], doppie = /(?<![\p{L}'’])(che|sa|ha|come|fino|dopo|sotto|sopra|verso|senza|anche|quando|dove|mentre|perché|questo|questa|questi|queste|quello|quella|hanno|erano|stato|stata|dello|dagli|dalle|agli|negli|ai|alle|degli|sulla|sulle|nelle|nei|il|lo|la|gli|le|un|uno|una|di|del|della|dei|delle|in|nel|nella|per|con|sul|da|dal|dalla|al|alla|è|e|non|sono)\s+\1(?![\p{L}'’]|(?<=che)\s+(?:ne|si|se)\s|(?<=ha)\s*[,.!»”"])/giu;
  // «la torta torta», «con spese spese»: un nome ripetuto dopo un articolo o una preposizione. «Piove forte forte» e «è molle molle» vanno lasciati stare.
  const qualunque = /(?<=(?<![\p{L}'’])(?:[Ii]l|[Ll]o|[Ll]a|[Ii]|[Gg]li|[Ll]e|[Uu]n|[Uu]no|[Uu]na|di|del|dello|della|dei|degli|delle|con|nel|nella|nei|nelle|dal|dalla|al|alla|ai|alle|sul|sulla|per)\s)(\p{Ll}{4,})\s+\1(?![\p{L}'’-])/gu, VOLUTE = /^(?:piano|poco|tutt[oaie]|passo|giorno|mano|terra|solo|sola|soli|sole|casa|quasi|bel|primo|prima|primi|prime)$/;
  const gia = (r, testo) => new RegExp(r.source, "iu").test(testo);
  // Una citazione lunga può proseguire nei paragrafi dopo: allora la chiusura non manca.
  const prosegue = (i, apre, chiude) => paragrafi.slice(i + 1, i + 6).some((q) => q.startsWith(apre) || q.split(chiude).length > q.split(apre).length);
  for (const [np, p] of paragrafi.entries()) {
    for (const m of [...p.matchAll(doppie)].filter((x) => !(/^è$/i.test(x[1]) && /che\s+$/i.test(p.slice(0, x.index)))).concat([...p.matchAll(qualunque)].filter((x) => !VOLUTE.test(x[1]) && !gia(doppie, x[0])))) out.push(segnalazione({ livello: "suggerimento", titolo: `Parola ripetuta: ${m[0]}`, dove: estratto(p, m.index, m.index + m[0].length),
      prova: `«${m[1]}» è scritto due volte di seguito.`, cosaFare: "Togline una, se non è voluta." }));
    const dritte = [...p.matchAll(/(?<!\d)"/g)]; // dopo una cifra possono essere pollici o secondi
    if (dritte.length % 2 && !paragrafi.slice(np + 1, np + 6).some((q) => q.includes('"')) && !paragrafi.slice(Math.max(0, np - 5), np).some((q) => (q.match(/"/g) || []).length % 2) && !/\d"/.test(p))
      out.push(segnalazione({ livello: "suggerimento", titolo: 'Manca la chiusura "', dove: estratto(p, dritte.at(-1).index, dritte.at(-1).index + 1), prova: "Nel paragrafo le virgolette sono in numero dispari.", cosaFare: "Controlla dove si apre e dove si chiude la citazione." }));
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
  const voci = bibliografia.map((b) => ({ testo: " " + motore.normalize(b) + " ", anni: b.match(/\b(1[5-9]|20)\d{2}(?=[a-z]?\b)/g) || [] }));
  const visti = new Set(), out = [];
  const cognome = "((?:(?:De|Di|Da|Del|Della|Lo|La|Le|Van|Von)\\s)?\\p{Lu}[\\p{L}'’-]+)";
  const altri = "(?:\\s+(?:et\\s+al\\.?|e\\s+altri|e\\s+\\p{Lu}[\\p{L}'’-]+|&\\s+\\p{Lu}[\\p{L}'’-]+))?";
  const re = [new RegExp(`(?<=[(;]\\s?(?:cfr\\.\\s|vedi\\s|si veda\\s)?)${cognome}${altri},?\\s+((?:1[5-9]|20)\\d{2})[a-z]?(?=\\s*[;:,)])`, "giu"),
    new RegExp(`(?<![\\p{L}])${cognome}${altri}\\s+\\(((?:1[5-9]|20)\\d{2})[a-z]?(?=[):,])`, "gu")];
  // «in Olmi, Sacchi e Trebbi 2022», senza parentesi: si guarda solo se il cognome è di un autore in bibliografia
  const nuda = new RegExp(`(?<![\\p{L}])${cognome}\\s+((?:1[5-9]|20)\\d{2})[a-z]?(?![\\d\\p{L}/-])`, "gu");
  const autore = (nome) => bibliografia.some((b) => { const a = b.search(/\b(1[5-9]|20)\d{2}/); return a > 0 && a < 90 && new RegExp(`(?<!\\p{L})${nome.replace(/[^\p{L}\s'’-]/gu, "")},?\\s+\\p{Lu}(?:\\.|\\p{Ll})`, "u").test(b.slice(0, a)); });
  const nonAutori = new Set([...MESI, ...GIORNI, "roma", "milano", "torino", "firenze", "bologna", "italia", "legge", "nel", "dal", "anno", "tabella", "figura", "capitolo"]);
  for (const p of corpo) for (const r of [...re, nuda]) for (const m of p.matchAll(r)) {
    if (!/^\p{Lu}/u.test(m[1]) || nonAutori.has(m[1].toLowerCase()) || (r === nuda && !autore(m[1]))) continue;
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
  const p = doc.corpo, s = [...date(p), ...percentuali(p), ...quote(p), ...vite(p), ...eta(p), ...nasciteMorti(p).filter((x) => !vite(p).some((y) => y.titolo === x.titolo)), ...intervalli(p), ...nomi(doc.paragrafi || p), ...citazioni(p, doc.bibliografia), ...note(doc), ...forma(p)];
  const limiti = ["Non controlla se un fatto è vero: guarda solo se il testo si contraddice.", "Conosce le regole dell'italiano; in altre lingue trova meno."];
  if (!doc.bibliografia.length) limiti.push("Nessuna bibliografia trovata: le citazioni nel testo non sono state confrontate.");
  else if (!doc.conNote) limiti.push("Nessuna nota letta: note e bibliografia si confrontano solo caricando un file Word.");
  return risultato({ id: "coerenza", nome: "Coerenza interna", versione: "0.1.0", sperimentale: true, segnalazioni: s, limiti,
    sintesi: s.length ? `${s.length} ${s.length === 1 ? "punto" : "punti"} da guardare.` : "Nessuna contraddizione tra quelle che sappiamo cercare." });
}
