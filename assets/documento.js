/*
 * Il documento: una sola forma per il testo incollato e per i file letti.
 * { paragrafi:[testo], corpo:[testo], bibliografia:[voce], note:[testo], conNote:bool }
 * La lettura dei file e la ricerca della bibliografia sono di REV (motori/rev/estrai.js).
 */
const pulisci = (t) => t.replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, "").replace(/[\u00a0\u202f\t]/g, " ").normalize("NFC");

const TITOLO_BIB = /^\s*(bibliografia( generale| essenziale| citata)?|riferimenti bibliografici|opere citate|fonti e bibliografia|sitografia|bibliography|references|works cited)\s*$/i;

const righe = (testo) => pulisci(String(testo || "")).split(/\r\n|\r|\n/).map((t) => t.trim()).filter(Boolean);

/** `titoli`: i titoli riconosciuti in un file Word. Servono a capire dove finisce la bibliografia. */
export function creaDocumento(testo, note = [], titoli = [], estrai = globalThis.REV_ESTRAI) {
  const paragrafi = righe(testo), eTitolo = new Set(titoli.map((t) => pulisci(t).trim()));
  const bibliografia = estrai.findBibliography(paragrafi.map((text) => ({ text, heading: eTitolo.has(text) })));
  let fine = paragrafi.length;
  if (bibliografia.length) {
    // La prima voce può aver perso il numero d'ordine: si cerca il paragrafo che la contiene, dal fondo.
    for (let i = paragrafi.length - 1; i >= 0; i--) {
      if (TITOLO_BIB.test(paragrafi[i]) && paragrafi[i + 1] && paragrafi.slice(i + 1).some((p) => p.endsWith(bibliografia[0]))) { fine = i; break; }
    }
  }
  return { paragrafi, corpo: paragrafi.slice(0, fine), bibliografia, note: note.map(pulisci), conNote: note.length > 0 };
}

export async function leggiFile(file, estrai = globalThis.REV_ESTRAI) {
  const letto = await estrai.readFile(file);
  return { testo: letto.paragraphs.map((p) => p.text).join("\n"), note: letto.notes, titoli: letto.paragraphs.filter((p) => p.heading).map((p) => p.text), tipo: letto.kind };
}

/** Le parole attorno a un punto del testo, per far ritrovare il passaggio. */
export function estratto(testo, inizio, fine, attorno = 60) {
  let a = Math.max(0, inizio - attorno), b = Math.min(testo.length, fine + attorno);
  while (a > 0 && /\S/.test(testo[a - 1])) a--;
  while (b < testo.length && /\S/.test(testo[b])) b++;
  return (a > 0 ? "… " : "") + testo.slice(a, b).trim() + (b < testo.length ? " …" : "");
}

/** Le note di un file valgono solo finché nel riquadro c'è ancora quel testo, anche se ritoccato. */
export function stessoTesto(letto, adesso) {
  const prima = righe(letto), ora = new Set(righe(adesso));
  return prima.length > 0 && prima.filter((r) => ora.has(r)).length >= prima.length / 2;
}
