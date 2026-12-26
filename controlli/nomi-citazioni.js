/*
 * Nomi e citazioni tra due versioni della stessa lingua. Senza IA e senza rete.
 * Text Integrity guarda numeri, negazioni e obblighi; qui si guarda ciò che lui non guarda.
 */
import { segnalazione } from "../assets/contratto.js";
import { estratto } from "../assets/documento.js";

export const SENZA_NOMI = ["pl", "ru", "tr", "id"]; // lingue in cui i nomi cambiano finale, o mai provate
const piatto = (t) => t.replace(/\s/g, " ").replace(/’/g, "'");
const parole = (t) => t.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const frasi = (t) => t.split(/(?<=[.!?…][»”"]?)\s+|\n+/).filter((x) => x.trim());

function distanza(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = q; }
  return r[b.length];
}

/** Le parole con la maiuscola che non aprono una frase, con la frase in cui stanno. */
function propri(testo, tedesco) {
  const out = new Map();
  frasi(testo).forEach((f, nf) => {
    for (const m of f.matchAll(/(?<![\p{L}\p{N}])\p{Lu}\p{Ll}\p{L}{2,}(?![\p{L}\p{N}])/gu)) {
      const prima = f.slice(0, m.index), dopo = f.slice(m.index + m[0].length), apre = !prima.trim() || /[:«»“”"(\-–—•]\s*$/.test(prima);
      const accanto = /^\s\p{Lu}\p{Ll}/u.test(dopo) || /\p{Lu}\p{Ll}+\s$/u.test(prima);
      const v = out.get(m[0]) || { frase: f, nf, certo: false };
      if (tedesco ? accanto : !apre || /^\s\p{Lu}\p{Ll}/u.test(dopo)) { if (!v.certo) { v.frase = f; v.nf = nf; } v.certo = true; }
      out.set(m[0], v);
    }
  });
  return out;
}

const inizioFrase = (w) => /^(?:della|dalla|nella|alla|sulla|dello|degli|delle|come|dove|anche|with|from|dans|avec|pour|quando|mentre|secondo|dopo|prima|oggi|ieri|domani|così|allora|però|perché|poiché|siccome|appena|intanto|infine|paes[ei]|stat[oi]|comun[ei]|region[ei]|provinci[ae]|ferragosto|natale|pasqua|capodanno|epifania)$/i.test(w);

export function nomi(originale, modificato, lingua = "it") {
  if (SENZA_NOMI.includes(lingua)) return [];
  const o = piatto(originale), n = piatto(modificato), A = propri(o, lingua === "de"), B = propri(n, lingua === "de");
  const inO = new Set(parole(o)), inN = new Set(parole(n));
  const sigle = (t) => new Set(t.match(/(?<!\p{L})\p{Lu}{2,6}(?!\p{L})/gu) || []), sO = sigle(o), sN = sigle(n);
  const inSigla = (w, s) => [...s].some((x) => x.includes(w[0]));
  const via = [...A].filter(([w, v]) => v.certo && !inizioFrase(w) && !inN.has(w.toLowerCase()) && !inSigla(w, new Set([...sN].filter((x) => !sO.has(x)))));
  const nuovi = [...B].filter(([w, v]) => v.certo && !inizioFrase(w) && !inO.has(w.toLowerCase()) && !inSigla(w, new Set([...sO].filter((x) => !sN.has(x)))));
  const out = [], usati = new Set();
  const metti = (a, b) => {
    usati.add(a[0]).add("+" + b[0]);
    const mostra = (t, w) => { const i = t.search(new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, "u")); return estratto(t, i, i + w.length); };
    out.push(segnalazione({ livello: "dubbio", titolo: `Nome diverso: ${a[0]} → ${b[0]}`, dove: mostra(n, b[0]), prova: `Nell'originale: «${mostra(o, a[0])}».`, cosaFare: "Rimetti il nome dell'originale, se il cambiamento non è voluto." }));
  };
  // 1. Nomi che si somigliano: Corbelli e Cordelli.
  for (const a of via) {
    const b = nuovi.filter(([w]) => !usati.has("+" + w) && !w.startsWith(a[0]) && !a[0].startsWith(w)).map((x) => [distanza(a[0].toLowerCase(), x[0].toLowerCase()), x]).filter(([d, x]) => d <= (Math.min(a[0].length, x[0].length) >= 6 ? 2 : 1)).sort((x, y) => x[0] - y[0])[0];
    if (b) metti(a, b[1]);
  }
  // 2. Nomi diversi al posto uguale: «Università di Pavia» e «Università di Padova», «nipote Elio» e «nipote Ennio».
  const posto = (t, w) => { const m = new RegExp(`(?<!\\p{L})(\\p{L}{4,})\\s+(?:d[ia]\\s+|de[l]?\\s+|of\\s+|in\\s+|a\\s+)?${w}(?!\\p{L})`, "u").exec(t); return m && !inizioFrase(m[1]) ? m[1].toLowerCase() : ""; };
  for (const a of via) {
    if (usati.has(a[0])) continue;
    const p = posto(o, a[0]), b = p ? nuovi.filter((x) => !usati.has("+" + x[0]) && posto(n, x[0]) === p) : [];
    if (b.length === 1) metti(a, b[0]);
  }
  // 3. Un solo nome tolto e uno solo messo in due frasi che si corrispondono: Lubiana e Zagabria.
  if (lingua === "de") return out;
  const fB = frasi(n), gruppi = new Map();
  for (const a of via) if (!usati.has(a[0])) gruppi.set(a[1].nf, [...(gruppi.get(a[1].nf) || []), a]);
  for (const soli of gruppi.values()) {
    if (soli.length !== 1) continue;
    const pa = new Set(parole(soli[0][1].frase).filter((w) => w.length > 3));
    const voti = fB.map((f, i) => [parole(f).filter((w) => pa.has(w)).length / Math.max(1, Math.min(pa.size, parole(f).filter((w) => w.length > 3).length)), i]).sort((x, y) => y[0] - x[0])[0];
    if (!voti || voti[0] < 0.4) continue;
    const b = nuovi.filter((x) => !usati.has("+" + x[0]) && x[1].nf === voti[1]);
    if (b.length === 1) metti(soli[0], b[0]);
  }
  return out;
}

const VIRGOLETTE = /«([^«»]+)»|“([^“”]+)”|„([^„“”]+)[“”]|"([^"]+)"/g;
const tra = (t) => [...t.matchAll(VIRGOLETTE)].map((m) => ({ testo: m.slice(1).find(Boolean).trim(), indice: m.index, lungo: m[0].length }));

export function citazioni(originale, modificato) {
  const o = originale.replace(/\s/g, " "), n = modificato.replace(/\s/g, " "), qo = tra(o), qn = tra(n), out = [];
  const riga = (t) => " " + parole(t).join(" ") + " ", tuttoO = riga(o), insiemeO = riga(qo.map((q) => q.testo).join(" ")), insiemeN = riga(qn.map((q) => q.testo).join(" "));
  for (const q of qn) {
    const w = parole(q.testo), r = riga(q.testo); if (w.length < 3) continue;
    // I puntini segnano un taglio dichiarato: si guarda pezzo per pezzo.
    const pezzi = q.testo.split(/\[?(?:…|\.{3})\]?/).map(riga).filter((x) => x.trim());
    const intera = qo.find((x) => { const y = parole(x.testo).length; return y > w.length && y - w.length <= 2 && riga(x.testo).startsWith(r); });
    if (intera && !insiemeN.includes(riga(intera.testo)) && !/[…,]\s*$|\.{3}/.test(q.testo)) { // tolta solo l'ultima parola o due: chi taglia davvero, taglia di più
      out.push(segnalazione({ livello: "dubbio", titolo: "Citazione ritoccata", dove: estratto(n, q.indice, q.indice + q.lungo, 20), prova: `Nell'originale: «${intera.testo}».`, cosaFare: "Mancano le ultime parole: rimettile, oppure segna il taglio con i puntini." })); continue;
    }
    if (insiemeO.includes(r) || tuttoO.includes(r) || pezzi.every((x) => tuttoO.includes(x))) continue;
    const vicina = qo.map((x) => { const y = parole(x.testo), s = new Set(y); return [w.filter((k) => s.has(k)).length / Math.max(w.length, y.length), x]; }).sort((a, b) => b[0] - a[0])[0];
    const dove = estratto(n, q.indice, q.indice + q.lungo, 20);
    if (vicina && vicina[0] >= 0.4 && !insiemeN.includes(riga(vicina[1].testo)))
      out.push(segnalazione({ livello: "dubbio", titolo: "Citazione ritoccata", dove, prova: `Nell'originale: «${vicina[1].testo}».`, cosaFare: "Tra virgolette vanno le parole esatte: rimettile, oppure togli le virgolette." }));
    else if (w.length >= 5) out.push(segnalazione({ livello: "dubbio", titolo: "Citazione che non c'è nell'originale", dove, prova: "Queste parole tra virgolette non compaiono nell'originale.", cosaFare: "Controlla chi le ha dette e dove, oppure toglile." }));
  }
  return out;
}
