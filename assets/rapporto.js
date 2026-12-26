/* Il rapporto: mette in fila i risultati dei controlli e la decisione della persona. Niente voto unico. */
import { LIVELLI, DECISIONI } from "./contratto.js";

export function inFila(risultati) {
  // La chiave dipende dal contenuto: rifacendo il controllo, le decisioni già prese restano al loro posto.
  const viste = new Map();
  const chiave = (r, s) => { const k = `${r.id}|${s.titolo}|${s.dove}`, n = (viste.get(k) || 0) + 1; viste.set(k, n); return `${k}|${n}`; };
  return risultati.flatMap((r) => r.segnalazioni.map((s) => ({ ...s, chiave: chiave(r, s), controllo: r.nome })))
    .sort((a, b) => LIVELLI[a.livello].ordine - LIVELLI[b.livello].ordine);
}

export function sintesi(risultati, saltati = []) {
  const voci = inFila(risultati), n = (l) => voci.filter((v) => v.livello === l).length;
  const conta = (k, uno, molti) => `${k} ${k === 1 ? uno : molti}`;
  const testa = voci.length ? [conta(n("errore"), "errore", "errori"), conta(n("dubbio"), "punto da guardare", "punti da guardare"), conta(n("suggerimento"), "suggerimento", "suggerimenti")].join(", ") + "."
    : "Nessuna segnalazione. Non vuol dire che il testo sia giusto: leggi sotto che cosa non è stato controllato.";
  const guasti = risultati.filter((r) => r.stato === "non-riuscito").map((r) => r.nome), parziali = risultati.filter((r) => r.stato === "a-meta").map((r) => r.nome);
  return { testa, avvisi: [guasti.length && `Non riuscito: ${guasti.join(", ")}.`, parziali.length && `Fatto solo in parte: ${parziali.join(", ")}.`, saltati.length && `Non eseguito: ${saltati.join(", ")}.`].filter(Boolean) };
}

const riga = (t) => String(t).replace(/\s+/g, " ").trim();

/** Il rapporto da conservare, in testo semplice (Markdown). */
export function inTesto({ risultati, saltati = [], decisioni = {}, firma = "", quando = new Date() }) {
  const s = sintesi(risultati, saltati), voci = inFila(risultati), aperte = voci.filter((v) => !decisioni[v.chiave]).length;
  const out = ["# Rapporto di controllo", "", `Data: ${quando.toLocaleDateString("it-IT")}`, `Rivisto da: ${riga(firma) || "nessuno ha ancora firmato"}`, `Decisioni ancora da prendere: ${aperte}`, "", s.testa, ...s.avvisi, ""];
  for (const v of voci) {
    out.push(`## ${LIVELLI[v.livello].nome}: ${riga(v.titolo)}`, "");
    if (v.dove) out.push(`- Dove: «${riga(v.dove)}»`);
    out.push(`- Prova: ${riga(v.prova)}`, `- Che cosa fare: ${riga(v.cosaFare)}`, `- Decisione: ${DECISIONI[decisioni[v.chiave] || ""]}`, `- Controllo: ${v.controllo}`, "");
  }
  out.push("## Che cosa non è stato controllato", "");
  for (const r of risultati) for (const l of r.limiti) out.push(`- ${r.nome}: ${riga(l)}`);
  for (const n of saltati) out.push(`- ${n}: controllo non eseguito.`);
  return out.join("\n") + "\n";
}
