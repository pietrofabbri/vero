/* La pagina: raccoglie i testi, lancia i controlli uno alla volta, mostra un solo rapporto. */
import { LIVELLI, DECISIONI, risultato, verifica } from "./contratto.js";
import { creaDocumento, leggiFile } from "./documento.js";
import { inFila, sintesi, inTesto } from "./rapporto.js";
import * as coerenza from "../controlli/coerenza.js";
import * as confronto from "../controlli/confronto.js";
import * as fonti from "../controlli/fonti.js";

const $ = (id) => document.getElementById(id);
const crea = (tag, classe, testo) => { const e = document.createElement(tag); if (classe) e.className = classe; if (testo != null) e.textContent = testo; return e; };
let note = [], ultimo = null;

for (const [k, v] of Object.entries(confronto.LINGUE)) $("lingua").append(new Option(v, k));

async function carica(ingresso, area, stato, tieniNote) {
  const f = ingresso.files[0]; if (!f) return;
  stato.textContent = `Leggo ${f.name}…`;
  try {
    const r = await leggiFile(f);
    if (!r.testo.trim()) throw new Error("Non c'è testo: forse è una scansione.");
    area.value = r.testo; if (tieniNote) note = r.note;
    stato.textContent = `${f.name}: letto.` + (tieniNote && r.note.length ? ` Note trovate: ${r.note.length}.` : "") + (r.tipo === "pdf" ? " Nei PDF le note restano mescolate al testo." : "");
  } catch (e) { stato.textContent = `Non riesco a leggere ${f.name}. ${e.message} Puoi incollare il testo.`; }
  ingresso.value = "";
}
$("file-testo").addEventListener("change", (e) => carica(e.target, $("testo"), $("stato-testo"), true));
$("file-originale").addEventListener("change", (e) => carica(e.target, $("originale"), $("stato-originale"), false));
$("testo").addEventListener("input", () => { if (!$("testo").value.trim()) { note = []; $("stato-testo").textContent = ""; } });

async function prova(id, nome, fn) {
  try {
    const r = await fn(), difetti = verifica(r);
    if (difetti.length) throw new Error(difetti.join("; "));
    return r;
  } catch (e) {
    console.error(id, e);
    return risultato({ id, nome, stato: "non-riuscito", sintesi: "Il controllo si è fermato per un errore nostro.", limiti: [`Controllo non riuscito (${e.message}). Il resto del rapporto vale lo stesso.`] });
  }
}

$("modulo").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const testo = $("testo").value, originale = $("originale").value, dire = (t) => { $("avanzamento").textContent = t; };
  if (!testo.trim()) { dire("Incolla un testo o carica un file."); $("testo").focus(); return; }
  $("avvia").disabled = true; $("rapporto").hidden = true;
  const risultati = [], saltati = [];
  try {
    const doc = creaDocumento(testo, note);
    dire("Cerco le contraddizioni…");
    risultati.push(await prova("coerenza", "Coerenza interna", async () => coerenza.controlla(doc)));
    if (originale.trim()) {
      dire("Confronto le due versioni. La prima volta serve qualche secondo in più…");
      risultati.push(await prova("confronto", "Confronto con l'originale", () => confronto.controlla(originale, testo, $("lingua").value)));
    } else saltati.push("Confronto con l'originale");
    if ($("online").checked) {
      dire("Cerco le fonti nei cataloghi…"); $("ferma").hidden = false;
      risultati.push(await prova("fonti", "Fonti", () => fonti.controlla(doc, (n, tot) => dire(`Fonti: ${n} di ${tot}…`))));
    } else saltati.push("Fonti");
    ultimo = { risultati, saltati, decisioni: {} };
    mostra(); dire("Fatto.");
  } finally { $("avvia").disabled = false; $("ferma").hidden = true; }
});
$("ferma").addEventListener("click", () => globalThis.REV_CHECKER.stop());

function mostra() {
  const s = sintesi(ultimo.risultati, ultimo.saltati);
  $("testa").textContent = s.testa;
  $("avvisi").replaceChildren(...s.avvisi.map((a) => crea("p", "avviso", a)));
  $("segnalazioni").replaceChildren(...inFila(ultimo.risultati).map(scheda));
  $("limiti").replaceChildren(...ultimo.risultati.map((r) => {
    const d = crea("div", "limite"); d.append(crea("h4", "", r.nome + (r.sperimentale ? " (sperimentale)" : "")), crea("p", "", r.sintesi));
    const u = crea("ul"); u.append(...r.limiti.map((l) => crea("li", "", l))); d.append(u); return d;
  }), ...ultimo.saltati.map((n) => { const d = crea("div", "limite"); d.append(crea("h4", "", n), crea("p", "", "Non eseguito.")); return d; }));
  $("rapporto").hidden = false; $("titolo-rapporto").focus({ preventScroll: true }); $("rapporto").scrollIntoView({ block: "start" });
}

function scheda(v) {
  const li = crea("li", "scheda " + v.livello), testa = crea("div", "scheda-testa");
  testa.append(crea("span", "livello", LIVELLI[v.livello].nome), crea("h3", "", v.titolo), crea("span", "origine", v.controllo));
  li.append(testa);
  if (v.dove) li.append(crea("blockquote", "", v.dove));
  li.append(crea("p", "", v.prova), crea("p", "fare", v.cosaFare));
  if (v.link.length) { const p = crea("p", "link"); v.link.forEach((l) => { const a = crea("a", "", l.testo); a.href = l.url; a.target = "_blank"; a.rel = "noopener noreferrer"; p.append(a, " "); }); li.append(p); }
  const scelta = crea("select"); for (const [k, t] of Object.entries(DECISIONI)) scelta.append(new Option(t, k));
  scelta.addEventListener("change", () => { ultimo.decisioni[v.chiave] = scelta.value; li.classList.toggle("decisa", !!scelta.value); });
  const eti = crea("label", "decisione", "La tua decisione "); eti.append(scelta); li.append(eti);
  return li;
}

$("scarica").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([inTesto({ ...ultimo, firma: $("firma").value })], { type: "text/markdown;charset=utf-8" }));
  const a = crea("a"); a.href = url; a.download = "rapporto-di-controllo.md"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
