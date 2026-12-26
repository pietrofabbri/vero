/* Avvia Python (Pyodide, copiato in motori/pyodide) con i controlli di Text Integrity. Vale nel browser e in Node. */
const MODULI = ["__init__", "number_qualifiers", "number_words", "unit_words", "validate_numeric", "validate_polarity"];

export async function avvia({ loadPyodide, indexURL, leggi }) {
  const py = await loadPyodide({ indexURL });
  py.FS.mkdirTree("/app/text_integrity");
  for (const m of MODULI) py.FS.writeFile(`/app/text_integrity/${m}.py`, await leggi(`text_integrity/${m}.py`));
  py.FS.writeFile("/app/esegui.py", await leggi("esegui.py"));
  py.runPython("import sys; sys.path.insert(0, '/app')");
  const esegui = py.pyimport("esegui").esegui;
  return (originale, modificato, lingua, maxPolarita) => JSON.parse(esegui(originale, modificato, lingua, maxPolarita));
}
