#!/usr/bin/env bash
# Ricopia i motori da REV e Text Integrity e aggiorna motori/provenienza.json.
# Uso: strumenti/aggiorna-motori.sh CARTELLA_REV CARTELLA_TEXT_INTEGRITY
# Poi: npm test. I motori non si correggono qui: si correggono nella loro repo e si ricopiano.
set -euo pipefail
rev=$(cd "$1" && pwd); ti=$(cd "$2" && pwd); cd "$(dirname "$0")/.."
for d in "$rev" "$ti"; do [ -z "$(git -C "$d" status --porcelain)" ] || { echo "$d ha modifiche non salvate" >&2; exit 1; }; done
cp "$rev"/assets/{checker,estrai}.js motori/rev/
cp -r "$rev"/assets/vendor motori/rev/
cp "$ti"/src/text_integrity/{__init__,number_qualifiers,number_words,unit_words,validate_numeric,validate_polarity}.py motori/text-integrity/text_integrity/
node strumenti/provenienza.mjs "$(git -C "$rev" rev-parse HEAD)" "$(git -C "$ti" rev-parse HEAD)"
