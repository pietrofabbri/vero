"""Crea controlli/stile.bin, il giudice dello stile usato dal rilevatore (docs/rilevatore.md).

Uso: python strumenti/addestra-stile.py CARTELLA
Nella cartella servono (non stanno nella repo: pesano, e la repo è pubblica):
  c4it*.gz       pagine web italiane del 2013-2020, da C4
  ll.parquet     libri italiani, da mii-community/liberliber-cleaned
  ufb-it.jsonl   risposte italiane di cinque IA, da CohereLabs/fusion-synth-data-ufb (MIT)
  esclusi.json   {"url": [...], "libri": [...]}: ciò che serve alle prove e non va imparato
"""
import glob, gzip, json, random, re, sys, unicodedata
import numpy as np
import pyarrow.parquet as pq
from sklearn.feature_extraction.text import HashingVectorizer
from sklearn.linear_model import SGDClassifier

BIT, PAGINE, RISPOSTE = 18, 80000, 9000
IA = ("gemma3-27b", "kimik2", "qwen3", "deepseek-v3", "command-a")


def norma(t):
    """Toglie formattazione e cifre: conta come si scrive, non come si impagina. Gemella di `norma` in controlli/stile.js."""
    t = unicodedata.normalize("NFC", t)
    t = re.sub(r"[*_#`|>]+", "", t).replace("’", "'").replace("‘", "'")
    t = re.sub(r'[“”«»"]', '"', t)
    t = re.sub(r"\s*[–—]\s*", " - ", t)
    t = re.sub(r"\d+", "0", t)
    t = re.sub(r"[^\w\s'\",.;:()!?\-]", "", t).lower()
    t = re.sub(r"\s+([,.;:!?)])", r"\1", t)
    t = re.sub(r"\s*'\s*", "' ", t)
    return re.sub(r"\s+", " ", t).strip()


def paragrafi(t, minimo=25):
    return [r.strip() for r in t.split("\n") if len(r.split()) >= minimo and r.strip()[-1:] in '.!?»"”' and not re.match(r"\s*([-*•]|\d+[.)])\s", r)]


def pezzi(p, n=100):
    w = " ".join(p).split()
    k = max(1, round(len(w) / n))
    z = len(w) / k
    return [" ".join(w[int(i * z):int((i + 1) * z)]) for i in range(k)]


def raccogli(cartella):
    caso = random.Random(3)
    esclusi = json.load(open(f"{cartella}/esclusi.json"))
    url, libri, web, altri = set(esclusi["url"]), set(esclusi["libri"]), [], []
    for f in sorted(glob.glob(f"{cartella}/c4it?.gz")):
        try:
            for riga in gzip.open(f, "rt", errors="ignore"):
                try:
                    d = json.loads(riga)
                except ValueError:
                    continue
                p = paragrafi(d["text"])
                if d["url"] in url or sum(len(x.split()) for x in p) < 80:
                    continue
                q = pezzi(p)
                web += [(0, z) for z in caso.sample(q, min(3, len(q)))]
        except EOFError:  # file scaricato solo in parte
            pass
    for blocco in pq.ParquetFile(f"{cartella}/ll.parquet").iter_batches(batch_size=50):
        for nome, t in zip(blocco["file_name"].to_pylist(), blocco["text"].to_pylist()):
            p = paragrafi(t, 8)
            n = len(p)
            if nome in libri or n < 40:
                continue
            for i in [caso.randrange(n // 6, n * 5 // 6) for _ in range(12)]:
                w = " ".join(p[i:i + 8]).split()
                if len(w) >= 70:
                    altri.append((0, " ".join(w[:caso.randrange(70, 140)])))
    for i, riga in enumerate(open(f"{cartella}/ufb-it.jsonl")):
        if i >= RISPOSTE:  # le altre servono a scegliere le soglie
            break
        d = json.loads(riga)
        for m in IA:
            c = d[m] if isinstance(d[m], dict) else json.loads(d[m])
            p = paragrafi((c.get("completion") or "").replace("*", ""))
            if sum(len(x.split()) for x in p) >= 60:
                q = pezzi(p)
                altri += [(1, z) for z in caso.sample(q, min(2, len(q)))]
    caso.shuffle(web)
    tutti = web[:PAGINE] + altri
    caso.shuffle(tutti)
    return tutti


def main(cartella):
    dati = raccogli(cartella)
    v = HashingVectorizer(analyzer="word", token_pattern=r"[^\W\d_]+'?|\d|[.,;:!?()\"\-]", ngram_range=(1, 3), n_features=2 ** BIT, norm="l2", alternate_sign=False, binary=True)
    y = np.array([a for a, _ in dati])
    c = SGDClassifier(loss="log_loss", alpha=2e-6, max_iter=8, tol=None, class_weight="balanced", random_state=0, average=True).fit(v.transform([norma(t) for _, t in dati]), y)
    w = c.coef_[0]
    massimo = abs(w).max()
    # un byte per peso, sulla radice: i pesi piccoli sono tanti e così restano precisi
    np.round(np.sign(w) * np.sqrt(abs(w) / massimo) * 127).astype("int8").tofile("controlli/stile.bin")
    print(f"{len(y)} pezzi, {int(y.sum())} di IA. In controlli/stile.js: MASSIMO = {massimo:.6f}, BASE = {c.intercept_[0]:.6f}")


if __name__ == "__main__":
    main(sys.argv[1])
