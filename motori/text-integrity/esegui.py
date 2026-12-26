"""Ponte tra la pagina e Text Integrity: due testi in ingresso, un JSON in uscita."""
import json

from text_integrity import validate_numeric, validate_polarity


def esegui(originale: str, modificato: str, lingua: str, max_polarita: int) -> str:
    comuni = {"language": lingua, "constraint_type": "HARD"}
    return json.dumps({
        "numeri": validate_numeric.validate(originale, modificato, **comuni),
        "negazioni": validate_polarity.validate(originale, modificato, max_chars=max_polarita, **comuni),
    }, ensure_ascii=False)
