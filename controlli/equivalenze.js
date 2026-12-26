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
  const w = parola.toLowerCase().replace(/é/g, "e");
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
  for (const m of t.matchAll(/(?<!\p{L})\p{Lu}\p{Ll}{2,}(?!\p{L})/gu)) { const x = inCifre(m[0]); if (x) v.add(x); }
  const fisse = { "mezz'ora|mezzora": 30, "tre quarti d'ora": 45, "un quarto d'ora": 15, "un'ora": 60, "un'ora e mezz[ao]": 90, "una settimana": 7, "due settimane": 14, "una dozzina": 12, "una decina": 10, "una quindicina": 15, "una ventina": 20, "una trentina": 30, "una quarantina": 40, "una cinquantina": 50, "una sessantina": 60, "un centinaio": 100, "un migliaio": 1000, "un anno": 12, "(?:sei mesi|un semestre)": 6 };
  for (const k in fisse) if (re(k).test(t)) v.add(fisse[k]);
  for (const m of t.matchAll(re("(\\d{1,2}|\\p{L}+) (ore|giorni)"))) { const x = /\d/.test(m[1]) ? +m[1] : inCifre(m[1]); if (x) { if (m[2] === "ore") v.add(x * 60); else if (x % 7 === 0) v.add(x / 7); } }
  for (const m of t.matchAll(re("(?:alle|dalle|delle|le|ore|all')\\s*(\\d{1,2})[.:](\\d{2})"))) ora(+m[1], +m[2]);
  for (const m of t.matchAll(re("(?:alle|dalle|delle|le|ore|all')\\s*(\\d{1,2}|\\p{L}+)(?:\\s+e\\s+(mezz[ao]|un quarto|tre quarti|\\p{L}+))?"))) {
    const h = /\d/.test(m[1]) ? +m[1] : inCifre(m[1]); if (!h || h > 24) continue;
    const min = !m[2] ? 0 : /^mezz/.test(m[2]) ? 30 : m[2] === "un quarto" ? 15 : m[2] === "tre quarti" ? 45 : inCifre(m[2]) || 0;
    ora(h, min); if (h < 12) ora(h + 12, min);
    if (!/\d/.test(m[1])) v.add("parola:" + h);
  }
  if (re("mezzogiorno").test(t)) ora(12, 0); if (re("mezzanotte").test(t)) ora(0, 0);
  return v;
}

/** Il valore di un dato come lo scrive il motore: «€ 5.400», «16:20», «30 minuti», «quaranta». */
export function valore(dato, testo = "") {
  const x = String(dato).replace(/’/g, "'").trim(), h = /^(\d{1,2})[:.](\d{2})$/.exec(x);
  if (h && (x.includes(":") || new RegExp(`(?:alle|dalle|delle|ore|le)\\s+${h[1]}\\.${h[2]}(?!\\d)`, "i").test(testo))) return `${+h[1]}:${+h[2]}`;
  const n = /\d+(?:\.\d{3})*(?:,\d+)?|\d+/.exec(x);
  if (n) { const v = cifra(n[0]); return new RegExp(`(?<!\\d)${n[0].replace(/\./g, "\\.")}\\s?mila(?!\\p{L})`, "u").test(testo) ? v * 1000 : v; }
  const w = /\p{L}+/u.exec(x); return w ? inCifre(w[0]) : null;
}
const moneta = (s, testo) => { const x = String(s), n = x.replace(/[^\d.,]/g, "").replace(/\./g, "\\."); const vicino = n ? new RegExp(`(\\$|£|€|USD|dollari|sterline|euro)?\\s?${n}\\s?(?:mila\\s)?(\\$|£|€|USD|dollari|sterline|euro)?`, "iu").exec(testo) : null; const m = (x + " " + (vicino ? (vicino[1] || "") + (vicino[2] || "") : "")).toLowerCase(); return /\$|usd|dollar/.test(m) ? "$" : /£|sterlin/.test(m) ? "£" : /€|euro/.test(m) ? "€" : ""; };

/** Toglie dai dati tolti, aggiunti e cambiati quelli che dall'altra parte ci sono in un'altra forma. */
export function filtraDati(gruppi, originale, modificato, lingua) {
  if (lingua !== "it") return gruppi;
  const fO = altreForme(originale), fN = altreForme(modificato);
  const via = [], nuovi = [];
  for (const g of gruppi) { via.push(...g.via); nuovi.push(...g.nuovi); }
  const vO = via.map((x) => valore(x, originale)), vN = nuovi.map((x) => valore(x, modificato));
  const cOra = (v, forme) => typeof v === "string" && forme.has(v);
  const cE = (v, forme, altri) => v !== null && (forme.has(v) || altri.includes(v) || cOra(v, forme));
  // «alle otto e mezza»: il motore vede un «otto» in più, che è l'ora già ritrovata.
  const oraDetta = (x, forme, altri) => { const v = valore(x); return typeof v === "number" && forme.has("parola:" + v) && altri.some((k) => typeof k === "string" && (k.startsWith(v + ":") || k.startsWith(v + 12 + ":"))); };
  const quasiArticolo = (x, testo) => /^due$/i.test(x) && re("(?:quest[ei]|quell[ei]|quei|l[ei]|i|nell[ei]|dell[ei]|dei|entramb[ei]|tutt[ei] e) due").test(testo);
  const stessaMoneta = (a, b) => { const x = moneta(a, originale), y = moneta(b, modificato); return x === y || !x || !y; };
  // Date e codici non si toccano: «1 novembre 2026» e «1 novembre 2025» cominciano con lo stesso numero.
  return gruppi.map((g) => g.nome === "Data" || g.nome === "Codice" ? g : ({ ...g,
    cambiati: g.cambiati.filter((x) => { const a = valore(x.original, originale), b = valore(x.candidate, modificato); return !(a !== null && a === b && stessaMoneta(x.original, x.candidate)) && !(fN.has(a) && fO.has(b)); }),
    via: g.via.filter((x) => !cE(valore(x, originale), fN, vN) && !oraDetta(x, fO, vN) && !quasiArticolo(x, originale)),
    nuovi: g.nuovi.filter((x) => !cE(valore(x, modificato), fO, vO) && !oraDetta(x, fN, vO) && !quasiArticolo(x, modificato)) }));
}

const PRECISA = re("circa|quasi|oltre|almeno|compiut[oaie]|ancora|minim[oa]|massim[oa]|non meno|non più|più di|meno di|fino a[dl]?|entro|partire|intorno|attorno|all'incirca|approssimativ\\p{L}+|poco|appena|\\p{L}+ntina|\\p{L}*decina|dozzina|centinaio|migliaio|sopra|sotto|superior\\p{L}|inferior\\p{L}|abbondant\\p{L}|about|around|some|roughly|approximately|nearly|almost|over|under|least|most|than|up to|environ|près|quelque|autour|moins|plus|presque|jusqu|etwa|rund|ungefähr|mindestens|über|fast|knapp|unter|bis|höchstens|unos|unas|cerca|alrededor|menos|más|hasta|casi|aproximadamente|mais|até|quase|ongeveer|minstens|meer|bijna|ruim|minder|maximaal|minimaal", "iu");
/** «circa 25 minuti» che diventa «25 minuti»: solo se vicino al numero non c'è nessun'altra precisazione. */
export function precisazioniPerse(incerte, originale, modificato) {
  const intorno = (testo, dato) => { const n = /\d[\d.,:]*|\p{L}+/u.exec(dato); if (!n) return null; const t = testo.replace(/\s/g, " "), i = t.search(new RegExp(P + n[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + F, "u")); return i < 0 ? null : { attorno: t.slice(Math.max(0, i - 50), i + n[0].length + 28), dove: estratto(t, i, i + n[0].length) }; };
  const out = [];
  for (const x of incerte) {
    const numero = (s) => (/[€$£]?\s?\d.*$/.exec(s) || [s])[0], conO = PRECISA.test(x.original), corto = conO ? x.candidate : x.original;
    const nudo = intorno(conO ? modificato : originale, numero(corto)), pieno = intorno(conO ? originale : modificato, numero(conO ? x.original : x.candidate) === (conO ? x.original : x.candidate) ? x[conO ? "original" : "candidate"].split(" ").slice(-1)[0] : numero(conO ? x.original : x.candidate));
    if (!nudo || PRECISA.test(nudo.attorno)) continue;
    out.push(segnalazione({ livello: "dubbio", titolo: `Precisazione ${conO ? "tolta" : "aggiunta"}: ${x.original} → ${x.candidate}`, dove: conO ? nudo.dove : pieno?.dove || x.candidate, prova: `Nell'originale: «${conO ? pieno?.dove || x.original : nudo.dove}».`, cosaFare: "«Circa», «almeno» e «al massimo» cambiano il significato: controlla se la parola serve." }));
  }
  return out;
}

const prepara = (f) => f.replace(/’/g, "'").toLowerCase().replace(re("non meno di"), "almeno").replace(re("non più di|non oltre|non superare|non superi|non superino"), "al massimo").replace(/a meno che ([^.;]{0,80}?)(?<!\p{L})non(?!\p{L})/gu, "salvo $1").replace(re("a meno che|a meno di"), "salvo");
const conta = (f, x) => (f.match(re(x)) || []).length;
const NEGA = "non|senza|né|nessun[oa]?|niente|nulla|mai|evit\\p{L}+|priv[oaie] di|viet\\p{L}+|divieto|impossibil\\p{L}+|esclus[oaie]|neppure|nemmeno|neanche";
const OBBLIGO = "dev[eo]|devono|dovr\\p{L}+|dovev\\p{L}+|debba\\p{L}*|obblig\\p{L}+|tenut[oaie] a[d]?|occorr\\p{L}+|bisogna|necessari[oaie]|va|vanno|andr(?:à|anno)|condannat[oaie]|serv(?:e|ono)|richied\\p{L}+|impone|impongono";
const POSSIBILE = "può|puoi|possono|possiamo|potr\\p{L}+|potev\\p{L}+|possa\\p{L}*|facoltà|basta|bastano|possibil[ei]|consentit[oaie]|permess[oaie]|permett\\p{L}+|\\p{L}{4,}[aei]bil[ei]|diritto|liber[oaie] di|in grado";
/** Vero se le due frasi, dette con parole diverse, negano o obbligano allo stesso modo. */
export function stessoSenso(tipo, a, b, lingua) {
  if (lingua !== "it") return false;
  const x = prepara(a), y = prepara(b);
  if (tipo === "negation") return conta(x, NEGA) === conta(y, NEGA);
  if (tipo === "modality") { const segni = (f) => [conta(f, OBBLIGO), conta(f, POSSIBILE)], [o1, p1] = segni(x), [o2, p2] = segni(y); return !!o1 === !!o2 && !!p1 === !!p2 && (o1 - o2) * (p1 - p2) >= 0; }
  return false;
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
