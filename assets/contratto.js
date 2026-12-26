/*
 * Il contratto: la forma unica in cui ogni controllo consegna il suo risultato.
 * Spiegato in docs/contratto.md. Un controllo nuovo rispetta questo file e il rapporto lo mostra da solo.
 */
export const LIVELLI = {
  errore: { nome: "Errore", ordine: 0, spiega: "la prova basta a dimostrarlo" },
  dubbio: { nome: "Da guardare", ordine: 1, spiega: "qualcosa non torna, decide una persona" },
  suggerimento: { nome: "Suggerimento", ordine: 2, spiega: "riguarda la forma, non i fatti" },
};
export const STATI = ["fatto", "a-meta", "non-riuscito"];
export const DECISIONI = { "": "Da decidere", corretto: "Da correggere", bene: "Va bene così" };

/** Una segnalazione: che cosa non torna, dove, con quale prova, che cosa fare. */
export function segnalazione({ livello, titolo, dove = "", prova, cosaFare, link = [] }) {
  return { livello, titolo, dove, prova, cosaFare, link };
}

/** Il risultato di un controllo. `limiti` dice sempre che cosa non è stato guardato. */
export function risultato({ id, nome, stato = "fatto", sintesi, segnalazioni = [], limiti = [], sperimentale = false, versione = "" }) {
  return { id, nome, stato, sintesi, segnalazioni, limiti, sperimentale, versione };
}

/** Elenco dei difetti di forma: vuoto se il risultato rispetta il contratto. */
export function verifica(r) {
  const d = [];
  if (!r || typeof r !== "object") return ["il risultato manca"];
  for (const k of ["id", "nome", "sintesi"]) if (typeof r[k] !== "string" || !r[k]) d.push(`manca «${k}»`);
  if (!STATI.includes(r.stato)) d.push(`stato sconosciuto: ${r.stato}`);
  if (!Array.isArray(r.limiti) || !r.limiti.length) d.push("mancano i limiti: ogni controllo dice che cosa non guarda");
  if (!Array.isArray(r.segnalazioni)) return d.concat("mancano le segnalazioni");
  r.segnalazioni.forEach((s, i) => {
    if (!Object.hasOwn(LIVELLI, s.livello)) d.push(`segnalazione ${i + 1}: livello sconosciuto`);
    for (const k of ["titolo", "prova", "cosaFare"]) if (typeof s[k] !== "string" || !s[k]) d.push(`segnalazione ${i + 1}: manca «${k}»`);
    if (!Array.isArray(s.link) || s.link.some((l) => !/^https?:\/\//.test(l.url))) d.push(`segnalazione ${i + 1}: link non valido`);
  });
  return d;
}
