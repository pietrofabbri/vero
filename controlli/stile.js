/*
 * Il giudice dello stile: conta parole e segni, da soli e a gruppi di due o tre, e dice se somigliano di più alle risposte delle IA o a libri e pagine umani.
 * I pesi (stile.bin, 262 kB) li crea strumenti/addestra-stile.py: rifacendoli si aggiornano MASSIMO e BASE. Misure in docs/rilevatore.md.
 */
const MASSIMO = 22.147280, BASE = -2.006877;

/** Gemella di `norma` in strumenti/addestra-stile.py: se cambia una, cambia l'altra e si rifanno i pesi. */
export const norma = (t) => t.normalize("NFC").replace(/[*_#`|>]+/g, "").replace(/[’‘]/g, "'").replace(/[“”«»"]/g, '"').replace(/\s*[–—]\s*/g, " - ").replace(/\p{Nd}+/gu, "0")
  .replace(/[^\p{L}\p{N}_\s'",.;:()!?-]/gu, "").toLowerCase().replace(/\s+([,.;:!?)])/g, "$1").replace(/\s*'\s*/g, "' ").replace(/\s+/g, " ").trim();

const UTF8 = new TextEncoder();
/** MurmurHash3 a 32 bit, seme 0: lo stesso calcolo di scikit-learn. */
export function impronta(testo) {
  const b = UTF8.encode(testo), n = b.length, fine = n & ~3; let h = 0;
  const mescola = (k) => { k = Math.imul(k, 0xcc9e2d51); return Math.imul((k << 15) | (k >>> 17), 0x1b873593); };
  for (let i = 0; i < fine; i += 4) { h ^= mescola(b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)); h = (Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0; }
  let k = 0; for (let i = n - 1; i >= fine; i--) k = (k << 8) | b[i];
  if (n > fine) h ^= mescola(k);
  h ^= n; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) | 0;
}

/** Il voto dello stile: più è alto, più somiglia a un'IA. `pesi` è il contenuto di stile.bin, un Int8Array. */
export function stile(testo, pesi) {
  const segni = norma(testo).match(/[\p{L}\p{Nl}\p{No}]+'?|\p{Nd}|[.,;:!?()"-]/gu) || [], posti = new Set();
  for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= segni.length; i++) posti.add(Math.abs(impronta(segni.slice(i, i + n).join(" "))) % pesi.length);
  let s = 0; for (const i of posti) s += Math.sign(pesi[i]) * (pesi[i] / 127) ** 2;
  return posti.size ? (s * MASSIMO) / Math.sqrt(posti.size) + BASE : BASE;
}
