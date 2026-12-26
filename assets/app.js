/* La pagina: raccoglie i testi, lancia i controlli uno alla volta, mostra un solo rapporto. */
import { LIVELLI, DECISIONI, risultato, verifica } from "./contratto.js";
import { creaDocumento, leggiFile, stessoTesto } from "./documento.js";
import { inFila, sintesi, inTesto } from "./rapporto.js";
import * as coerenza from "../controlli/coerenza.js";
import * as confronto from "../controlli/confronto.js";
import * as fonti from "../controlli/fonti.js";
import * as ia from "../controlli/ia.js";

const $ = (id) => document.getElementById(id);
const crea = (tag, classe, testo) => { const e = document.createElement(tag); if (classe) e.className = classe; if (testo != null) e.textContent = testo; return e; };
const PER_VOLTA = 200;
let file = null, ultimo = null, daSalvare = false;

for (const [k, v] of Object.entries(confronto.LINGUE)) $("lingua").append(new Option(v, k));

async function carica(ingresso, area, stato, tieniNote) {
  const f = ingresso.files[0]; if (!f) return;
  stato.textContent = `Leggo ${f.name}…`;
  try {
    const r = await leggiFile(f);
    if (!r.testo.trim()) throw new Error("Non c'è testo: forse è una scansione.");
    area.value = r.testo; if (tieniNote) file = r;
    stato.textContent = `${f.name}: letto.` + (tieniNote && r.note.length ? ` Note trovate: ${r.note.length}.` : "") + (r.tipo === "pdf" ? " Nei PDF le note restano mescolate al testo." : "");
  } catch (e) {
    const perche = /password/i.test(e.message) ? "È protetto da una password." : /invalid pdf|missing pdf|bad xref|unexpected server|formaterror/i.test(e.message) ? "Il file è rovinato o incompleto." : e.message;
    stato.textContent = `Non riesco a leggere ${f.name}. ${perche} Puoi incollare il testo.`;
  }
  ingresso.value = "";
}
$("file-testo").addEventListener("change", (e) => carica(e.target, $("testo"), $("stato-testo"), true));
$("file-originale").addEventListener("change", (e) => carica(e.target, $("originale"), $("stato-originale"), false));
$("testo").addEventListener("change", () => { if (file && !stessoTesto(file.testo, $("testo").value)) { file = null; $("stato-testo").textContent = ""; } });
addEventListener("beforeunload", (e) => { if (daSalvare) e.preventDefault(); });

async function prova(id, nome, fn) {
  try {
    const r = await fn(), difetti = verifica(r);
    if (difetti.length) throw new Error(difetti.join("; "));
    return r;
  } catch (e) {
    console.error(id, e);
    return risultato({ id, nome, stato: "non-riuscito", sintesi: "Il controllo non è arrivato in fondo.", limiti: [`Controllo non riuscito (${e.message}). Il resto del rapporto vale lo stesso.`] });
  }
}

$("modulo").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const testo = $("testo").value, originale = $("originale").value, dire = (t) => { $("avanzamento").textContent = t; };
  if (!testo.trim()) { dire("Incolla un testo o carica un file."); $("testo").focus(); return; }
  $("avvia").disabled = true; $("rapporto").hidden = true;
  const risultati = [], saltati = [];
  try {
    if (file && !stessoTesto(file.testo, testo)) file = null;
    const doc = creaDocumento(testo, file ? file.note : [], file ? file.titoli : []);
    dire("Cerco le contraddizioni…");
    risultati.push(await prova("coerenza", "Coerenza interna", async () => coerenza.controlla(doc)));
    if (originale.trim()) {
      dire("Confronto le due versioni. La prima volta serve qualche secondo in più…"); $("ferma").hidden = false;
      risultati.push(await prova("confronto", "Confronto con l'originale", () => confronto.controlla(originale, testo, $("lingua").value)));
    } else saltati.push("Confronto con l'originale");
    if ($("ia").checked) {
      dire("Preparo il rilevatore…"); $("ferma").hidden = false;
      risultati.push(await prova("ia", "Scritto da un'IA?", () => ia.controlla(doc, ia.modello((n) => dire(`Scarico il rilevatore: ${n}%. Succede solo la prima volta…`)), (n, tot) => dire(`Leggo come è scritto: ${n} di ${tot}…`))));
    } else saltati.push("Scritto da un'IA?");
    if ($("online").checked) {
      dire("Cerco le fonti nei cataloghi…"); $("ferma").hidden = false;
      risultati.push(await prova("fonti", "Fonti", () => fonti.controlla(doc, (n, tot) => dire(`Fonti: ${n} di ${tot}…`))));
    } else saltati.push("Fonti");
    ultimo = { risultati, saltati, decisioni: ultimo ? ultimo.decisioni : {} };
    mostra(); dire("Fatto.");
  } finally { $("avvia").disabled = false; $("ferma").hidden = true; }
});
$("ferma").addEventListener("click", () => { confronto.ferma(); ia.ferma(); globalThis.REV_CHECKER.stop(); });

function mostra() {
  const s = sintesi(ultimo.risultati, ultimo.saltati);
  $("testa").textContent = s.testa;
  $("avvisi").replaceChildren(...s.avvisi.map((a) => crea("p", "avviso", a)));
  $("segnalazioni").replaceChildren();
  aggiungi(inFila(ultimo.risultati), 0);
  $("limiti").replaceChildren(...ultimo.risultati.map((r) => {
    const d = crea("div", "limite"); d.append(crea("h4", "", r.nome + (r.sperimentale ? " (sperimentale)" : "")), crea("p", "", r.sintesi));
    const u = crea("ul"); u.append(...r.limiti.map((l) => crea("li", "", l))); d.append(u); return d;
  }), ...ultimo.saltati.map((n) => { const d = crea("div", "limite"); d.append(crea("h4", "", n), crea("p", "", "Non eseguito.")); return d; }));
  $("rapporto").hidden = false; $("titolo-rapporto").focus({ preventScroll: true }); $("rapporto").scrollIntoView({ block: "start" });
}

function aggiungi(voci, da) {
  const a = da + PER_VOLTA; $("segnalazioni").append(...voci.slice(da, a).map(scheda));
  $("altre").hidden = a >= voci.length; $("altre").textContent = `Mostra altre ${Math.min(PER_VOLTA, voci.length - a)} su ${voci.length - a} rimaste`;
  $("altre").onclick = () => { aggiungi(voci, a); $("segnalazioni").children[a].querySelector("select").focus(); };
}

function scheda(v) {
  const li = crea("li", "scheda " + v.livello), testa = crea("div", "scheda-testa");
  testa.append(crea("span", "livello", LIVELLI[v.livello].nome), crea("h3", "", v.titolo), crea("span", "origine", v.controllo));
  li.append(testa);
  if (v.dove) li.append(crea("blockquote", "", v.dove));
  li.append(crea("p", "", v.prova), crea("p", "fare", v.cosaFare));
  if (v.link.length) { const p = crea("p", "link"); v.link.forEach((l) => { const a = crea("a", "", l.testo); a.href = l.url; a.target = "_blank"; a.rel = "noopener noreferrer"; p.append(a, " "); }); li.append(p); }
  const scelta = crea("select"); for (const [k, t] of Object.entries(DECISIONI)) scelta.append(new Option(t, k));
  scelta.value = ultimo.decisioni[v.chiave] || ""; li.classList.toggle("decisa", !!scelta.value);
  scelta.addEventListener("change", () => { ultimo.decisioni[v.chiave] = scelta.value; daSalvare = true; li.classList.toggle("decisa", !!scelta.value); });
  const eti = crea("label", "decisione", "La tua decisione "); eti.append(scelta); li.append(eti);
  return li;
}

$("scarica").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([inTesto({ ...ultimo, firma: $("firma").value })], { type: "text/markdown;charset=utf-8" }));
  const a = crea("a"); a.href = url; a.download = "rapporto-di-controllo.md"; a.click(); daSalvare = false; setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Se si arriva fin qui il browser ha tutto ciò che serve.
$("vecchio").hidden = true; $("avvia").disabled = false;
