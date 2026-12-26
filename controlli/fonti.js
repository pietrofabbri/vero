/*
 * Fonti: le opere in bibliografia esistono e i loro dati tornano?
 * Il lavoro lo fa REV (motori/rev/checker.js, copia identica). Qui si traduce solo l'esito nel contratto.
 */
import { risultato, segnalazione } from "../assets/contratto.js";

const ENTITA = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const decodifica = (s) => s.replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITA[e]);

/** REV scrive l'esito in HTML: qui diventa testo semplice più un elenco di link, così nella pagina non entra HTML esterno. */
export function semplice(html) {
  const link = [];
  const testo = String(html || "").replace(/<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, url, t) => {
    const u = decodifica(url); if (/^https?:\/\//.test(u)) link.push({ testo: decodifica(t.replace(/<[^>]+>/g, "")), url: u });
    return t;
  }).replace(/<[^>]+>/g, "");
  return { testo: decodifica(testo).replace(/\s+/g, " ").trim(), link };
}

export function traduci(voci, esiti, totale, motore = globalThis.REV_CHECKER) {
  const s = [], conta = { verde: 0, giallo: 0, rosso: 0, errore: 0 }, ignoti = [];
  let ritirate = 0;
  voci.forEach((voce, i) => {
    const e = esiti[i], { testo, link } = semplice(e.found);
    if (e.retracted) ritirate++; else conta[e.state]++;
    const cerca = motore.searchLinks(voce).map(([t, url]) => ({ testo: "Cerca in " + t, url }));
    if (e.retracted) s.push(segnalazione({ livello: "errore", titolo: "Articolo ritirato dalla rivista", dove: voce, prova: testo, link, cosaFare: "Non usarlo come prova, oppure scrivi che è stato ritirato." }));
    else if (e.state === "rosso") s.push(segnalazione({ livello: "dubbio", titolo: "Fonte non trovata", dove: voce, prova: testo, link: link.concat(cerca), cosaFare: "Può esistere lo stesso: cercala a mano prima di toglierla." }));
    else if (e.state === "giallo") s.push(segnalazione({ livello: "dubbio", titolo: "Fonte da controllare", dove: voce, prova: testo, link: link.concat(cerca), cosaFare: "Confronta autore, titolo e anno con il libro o l'articolo." }));
    else if (e.state === "errore") ignoti.push({ voce, testo });
    else if (e.diff && e.diff.length) s.push(segnalazione({ livello: "dubbio", titolo: "Dati diversi dal catalogo", dove: voce, prova: testo, link, cosaFare: "Anche i cataloghi sbagliano: controlla sulla fonte." }));
  });
  const limiti = ["«Trovata» vuol dire che l'opera esiste, non che dica ciò che il testo le attribuisce.", "Non confronta rivista, editore e città."];
  if (totale > voci.length) limiti.push(`Controllate le prime ${voci.length} voci su ${totale}.`);
  ignoti.forEach((x) => limiti.push(`Non sappiamo: «${x.voce.slice(0, 110)}${x.voce.length > 110 ? "…" : ""}». ${x.testo}`));
  // Trovata, ma con un dato che nessun catalogo ha confermato: si dice quale, voce per voce.
  const senzaRitiri = voci.filter((_, i) => (esiti[i].limits || []).some((l) => /ritirat/.test(l))).length;
  voci.forEach((voce, i) => {
    const quali = esiti[i].state === "verde" ? (esiti[i].limits || []).filter((l) => !/ritirat/.test(l)) : [];
    if (quali.length) limiti.push(`Trovata, ma non abbiamo controllato ${quali.join("; ")}: «${voce.slice(0, 110)}${voce.length > 110 ? "…" : ""}».`);
  });
  if (senzaRitiri) limiti.push(`Per ${senzaRitiri} ${senzaRitiri === 1 ? "voce" : "voci"} non sappiamo se l'articolo è stato ritirato.`);
  const parti = [`${conta.verde} trovate`, `${conta.giallo} da controllare`, `${conta.rosso} non trovate`, `${conta.errore} che non sappiamo`];
  if (ritirate) parti.push(`${ritirate} ${ritirate === 1 ? "ritirata" : "ritirate"}`);
  return risultato({ id: "fonti", nome: "Fonti", versione: "REV", segnalazioni: s, limiti, stato: ignoti.length || totale > voci.length ? "a-meta" : "fatto", sintesi: `Su ${voci.length} ${voci.length === 1 ? "voce" : "voci"}: ${parti.join(", ")}.` });
}

export async function controlla(doc, avanza, motore = globalThis.REV_CHECKER) {
  if (!doc.bibliografia.length) return risultato({ id: "fonti", nome: "Fonti", versione: "REV", stato: "non-riuscito", sintesi: "Nel testo non c'è una bibliografia da controllare.", limiti: ["Serve una sezione intitolata «Bibliografia» o «Riferimenti bibliografici»."] });
  const r = await motore.checkAll(doc.bibliografia, avanza);
  return traduci(r.list, r.results, doc.bibliografia.length, motore);
}
